"""AI SOC Copilot & Threat Intelligence API routes.

Supports multi-turn SOC investigation grounded in live Fraud Shield SQLite telemetry
and external Gemini API reasoning when `GEMINI_API_KEY` is configured, with a
deterministic offline telemetry analyzer fallback for local academic/capstone demos.
"""
from datetime import datetime, timezone
import logging
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
import httpx
from pydantic import BaseModel, Field
from sqlalchemy import desc, func
from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.database.session import get_db
from app.models.risk_assessment import RiskAssessment
from app.models.transaction import Transaction
from app.services.risk_engine import risk_engine_service

logger = logging.getLogger(__name__)
router = APIRouter()

ALLOWED_GEMINI_MODELS: List[Dict[str, Any]] = [
    {
        "id": "gemini-4-hydrogen",
        "label": "Gemini 4 Hydrogen",
        "tier": "General & Threat Analysis",
        "supportsSearch": True,
    },
    {
        "id": "gemini-3.1-flash-lite",
        "label": "Gemini 3.1 Flash-Lite",
        "tier": "Fast Low-Latency",
        "supportsSearch": True,
    },
]

SOC_SYSTEM_INSTRUCTION = (
    "You are Fraud Shield SOC Copilot, a senior financial fraud analyst and payment "
    "security advisor specializing in real-time UPI micro-transactions (< INR 1,000), "
    "Isolation Forest anomaly detection, Step-Up OTP risk friction, RBI/NPCI circulars, "
    "and India's Digital Personal Data Protection (DPDP) Act 2023.\n\n"
    "Guidelines:\n"
    "- Give concise, structured, actionable SOC guidance using clear headings or bullet points.\n"
    "- Ground your analysis in the live Fraud Shield telemetry snapshot provided in context.\n"
    "- Never fabricate transaction IDs, scores, or external URLs."
)


class ChatTurn(BaseModel):
    role: str = Field(..., min_length=1, max_length=32)
    content: str = Field(..., min_length=1, max_length=8000)


class CopilotChatRequest(BaseModel):
    messages: List[ChatTurn] = Field(..., min_length=1, max_length=24)
    model: Optional[str] = "gemini-4-hydrogen"
    use_search_grounding: bool = False
    include_telemetry: bool = True


class ThreatIntelRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=400)


def _normalize_model(requested: Optional[str]) -> str:
    if requested == "gemini-3.1-flash-lite":
        return "gemini-3.1-flash-lite"
    return "gemini-4-hydrogen"


def _gather_telemetry_snapshot(db: Session) -> Dict[str, Any]:
    status_counts = dict(
        db.query(Transaction.status, func.count(Transaction.txn_id))
        .group_by(Transaction.status)
        .all()
    )
    total = sum(status_counts.values())
    approved = status_counts.get("APPROVED", 0)
    challenged = status_counts.get("PENDING_VERIFICATION", 0)
    blocked = status_counts.get("REJECTED", 0) + status_counts.get("SECURITY_FLAGGED", 0)

    recent = (
        db.query(Transaction)
        .options(joinedload(Transaction.risk_assessment))
        .order_by(desc(Transaction.created_at))
        .limit(8)
        .all()
    )

    recent_lines: List[str] = []
    flagged_examples: List[str] = []
    for t in recent:
        ra = t.risk_assessment
        tier = ra.risk_tier if ra else "LOW"
        score = f"{ra.composite_score:.3f}" if ra else "0.000"
        recent_lines.append(
            f"- {t.txn_id[:12]}: INR {t.amount:.2f} -> {t.recipient_vpa_masked} "
            f"| tier={tier} score={score} status={t.status}"
        )
        if tier in ("HIGH", "MEDIUM") or t.status in ("SECURITY_FLAGGED", "PENDING_VERIFICATION", "REJECTED"):
            flagged_examples.append(
                f"• `{t.txn_id[:12]}` (₹{t.amount:.2f} -> `{t.recipient_vpa_masked}`): **{tier}** (`{score}`, `{t.status}`)"
            )

    blacklist = sorted(risk_engine_service.blacklist)
    text_context = "\n".join(
        [
            f"Total Evaluated Transactions: {total}",
            f"Approved: {approved} | Step-Up Challenged: {challenged} | Blocked: {blocked}",
            f"Active Thresholds: Low={risk_engine_service.threshold_low:.2f}, High={risk_engine_service.threshold_high:.2f}",
            f"Active Blacklisted VPAs ({len(blacklist)}): {', '.join(blacklist[:12]) or 'None'}",
            "Recent Transactions:\n" + ("\n".join(recent_lines) if recent_lines else "No transactions yet."),
        ]
    )
    return {
        "total": total,
        "approved": approved,
        "challenged": challenged,
        "blocked": blocked,
        "low_thresh": risk_engine_service.threshold_low,
        "high_thresh": risk_engine_service.threshold_high,
        "blacklist": blacklist,
        "flagged_examples": flagged_examples,
        "text_context": text_context,
    }


