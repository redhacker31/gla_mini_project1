# Fraud Shield: Real-Time Anomaly Detection for Digital Micro-Transactions

> **B.Tech AIML Capstone Project**  
> Team: Quantumm Coders (Team ID: 40) | GLA University

> **Academic Prototype Notice:** Fraud Shield is an academic prototype with a simulated SMS gateway, local SQLite persistence, and sandbox testing helpers. It is **not** production-ready without real telecom DLT/SMS integration, managed secrets, RBAC/JWT login, and PostgreSQL scaling.

---

## 1. Project Overview
Vulnerable digital wallet users in rural India face low-value transaction fraud (velocity bursts, collect-request phishing, smurfing, and micro-draining) where individual amounts fall beneath static bank thresholds (< INR 500).

**Fraud Shield** inspects streaming micro-transactions in real time:
- Extracts 9 sliding-window behavioral features (5m/1h/24h counts & sums, delta-t, recipient Shannon entropy, amount deviation ratio) plus device fingerprint signals.
- Scores anomalies via a precompiled **Isolation Forest** model (`n_estimators=100`, `max_samples=256`).
- Blends ML scores with deterministic security rules into a **calibrated Composite Risk Score $S(x) \in [0.0, 1.0]$**.
- Routes transactions through a 3-tier decision engine:
  - **Low Risk ($S(x) < 0.45$):** Auto-approved (`APPROVED`) with 0% friction.
  - **Medium Risk ($0.45 \le S(x) < 0.80$):** Challenged (`PENDING_VERIFICATION`) via 6-digit CSPRNG Step-Up OTP (180s TTL, max 3 attempts, max 2 active resends).
  - **High Risk ($S(x) \ge 0.80$):** Frozen (`SECURITY_FLAGGED`) for security review.

---

## 2. Windows Setup & Run Guide

### Backend Setup (PowerShell)
```powershell
cd fraud-shield\backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000
```
- Swagger UI: `http://127.0.0.1:8000/docs`
- Health Check: `http://127.0.0.1:8000/api/v1/health`

### Frontend Setup (Separate PowerShell Terminal)
> Use `npm.cmd` in PowerShell if script execution policy blocks `npm.ps1`.

```powershell
cd fraud-shield\frontend
npm.cmd install
npm.cmd run dev
```
- Web Application: `http://localhost:5173/`

### Running Tests & Benchmarks (Windows)
```powershell
cd fraud-shield\backend
.\.venv\Scripts\pytest.exe -v
```

```powershell
cd fraud-shield\frontend
npm.cmd run build
```

---

## 3. Verification & Benchmark Summary
- **Backend Tests:** `92 / 92` passing (`pytest -v`).
- **Frontend Build:** Vite production build passes (`1501 modules`).
- **Service Pipeline Latency (`BenchmarkService`, 100 iterations):** Mean `7.219 ms`, p95 `8.947 ms` (ML inference `0.239 ms` mean / `0.308 ms` p95).
- **HTTP Round-Trip Latency (`TestClient`, 50 requests):** Mean `23.58 ms`, p95 `32.67 ms` (`<= 50 ms` target met).
- **Concurrency Throughput:** `116.2 RPS` at 50 threads (`0` failures; below 200 RPS synopsis target due to single-node SQLite WAL + sequential audit lock serialization).
- **ML Evaluation (6,000-sample synthetic UPI held-out set):** PR-AUC `0.8119`, ROC-AUC `0.9826`, Recall @ 1% FPR `80.56%`.

---

## 4. College Presentation Demo Steps
1. Open `http://localhost:5173/` and verify **Gateway Online**.
2. Click **Seed Demo Data** to load sample records across all 3 risk tiers.
3. Open **UPI Payment Sandbox**:
   - **Low Risk:** Click `Tea Stall (₹35)` -> Submit -> `APPROVED`.
   - **Medium Risk + OTP:** Click `Velocity Test (₹480)` -> `Fire Rapid Burst (x3)` -> use the sandbox OTP banner to verify -> `APPROVED` (also supports testing wrong attempts/lockout and resend limits).
   - **High Risk:** Click `Blacklisted Mule (₹350)` -> Submit -> `SECURITY_FLAGGED`.
4. Open **Explainability & What-If Lab** to inspect feature waterfalls and sigmoid decomposition.
5. Open **Audit Ledger** and **SLA <50ms** in the top bar to demonstrate SHA-256 hash-chain verification and live latency profiling.
