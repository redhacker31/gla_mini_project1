# gla_mini_project1 — Fraud Shield

## Real-Time Anomaly Detection for Digital Micro-Transactions
**B.Tech Artificial Intelligence & Machine Learning (AIML) Capstone Project**  
- **Team Name & ID:** Quantumm Coders (Team ID: 40)
- **Institution:** GLA University

> **Prototype Disclaimer:** Fraud Shield is an academic capstone prototype designed for local simulation and evaluation. It uses a mock SMS gateway, SQLite local storage, and built-in sandbox convenience defaults, and is **not** production-ready for live banking or commercial payment traffic without external service integrations, secret management, and infrastructure hardening.

---

## 1. Repository Structure
- [`fraud-shield/`](./fraud-shield): Main application codebase
  - [`backend/`](./fraud-shield/backend): FastAPI ASGI service, Isolation Forest inference, risk engine, Step-Up OTP, SQLAlchemy persistence, and `pytest` suite
  - [`frontend/`](./fraud-shield/frontend): React 18 + Vite + Chart.js analyst dashboard & UPI checkout simulator
  - [`ml/`](./fraud-shield/ml): Synthetic UPI generator, batch feature pipeline, Isolation Forest training/evaluation scripts, and serialized `.joblib`/`.json` artifacts
  - [`docs/`](./fraud-shield/docs): Architecture, API snapshot, security threat model, evaluation, benchmark, and presentation docs
- [`Fraud_Shield_Project_Synopsis_finalpdf.pdf`](./Fraud_Shield_Project_Synopsis_finalpdf.pdf): Approved academic project synopsis
- [`docker-compose.yml`](./docker-compose.yml): Multi-service Docker Compose configuration (when Docker is installed)

---

## 2. Architecture Overview

```text
[ React + Vite UI (http://localhost:5173) ]
             │  (/api proxy via Vite or Nginx)
             ▼
[ FastAPI Gateway (http://127.0.0.1:8000) ]
  ├── Security Middleware: Token Bucket Rate Limiter + OWASP Headers + Input Sanitization
  ├── Sliding-Window Feature Service (5m, 1h, 24h counts/sums, delta-t, Shannon entropy, amount ratio)
  ├── Compiled Isolation Forest ML Worker (S_ml in [0, 1])
  ├── Composite Risk Engine (8 rule families / 10 rule branches + Logistic Sigmoid Fusion S(x))
  │     ├── S(x) < 0.45         -> LOW    -> APPROVED (0% friction)
  │     ├── 0.45 <= S(x) < 0.80 -> MEDIUM -> PENDING_VERIFICATION (6-digit CSPRNG Step-Up OTP, 180s TTL, 3 attempts, 2 resends)
  │     └── S(x) >= 0.80        -> HIGH   -> SECURITY_FLAGGED (Freeze & Analyst Review)
  └── SQLite (WAL Mode) + Salted SHA-256 DPDP Pseudonymization + Append-Only SHA-256 Audit Chain
```

---

## 3. Windows Setup & Run Commands

### Prerequisites
- **Python 3.12+** (tested on Python 3.12.10)
- **Node.js 20+** and **npm** (tested on Node v24.19.0 / npm 11.17.0)