async def _call_gemini_api(
    model_id: str,
    contents: List[Dict[str, Any]],
    system_instruction: str,
    use_search: bool = False,
) -> Optional[Dict[str, Any]]:
    api_key = (settings.GEMINI_API_KEY or "").strip()
    if not api_key:
        return None

    candidate_models = [model_id, "gemini-2.5-flash"]
    payload: Dict[str, Any] = {
        "system_instruction": {"parts": [{"text": system_instruction}]},
        "contents": contents,
    }
    if use_search:
        payload["tools"] = [{"google_search": {}}]

    async with httpx.AsyncClient(timeout=20.0) as client:
        for candidate in candidate_models:
            url = (
                f"https://generativelanguage.googleapis.com/v1beta/models/"
                f"{candidate}:generateContent?key={api_key}"
            )
            try:
                resp = await client.post(url, json=payload)
                if resp.status_code == 404 and candidate != candidate_models[-1]:
                    continue
                if resp.status_code != 200:
                    logger.warning("Gemini API returned status %s: %s", resp.status_code, resp.text[:250])
                    return None
                data = resp.json()
                candidates = data.get("candidates") or []
                if not candidates:
                    return None
                first = candidates[0]
                parts = first.get("content", {}).get("parts", [])
                text = "\n".join(p.get("text", "") for p in parts if p.get("text")).strip()
                chunks = first.get("groundingMetadata", {}).get("groundingChunks", [])
                sources: List[Dict[str, str]] = []
                seen = set()
                for chunk in chunks:
                    web = chunk.get("web") or {}
                    uri = web.get("uri")
                    if uri and uri not in seen:
                        seen.add(uri)
                        sources.append({"title": web.get("title") or uri, "uri": uri})
                        if len(sources) >= 10:
                            break
                return {"text": text, "sources": sources}
            except Exception as exc:
                logger.warning("Gemini API call error on %s: %s", candidate, exc)
                return None
    return None


def _build_local_soc_reply(user_prompt: str, snap: Dict[str, Any]) -> str:
    lower_q = user_prompt.lower()
    flagged_block = "\n".join(snap["flagged_examples"][:5]) or "• No medium/high risk anomalies in the latest window."

    if "threshold" in lower_q or "tun" in lower_q:
        return (
            f"### Risk Policy Threshold Recommendation (< ₹1,000 UPI)\n"
            f"- **Current Policy:** Low `< {snap['low_thresh']:.2f}` | High `>= {snap['high_thresh']:.2f}`\n"
            f"- **Telemetry Snapshot:** {snap['total']} evaluated (`{snap['approved']}` approved, "
            f"`{snap['challenged']}` Step-Up OTP, `{snap['blocked']}` blocked)\n"
            f"- **Recommended Operating Band:** Keep Low in `0.40–0.45` to limit false-positive SMS OTP friction "
            f"for habitual small-ticket commerce, and High in `0.78–0.82` so velocity bursts (`RULE_VELOCITY_BURST`) "
            f"and blacklisted VPAs auto-freeze without blocking single-item merchants."
        )

    if "dpdp" in lower_q or "rbi" in lower_q or "otp" in lower_q or "checklist" in lower_q:
        return (
            "### DPDP Act 2023 & RBI Step-Up Authentication Checklist\n"
            "1. **Data Minimization & Pseudonymization:** Store SHA-256 salted hashes (`user_hash`, `device_hash`) "
            "and masked VPAs (`a***z@bank`) instead of raw PII.\n"
            "2. **Adaptive Step-Up Friction:** Challenge MEDIUM-tier scores (`0.45–0.79`) via 6-digit OTP (`180s` TTL, max 3 attempts) "
            "before irreversible rejection.\n"
            "3. **Tamper-Evident Auditability:** Verify SHA-256 chain integrity via `/api/v1/transactions/audit/verify` "
            "after manual analyst overrides or blacklist updates."
        )

    return (
        f"### Live Fraud Shield Telemetry Briefing\n"
        f"- **Volume & Decisions:** `{snap['total']}` total micro-transactions — "
        f"`{snap['approved']}` approved, `{snap['challenged']}` pending Step-Up OTP, `{snap['blocked']}` frozen/rejected.\n"
        f"- **Policy Guardrails:** Low `< {snap['low_thresh']:.2f}` · Block `>= {snap['high_thresh']:.2f}` · "
        f"`{len(snap['blacklist'])}` blacklisted VPAs active.\n"
        f"- **Recent Escalations:**\n{flagged_block}\n\n"
        f"*Tip: Set `GEMINI_API_KEY` in `fraud-shield/backend/.env` to enable live cloud Gemini synthesis and Google Search grounding.*"
    )


