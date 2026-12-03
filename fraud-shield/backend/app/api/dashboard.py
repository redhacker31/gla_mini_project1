"""Analyst Dashboard, Telemetry & Persistent SOC Archive API routes."""
import json
from typing import Dict, Any, List, Optional
import numpy as np
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc, func, select

from app.database.session import get_db
from app.models.transaction import Transaction
from app.models.risk_assessment import RiskAssessment
from app.models.otp_session import OTPSession
from app.models.audit_log import AuditLog
from app.models.security_policy import BlacklistEntry, SystemPolicy
from app.repositories.transaction_repo import transaction_repo
from app.services.risk_engine import risk_engine_service

router = APIRouter()
archive_router = APIRouter()


@router.get("/metrics", summary="Live Telemetry Metrics")
async def get_dashboard_metrics(db: Session = Depends(get_db)) -> Dict[str, Any]:
    """Retrieve high-level streaming telemetry metrics from persistent database."""
    # Group status counts via single aggregate query
    status_counts = dict(
        db.query(Transaction.status, func.count(Transaction.txn_id))
        .group_by(Transaction.status)
        .all()
    )
    total_txns = sum(status_counts.values())
    approved_count = status_counts.get("APPROVED", 0)
    challenge_count = status_counts.get("PENDING_VERIFICATION", 0)
    blocked_count = status_counts.get("REJECTED", 0) + status_counts.get("SECURITY_FLAGGED", 0)

    # Group risk tier counts via single aggregate query
    tier_counts = dict(
        db.query(RiskAssessment.risk_tier, func.count(RiskAssessment.id))
        .group_by(RiskAssessment.risk_tier)
        .all()
    )
    low_tier_count = tier_counts.get("LOW", 0)
    med_tier_count = tier_counts.get("MEDIUM", 0)
    high_tier_count = tier_counts.get("HIGH", 0)

    # Rolling latency calculation (bounded to recent 1,000 records for sub-5ms performance)
    latencies = [
        r[0] for r in (
            db.query(RiskAssessment.latency_ms)
            .filter(RiskAssessment.latency_ms.isnot(None))
            .order_by(RiskAssessment.id.desc())
            .limit(1000)
            .all()
        )
    ]
    if latencies:
        p95_latency = float(np.percentile(latencies, 95))
        avg_latency = float(np.mean(latencies))
    else:
        p95_latency = 0.0
        avg_latency = 0.0

    approval_rate = round((approved_count / total_txns * 100), 2) if total_txns > 0 else 100.0
    challenge_rate = round((challenge_count / total_txns * 100), 2) if total_txns > 0 else 0.0
    rejection_rate = round((blocked_count / total_txns * 100), 2) if total_txns > 0 else 0.0

    active_otp_sessions = db.query(OTPSession).filter(OTPSession.status == "ACTIVE").count()
    audit_count = db.query(AuditLog).count()

    return {
        "total_transactions": total_txns,
        "approved_count": approved_count,
        "challenge_count": challenge_count,
        "blocked_count": blocked_count,
        "approval_rate": approval_rate,
        "challenge_rate": challenge_rate,
        "rejection_rate": rejection_rate,
        "p95_latency_ms": round(p95_latency, 2),
        "avg_latency_ms": round(avg_latency, 2),
        "risk_distribution": {
            "low": low_tier_count,
            "medium": med_tier_count,
            "high": high_tier_count,
        },
        "active_otp_sessions": active_otp_sessions,
        "audit_block_height": audit_count,
    }


@archive_router.get("/transactions", summary="Fetch Archived Evaluated Transactions")
async def list_archived_transactions(
    limit: int = Query(default=50, ge=1, le=200),
    scope: Optional[str] = Query(default="all"),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    txns = transaction_repo.list(db, limit=limit)
    rows: List[Dict[str, Any]] = []
    for t in txns:
        ra = t.risk_assessment
        rows.append(
            {
                "txn_id": t.txn_id,
                "user_hash": t.user_hash,
                "amount": float(t.amount),
                "recipient_vpa_masked": t.recipient_vpa_masked,
                "merchant_category": t.merchant_category,
                "channel": t.channel,
                "status": t.status,
                "risk_tier": ra.risk_tier if ra else "LOW",
                "composite_score": round(float(ra.composite_score), 4) if ra else 0.0,
                "ml_score": round(float(ra.ml_score), 4) if ra else 0.0,
                "latency_ms": round(float(ra.latency_ms), 3) if ra and ra.latency_ms is not None else 0.0,
                "created_at": t.created_at.isoformat() if t.created_at else None,
            }
        )
    return {
        "status": "success",
        "scope": scope or "all",
        "count": len(rows),
        "data": rows,
    }


@archive_router.get("/reviews", summary="Fetch Persistent Analyst Review Overrides")
async def list_archived_reviews(
    limit: int = Query(default=30, ge=1, le=100),
    db: Session = Depends(get_db),
) -> Dict[str, Any]:
    stmt = (
        select(AuditLog)
        .where(AuditLog.action == "ANALYST_REVIEW")
        .order_by(desc(AuditLog.id))
        .limit(limit)
    )
    logs = list(db.scalars(stmt).all())
    reviews: List[Dict[str, Any]] = []
    for log in logs:
        try:
            details = json.loads(log.details_json or "{}")
        except Exception:
            details = {}
        reviews.append(
            {
                "id": log.id,
                "txnId": log.entity_id,
                "decision": details.get("decision", "REVIEWED"),
                "analystNote": details.get("note", ""),
                "blacklistedVpa": details.get("blacklisted_vpa"),
                "newStatus": details.get("new_status"),
                "createdAt": log.timestamp.isoformat() if log.timestamp else None,
            }
        )
    return {
        "status": "success",
        "count": len(reviews),
        "data": reviews,
    }


@archive_router.get("/policy", summary="Fetch Archived Security Policy & Blacklist")
async def get_archived_policy(db: Session = Depends(get_db)) -> Dict[str, Any]:
    policy_row = db.get(SystemPolicy, 1)
    entries = list(db.scalars(select(BlacklistEntry).order_by(BlacklistEntry.vpa)).all())
    return {
        "status": "success",
        "policy": {
            "thresholdLow": float(policy_row.threshold_low) if policy_row else risk_engine_service.threshold_low,
            "thresholdHigh": float(policy_row.threshold_high) if policy_row else risk_engine_service.threshold_high,
        },
        "blacklist": [
            {
                "vpa": e.vpa,
                "reason": e.reason,
                "addedBy": e.added_by,
                "createdAt": e.created_at.isoformat() if e.created_at else None,
            }
            for e in entries
        ],
    }
