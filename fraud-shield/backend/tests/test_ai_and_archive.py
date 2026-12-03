"""Integration tests for AI SOC Copilot (/api/v1/ai/*) and Archive (/api/v1/archive/*) endpoints."""
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app

client = TestClient(app)


def test_ai_models_endpoint():
    resp = client.get("/api/v1/ai/models")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "success"
    model_ids = [m["id"] for m in body["models"]]
    assert "gemini-4-hydrogen" in model_ids
    assert "gemini-3.1-flash-lite" in model_ids


def test_ai_chat_local_telemetry_fallback(monkeypatch):
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")
    # Seed/evaluate one transaction so telemetry snapshot has data
    eval_resp = client.post(
        "/api/v1/transactions/evaluate",
        json={
            "user_id": "ai_test_user",
            "amount": 225.0,
            "recipient_vpa": "shop@okaxis",
            "device_id": "ai_test_device_1",
        },
    )
    assert eval_resp.status_code == 200

    chat_resp = client.post(
        "/api/v1/ai/chat",
        json={
            "messages": [{"role": "user", "content": "Summarize current fraud alerts and thresholds"}],
            "model": "gemini-4-hydrogen",
            "use_search_grounding": True,
            "include_telemetry": True,
        },
    )
    assert chat_resp.status_code == 200
    data = chat_resp.json()
    assert data["status"] == "success"
    assert "Threshold" in data["text"] or "Telemetry" in data["text"]
    assert isinstance(data["sources"], list)


def test_ai_search_intel_fallback(monkeypatch):
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")
    resp = client.post(
        "/api/v1/ai/search-intel",
        json={"query": "NPCI UPI micro-transaction fraud guidelines"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "success"
    assert body["query"] == "NPCI UPI micro-transaction fraud guidelines"
    assert "Threat Intelligence Briefing" in body["summary"]
    assert len(body["sources"]) >= 1
    assert body["searchedAt"]


def test_archive_endpoints_and_review_flow():
    eval_resp = client.post(
        "/api/v1/transactions/evaluate",
        json={
            "user_id": "archive_test_user",
            "amount": 640.0,
            "recipient_vpa": "merchant_arch@upi",
            "device_id": "arch_dev_1",
        },
    )
    assert eval_resp.status_code == 200
    txn_id = eval_resp.json()["txn_id"]

    # Record an analyst manual review override using privileged key
    rev_resp = client.post(
        f"/api/v1/transactions/{txn_id}/review",
        headers={"X-Admin-Key": settings.ADMIN_API_KEY},
        json={
            "decision": "APPROVE",
            "analyst_note": "Verified archive test customer",
            "blacklist_recipient": False,
        },
    )
    assert rev_resp.status_code == 200

    txns_resp = client.get("/api/v1/archive/transactions?limit=20&scope=all")
    assert txns_resp.status_code == 200
    txns_data = txns_resp.json()
    assert txns_data["status"] == "success"
    assert any(row["txn_id"] == txn_id for row in txns_data["data"])

    revs_resp = client.get("/api/v1/archive/reviews?limit=20")
    assert revs_resp.status_code == 200
    revs_data = revs_resp.json()
    assert revs_data["status"] == "success"
    assert any(r["txnId"] == txn_id and r["decision"] == "APPROVE" for r in revs_data["data"])

    pol_resp = client.get("/api/v1/archive/policy")
    assert pol_resp.status_code == 200
    pol_data = pol_resp.json()
    assert pol_data["status"] == "success"
    assert "thresholdLow" in pol_data["policy"]
    assert "thresholdHigh" in pol_data["policy"]
    assert isinstance(pol_data["blacklist"], list)