@router.get("/models", summary="List Available SOC Copilot Models")
async def get_ai_models() -> Dict[str, Any]:
    return {
        "status": "success",
        "models": ALLOWED_GEMINI_MODELS,
    }


@router.post("/chat", summary="Multi-Turn SOC Copilot Chat")
async def copilot_chat(payload: CopilotChatRequest, db: Session = Depends(get_db)) -> Dict[str, Any]:
    model_id = _normalize_model(payload.model)
    snap = _gather_telemetry_snapshot(db)
    sys_inst = (
        f"{SOC_SYSTEM_INSTRUCTION}\n\nLive Fraud Shield Telemetry Context:\n{snap['text_context']}"
        if payload.include_telemetry
        else SOC_SYSTEM_INSTRUCTION
    )
    contents = [
        {"role": "model" if m.role == "assistant" else "user", "parts": [{"text": m.content}]}
        for m in payload.messages
        if m.content.strip()
    ]
    if not contents:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one non-empty message is required.",
        )

    gemini_result = await _call_gemini_api(
        model_id=model_id,
        contents=contents,
        system_instruction=sys_inst,
        use_search=payload.use_search_grounding,
    )
    if gemini_result and gemini_result.get("text"):
        return {
            "status": "success",
            "text": gemini_result["text"],
            "model": model_id,
            "sources": gemini_result.get("sources", []),
        }

    # Graceful offline / no-API-key fallback grounded directly in live SQLite metrics
    last_user_msg = next((m.content for m in reversed(payload.messages) if m.role != "assistant"), "")
    return {
        "status": "success",
        "text": _build_local_soc_reply(last_user_msg, snap),
        "model": f"{model_id} (Local Telemetry Engine)",
        "sources": [],
    }


@router.post("/search-intel", summary="SOC Threat Intelligence Search")
async def search_threat_intel(payload: ThreatIntelRequest) -> Dict[str, Any]:
    clean_query = payload.query.strip()
    if not clean_query:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A threat intelligence search query is required.",
        )

    model_id = "gemini-4-hydrogen"
    prompt = (
        "Provide an up-to-date, factual Fraud Operations / Payment Security threat intelligence briefing "
        f"for the following query:\n\"{clean_query}\"\n\n"
        "Include Threat Summary, Payment/UPI Fraud Mechanics, Recommended Mitigations, and Regulatory Notes."
    )
    gemini_result = await _call_gemini_api(
        model_id=model_id,
        contents=[{"role": "user", "parts": [{"text": prompt}]}],
        system_instruction=SOC_SYSTEM_INSTRUCTION,
        use_search=True,
    )
    now_iso = datetime.now(timezone.utc).isoformat()
    if gemini_result and gemini_result.get("text"):
        return {
            "status": "success",
            "query": clean_query,
            "model": model_id,
            "summary": gemini_result["text"],
            "sources": gemini_result.get("sources", []),
            "searchedAt": now_iso,
        }

    fallback_summary = (
        f"### Threat Intelligence Briefing: {clean_query}\n\n"
        "- **UPI Micro-Transaction Threat Pattern:** Attackers probe low-value corridors (`< INR 1,000`) using "
        "rapid automated velocity bursts, multi-mule VPA dispersion (`RULE_RECIPIENT_CHURN`), fake collect requests, "
        "and rotated emulators/devices (`RULE_NEW_OR_SHARED_DEVICE`) to evade static high-value rules.\n"
        "- **Defense-in-Depth Controls:** Enforce `Isolation Forest` behavioral scoring fused with deterministic velocity "
        "penalties, trigger adaptive Step-Up SMS OTP at Medium risk (`0.45–0.79`), and blacklist repeat mule VPAs immediately.\n"
        "- **Compliance Posture (DPDP Act 2023 & RBI/NPCI):** Store salted SHA-256 hashes only for user/device identifiers, "
        "mask VPAs in UI/logs, and preserve immutable audit chains.\n\n"
        "*Configure `GEMINI_API_KEY` in `fraud-shield/backend/.env` for live Google Search-grounded advisories.*"
    )
    return {
        "status": "success",
        "query": clean_query,
        "model": f"{model_id} (Local Advisory Reference)",
        "summary": fallback_summary,
        "sources": [
            {"title": "NPCI — UPI Safety & Fraud Prevention Guidelines", "uri": "https://www.npci.org.in"},
            {"title": "Reserve Bank of India (RBI) — Digital Payment Security Controls", "uri": "https://www.rbi.org.in"},
            {"title": "MeitY — Digital Personal Data Protection (DPDP) Act", "uri": "https://www.meity.gov.in"},
        ],
        "searchedAt": now_iso,
    }
