"""Persistent SOC Archive API routes.

Exposes durable SQLite records (evaluated transactions, manual analyst reviews,
and persisted risk policies/blacklist entries) for the Analyst Watchlist & Archive workspace.
"""
import json
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.audit_log import AuditLog
from app.models.security_policy import BlacklistEntry, SystemPolicy
from app.repositories.transaction_repo import transaction_repo
from app.services.risk_engine import risk_engine_service

router = APIRouter()


@router.get("/transactions", summary="Fetch Archived Evaluated Transactions")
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


@router.get("/reviews", summary="Fetch Persistent Analyst Review Overrides")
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


@router.get("/policy", summary="Fetch Archived Security Policy & Blacklist")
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