### Step 1: Backend Setup (PowerShell)
```powershell
cd fraud-shield\backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Start the FastAPI backend:
```powershell
cd fraud-shield\backend
.\.venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000
```

### Step 2: Frontend Setup (Separate PowerShell Terminal)
> **Windows PowerShell Note:** If `npm` is blocked by execution policy (`npm.ps1 cannot be loaded`), use `npm.cmd`.

```powershell
cd fraud-shield\frontend
npm.cmd install
npm.cmd run dev
```

### URLs
- **Analyst Dashboard & Sandbox UI:** http://localhost:5173/
- **FastAPI OpenAPI Swagger UI:** http://127.0.0.1:8000/docs
- **Health Check Probe:** http://127.0.0.1:8000/api/v1/health

*(Optional Docker Compose when Docker Desktop is installed: `docker compose up --build -d`)*

---

## 4. Completed Features & Verification Results

### Implemented Features
- **Real-Time Evaluation Gateway:** `POST /api/v1/transactions/evaluate` with Pydantic v2 validation, SQLi/XSS/VPA sanitization, sliding-window behavioral features, compiled Isolation Forest scoring, and sigmoid rule fusion.
- **3-Tier Decision Lifecycle:** Automatic low-risk approval, medium-risk Step-Up OTP challenge, and high-risk freeze + manual analyst review (`POST /api/v1/transactions/{txn_id}/review`).
- **Hardened Step-Up OTP Lifecycle:** CSPRNG 6-digit tokens, salted SHA-256 storage, constant-time comparison, 180s TTL expiry enforcement (expired sessions cannot be renewed via `/auth/resend-otp` and return HTTP `410`), max 3 attempts lockout, max 2 active resends (invalidating prior OTPs), and replay rejection on already-verified sessions.
- **Persistence & DPDP Compliance:** Salted SHA-256 user/device pseudonymization, masked VPA storage, SQLite WAL persistence, startup sliding-window hydration, and sequential SHA-256 audit hash-chain verification.
- **Analyst Dashboard (4 Tabs):** `SOC Live Monitor`, `UPI Payment Sandbox`, `Explainability & What-If Lab`, and `Security & Blacklist Policy`, plus `Audit Ledger` and `SLA <50ms` modals.

### Automated Test & Build Results (Measured on Windows)
- **Backend `pytest` Suite (`.\.venv\Scripts\pytest.exe -v`):** **92 / 92 tests passing** (covers API evaluation, OTP expiration/resend/lockout/replay, explainability, persistence & audit tampering, security hardening, simulation, container specs, and performance benchmarks).
- **Frontend Production Build (`npm.cmd run build`):** Built cleanly with Vite 5.4.21 (`1501 modules transformed`).

### Performance & ML Benchmarks (Measured vs. Synopsis Targets)
- **Pipeline Latency (`BenchmarkService`, 100 iterations, SQLite WAL):**
  - Feature Extraction: `0.108 ms` mean, `0.145 ms` p95 (Budget `<= 10 ms`)
  - Compiled Isolation Forest ML: `0.239 ms` mean, `0.308 ms` p95 (Synopsis `<= 25 ms`)
  - Rules & Sigmoid Fusion: `0.062 ms` mean, `0.082 ms` p95 (Budget `<= 5 ms`)
  - Persistence & Audit Chaining: `6.810 ms` mean, `8.399 ms` p95 (Budget `<= 10 ms`)
  - **End-to-End Service Pipeline:** **`7.219 ms` mean, `8.947 ms` p95** (Target `<= 50 ms`)
- **HTTP Round-Trip (`TestClient`, 50 evaluations):** **`23.58 ms` mean, `32.67 ms` p95** (Target `<= 50 ms`)
- **Multi-Threaded Concurrency (`ThreadPoolExecutor` + SQLite WAL):**
  - 10 workers: `116.0 RPS`, 0 failures
  - 25 workers: `115.2 RPS`, 0 failures
  - 50 workers: `116.2 RPS`, 0 failures
  - *Gap vs. Synopsis:* Synopsis O1 targets `200 req/s` load; single-process SQLite WAL + serialized SHA-256 `chain_lock` peaks around `~116 RPS`.
- **ML Efficacy (`ml/artifacts/model_evaluation_report.json` on 6,000-record synthetic UPI held-out set, 0.60% fraud):** PR-AUC **`0.8119`** (Target `>= 0.75`), ROC-AUC **`0.9826`**, Recall @ 1% FPR **`80.56%`** (Target `>= 75%`).

---

## 5. Mock / Prototype Components & Known Limitations
1. **Mock SMS Gateway & Sandbox Helpers:** OTPs are stored in in-memory `MockSMSGateway` instead of Twilio/DLT SMS. Dev/sandbox helpers (`/api/v1/auth/latest-otp/{session_id}` and `/api/v1/system/security/generate-signature`) are enabled in `development`/`test` and return `403` when `ENVIRONMENT=production`.
2. **Demo Auth Defaults:** Default keys in `backend/app/config.py` and the fallback `VITE_ADMIN_API_KEY` in `frontend/src/services/api.js` exist for local academic demonstration only; there is no analyst login/JWT RBAC UI.
3. **`POST /api/v1/transactions/evaluate` Auth:** Left unauthenticated in dev/sandbox so the UPI Payment Sandbox works directly; production deployments require enforcing HMAC/API-key verification at the gateway.
4. **Rate Limiter Proxy Header:** `RateLimiterMiddleware` reads `X-Forwarded-For` directly; only safe behind a trusted reverse proxy that overwrites this header.
5. **Single-Node SQLite & Synthetic ML Benchmarks:** Production 200+ RPS scaling requires PostgreSQL + external state; ML evaluation metrics come from the synthetic UPI test partition rather than full Kaggle PaySim (6.3M) / ULB (284k) CSV downloads.
6. **Out-of-Scope / Unimplemented Synopsis Items:** Alembic versioned migrations, automated Locust/Playwright/Bandit CI pipelines, and the optional ("Could") Vernacular Voice/IVR OTP feature are not implemented in v1.

---

## 6. Step-by-Step College Presentation Demo Guide
1. **Start Services & Open Dashboard:** Start backend + frontend and open http://localhost:5173/. Confirm **Gateway Online** in the navbar.
2. **Seed Initial Data:** Click **Seed Demo Data** in the navbar to populate sample approved, challenged, and blocked transactions.
3. **Low-Risk Approval (`UPI Payment Sandbox` tab):** Select **Tea Stall (₹35)** -> click **Pay ₹35.00 via Fraud Shield** -> observe `LOW RISK`, `APPROVED`, sub-50ms latency, and no OTP prompt.
4. **Medium-Risk Step-Up OTP Flow:** Select **Velocity Test (₹480)** -> click **Fire Rapid Burst (x3)** -> the Step-Up OTP modal opens automatically -> click **Use Code** -> **Verify OTP Code** -> transaction promotes from `PENDING_VERIFICATION` to `APPROVED`.
5. **High-Risk Freeze & Analyst Review:** Select **Blacklisted Mule (₹350)** -> click **Pay ₹350.00 via Fraud Shield** -> observe `HIGH RISK` (`SECURITY_FLAGGED`). Click **Review** on the transaction row to test Analyst Approve/Reject override.
6. **Explainability & Security (`Explainability & What-If Lab` & `Security & Blacklist Policy` tabs):** Click **Explain** on any transaction to inspect feature attributions & sigmoid math, test live sliders, manage blacklisted VPAs, or verify the SHA-256 chain via **Audit Ledger** and **SLA <50ms** in the navbar.

For deeper documentation, see [`fraud-shield/docs/`](./fraud-shield/docs).
