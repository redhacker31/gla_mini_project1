# FRAUD SHIELD – Real-Time Anomaly Detection for Digital Micro-Transactions

A Project Report submitted in partial fulfilment of the requirements for the award of the degree of  
**Bachelor of Technology**  
in  
**Computer Science and Engineering (Specialization in Artificial Intelligence and Machine Learning)**

**Team Name:** Quantumm Coders (**Group / Team ID: 40**)

**By:**
1. **Keshav Pathak** (`12515500221`, Section `2D`, `keshav.pathak_cs.aiml25@gla.ac.in`)
2. **Gaurav Chaudhary** (`12515500159`, Section `2D`, `gaurav.chaudhary_cs.aiml25@gla.ac.in`)
3. **Adrash Parashar** (`12515500036`, Section `2A`, `adrash.parashar_cs.aiml25@gla.ac.in`)
4. **Gauri Agnihotri** (`12515500161`, Section `2E`, `gauri.agnihotri_cs.aiml25@gla.ac.in`)

**Under the Guidance of:**  
`[Project Guide Name]`

**Department of Computer Engineering & Applications**  
**Institute of Engineering & Technology**  
**GLA University, Mathura – 281406, INDIA**  
**December, 2026**

---

## DECLARATION

We hereby declare that the work presented in the B.Tech. Project **“Fraud Shield – Real-Time Anomaly Detection for Digital Micro-Transactions”**, submitted in partial fulfilment of the requirements for the award of the degree of Bachelor of Technology in Computer Science and Engineering (Specialization in Artificial Intelligence and Machine Learning) to the Department of Computer Engineering & Applications of **GLA University, Mathura**, is an authentic record of our own work carried out under the supervision of **`[Project Guide Name]`**.

The contents of this project report, in full or in parts, have not been submitted to any other Institute or University for the award of any degree.

| Candidate Name | University Roll No. | Section | Course | Email | Signature |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **Keshav Pathak** | `12515500221` | `2D` | B.Tech CS (AIML) | `keshav.pathak_cs.aiml25@gla.ac.in` | ________________ |
| **Gaurav** | `12515500159` | `2D` | B.Tech CS (AIML) | `gaurav.chaudhary_cs.aiml25@gla.ac.in` | ________________ |
| **Adrash Parashar** | `12515500036` | `2A` | B.Tech CS (AIML) | `adrash.parashar_cs.aiml25@gla.ac.in` | ________________ |
| **Gauri Agnihotri** | `12515500161` | `2E` | B.Tech CS (AIML) | `gauri.agnihotri_cs.aiml25@gla.ac.in` | ________________ |

---

## ACKNOWLEDGEMENT

We express our sincere gratitude to everyone who supported and guided us throughout the successful completion of this project. First and foremost, we extend our heartfelt thanks to our respected project guide, **`[Project Guide Name]`**, for continuous encouragement, valuable technical feedback, and insightful suggestions at every stage of the project titled **“Fraud Shield – Real-Time Anomaly Detection for Digital Micro-Transactions”**. Their guidance has been fundamental in shaping the architecture and outcome of this work.

We are deeply thankful to the **Department of Computer Engineering & Applications** and **GLA University, Mathura**, for providing a supportive learning environment, computing resources, and infrastructure that enabled the smooth execution of this project. Working together on this system significantly strengthened our understanding of machine learning, real-time backend engineering, cybersecurity, and full-stack development.

We also extend our gratitude to **`[Head of Department Name]`**, Head of Department, faculty members, classmates, and our families for their cooperation, encouragement, and patience throughout the development process.

**Team Quantumm Coders (Team ID: 40):**  
- **Keshav Pathak** (`12515500221`)  
- **Gaurav** (`12515500159`)  
- **Adrash Parashar** (`12515500036`)  
- **Gauri Agnihotri** (`12515500161`)

---

## ABSTRACT

Digital micro-transactions (`< INR 1,000`) executed over Unified Payments Interface (UPI) and mobile digital wallets form the backbone of grassroots financial inclusion across rural and semi-urban India. However, first-time digital wallet users are increasingly targeted by low-ticket fraud schemes—including rapid-fire velocity bursts, multi-mule account smurfing, unrecognized device hijacking, and collect-request phishing. Traditional rule engines configured with high monetary cutoffs (e.g., flagging transactions `>= INR 10,000`) fail completely when attackers split illicit transfers into multiple fractional payments below `INR 1,000`, while deep neural fraud models suffer from multi-second inference latency and cold-start failure on new user accounts.

**Fraud Shield** is an edge-compatible, real-time AI/ML behavioral anomaly detection and adaptive risk-based authentication platform designed specifically to protect vulnerable first-time digital wallet users in micro-transaction corridors. The platform combines a **9-feature streaming sliding-window pipeline** (`5m`, `1h`, and `24h` transaction frequency, monetary sums, inter-arrival time `delta_t_seconds`, recipient Shannon entropy, and 24-hour amount deviation ratio) with an unsupervised **Isolation Forest** model (`n_estimators=100`, `max_samples=256`) and a deterministic domain security rule matrix blended via **calibrated logistic sigmoid fusion** into a bounded composite score `S(x)` in `[0.0, 1.0]`. Evaluated transactions are classified across three operational tiers in **under 50 ms (p95)**: routine commerce (`S(x) < 0.45`) settles frictionlessly without prompts; suspicious deviations (`0.45 <= S(x) < 0.80`) trigger immediate out-of-band **Step-Up SMS Multi-Factor Authentication (MFA)** via CSPRNG 6-digit OTP; and critical threats (`S(x) >= 0.80` or blacklisted VPAs) are frozen immediately.

Beyond real-time scoring, Fraud Shield enforces India’s **Digital Personal Data Protection (DPDP) Act 2023** through salted SHA-256 pseudonymization (`user_hash`, `device_hash`), masks recipient VPAs in storage and UI outputs, protects state-changing endpoints with **HMAC-SHA256 anti-replay signatures** and **Token Bucket rate limiting**, and records every decision in an immutable **append-only SHA-256 cryptographic audit hash-chain**. An interactive 7-tab **React + Vite + Chart.js + Three.js SOC Console** paired with an **Explainability & What-If Studio**, **3D Threat Vault**, **AI SOC Copilot**, and **Analyst Watchlist & Archive** empowers risk analysts to monitor live traffic, inspect per-feature attributions, tune dynamic policies persisted in SQLite WAL, and verify end-to-end ledger integrity. Empirical evaluation confirms a **Precision-Recall AUC of 0.8119**, **Recall @ 1% FPR of 80.56%**, **91/91 passing automated pytest tests**, and sub-50ms SLA compliance (`19.69 ms` benchmark p95).

---

## TABLE OF CONTENTS

| Section | Title |
| :--- | :--- |
| — | Declaration |
| — | Acknowledgement |
| — | Abstract |
| — | Table of Contents |
| — | List of Tables |
| — | List of Figures |
| **CHAPTER 1** | **INTRODUCTION** |
| 1.1 | Overview and Motivation |
| 1.2 | Problem Statement & Objectives |
| 1.3 | Summary of Similar Applications |
| 1.4 | Project Work Division Across 4 Team Members |
| 1.5 | Organization of the Project Report |
| **CHAPTER 2** | **SOFTWARE REQUIREMENT ANALYSIS** |
| 2.1 | Introduction to Requirement Analysis |
| 2.2 | Feasibility Study |
| 2.3 | Functional Requirements |
| 2.4 | Non-Functional Requirements |
| 2.5 | Use Case Descriptions |
| 2.6 | Module Descriptions |
| **CHAPTER 3** | **SOFTWARE DESIGN** |
| 3.1 | System Architecture Overview |
| 3.2 | Data Flow Diagrams |
| 3.3 | UML Diagrams |
| 3.4 | Database Design |
| **CHAPTER 4** | **IMPLEMENTATION AND USER INTERFACE** |
| 4.1 | Technology Stack Used |
| 4.2 | AI/ML & Risk Scoring Architecture |
| 4.3 | Frontend Implementation |
| 4.4 | Detailed File-Level Contribution Map (4 Members) |
| **CHAPTER 5** | **SOFTWARE TESTING** |
| 5.1 | Automated Backend Testing (`pytest`) |
| 5.2 | Model Evaluation & SLA Performance Benchmarking |
| 5.3 | Black Box & Security Hardening Test Cases |
| 5.4 | Concurrency & Hash-Chain Integrity Verification |
| **CHAPTER 6** | **CONCLUSION** |
| **CHAPTER 7** | **SUMMARY** |
| — | REFERENCES |
| — | APPENDIX A: List of Abbreviations |
| — | APPENDIX B: Sample API Endpoints |

---

## LIST OF TABLES

| Table No. | Title |
| :--- | :--- |
| Table 1.1 | Comparison of Existing Fraud Prevention Systems vs. Fraud Shield |
| Table 1.2 | Team Role Allocation & High-Level Work Division (4 Members) |
| Table 2.1 | Feasibility Study Summary |
| Table 2.2 | Functional Requirements of Fraud Shield |
| Table 2.3 | Non-Functional Requirements & SLA Targets |
| Table 2.4 | Use Case 1: Routine Micro-Transaction Auto-Approval |
| Table 2.5 | Use Case 2: Medium-Risk Velocity Burst & Step-Up OTP Challenge |
| Table 2.6 | Use Case 3: High-Risk Block, Analyst Override & VPA Blacklisting |
| Table 3.1 | Database Table – `users` |
| Table 3.2 | Database Table – `transactions` |
| Table 3.3 | Database Table – `risk_assessments` |
| Table 3.4 | Database Table – `otp_sessions` |
| Table 3.5 | Database Table – `audit_logs` |
| Table 3.6 | Database Table – `blacklist_entries` & `system_policies` |
| Table 4.1 | Technology Stack Summary |
| Table 4.2 | 9-Feature Sliding-Window Behavioral Vector |
| Table 4.3 | Deterministic Security Rule Matrix |
| Table 4.4 | Member-Wise File & Component Ownership Matrix |
| Table 5.1 | Isolation Forest Empirical Evaluation Metrics (6,000 Held-Out Samples) |
| Table 5.2 | Subcomponent SLA Latency Breakdown |
| Table 5.3 | Black Box & Security Test Case Specifications |

---

## LIST OF FIGURES

| Figure No. | Title |
| :--- | :--- |
| Figure 1.1 | Fraud Shield Layered System Architecture |
| Figure 3.1 | Level 0 Data Flow Diagram (Context Diagram) |
| Figure 3.2 | Level 1 Data Flow Diagram (Evaluation & OTP Pipeline) |
| Figure 3.3 | Transaction Lifecycle State Transition & Sequence Flow |
| Figure 3.4 | Entity-Relationship Diagram (SQLite WAL Relational Schema) |
| Figure 4.1 | Model PR & ROC Performance Curves (`pr_roc_curve.png`) |
| Figure 4.2 | Dataset EDA Overview (`eda_comparison_overview.png`) |
| Figure 5.1 | SLA Concurrency & Component Latency Profile (`performance_benchmark_plot.png`) |

---

# CHAPTER 1: INTRODUCTION

## 1.1 Overview and Motivation

India’s Unified Payments Interface (UPI) processes billions of monthly digital wallet and peer-to-peer transactions, bringing millions of first-time rural and semi-urban users into the formal digital economy. Over 80% of everyday UPI volume consists of low-value micro-transactions (`< INR 1,000`) for groceries, utilities, transit, and local commerce.

Despite strong core banking switch reliability, fraudsters increasingly exploit rural and novice users through low-ticket attack strategies that evade legacy fraud controls:
- **Static Monetary Blindness:** Legacy rule filters trigger alerts only on large transfers (`>= INR 10,000`). Multiple rapid siphoning transfers of `INR 250–950` pass completely unnoticed.
- **Velocity Burst & Smurfing Attacks:** Compromised accounts suffer 5–10 automated rapid-fire micro-transfers spread across rotating mule VPAs within seconds.
- **Account Takeover via Unrecognized Devices:** Attackers authenticate from unseen device fingerprints or emulators shared across multiple victim accounts.
- **Verification Fatigue:** Enforcing OTP/MFA on every single `INR 50` routine purchase creates severe friction for rural merchants and pushes users back to cash.
- **Latency Bottlenecks:** Heavy deep neural networks (250–2,000 ms inference time) cannot sit inline inside synchronous UPI payment gateways requiring `< 50 ms` response SLAs.

**Fraud Shield** solves these challenges by combining real-time unsupervised ML (`Isolation Forest`) with deterministic micro-transaction security rules, adaptive 3-tier Step-Up SMS OTP friction, DPDP Act 2023 privacy preservation, and an analyst Security Operations Center (SOC) dashboard—executed inside a strict sub-50ms latency budget.

## 1.2 Problem Statement & Objectives

**Problem Statement:**  
*Protect vulnerable first-time digital wallet users in rural regions by identifying fraudulent micro-transaction patterns through real-time anomaly detection and triggering immediate SMS-based multi-factor authentication (MFA).*

**Completed Project Objectives (100%):**
1. **Sub-50ms Streaming Feature Extraction:** Compute a 9-feature sliding-window behavioral profile (`5m`, `1h`, `24h` frequencies and sums, `delta_t_seconds`, recipient Shannon entropy, and amount deviation ratio) in under `1 ms`, hydrated across server restarts from SQLite WAL.
2. **Cold-Start Resilient Unsupervised ML Scoring:** Train and deploy an `IsolationForest` model (`n_estimators=100`, `max_samples=256`) normalized to `[0.0, 1.0]` achieving `PR-AUC >= 0.75` and `Recall @ 1% FPR >= 75%`.
3. **Calibrated 3-Tier Composite Risk Engine:** Fuse ML anomaly score with deterministic rules (blacklist match, rapid-fire `< 15s`, velocity burst, recipient churn, repeated OTP failures, unrecognized/shared device, and `>= INR 1,000` limit guard) via logistic sigmoid fusion.
4. **Secure Step-Up SMS MFA Engine:** Issue CSPRNG 6-digit OTP challenges (`180s` TTL, salted SHA-256 digest, max 3 verification attempts, max 2 resends) selectively on Medium Risk (`0.45 <= S(x) < 0.80`) transactions.
5. **DPDP Act 2023 Privacy & Tamper-Evident Auditability:** Pseudonymize user/device identifiers via HMAC/salted SHA-256, mask VPAs, enforce HMAC-SHA256 gateway signatures and Token Bucket rate limits, and link every state transition in an append-only SHA-256 hash-chain.
6. **Full-Stack SOC Console, XAI, 3D Threat Vault & AI Copilot:** Build a consolidated React + Vite analyst portal featuring live KPI charts, Payment Sandbox, Explainability & What-If Studio, Policy/Blacklist tuning, Three.js Threat Vault, Gemini AI SOC Copilot, and Firebase Watchlist & Archive.

## 1.3 Summary of Similar Applications

| System / Platform | Target Domain | Core Approach | Latency SLA | Limitations Compared to Fraud Shield |
| :--- | :--- | :--- | :--- | :--- |
| **Conventional Static Rule Engines** | Retail Banking | Fixed boolean cutoffs (`> INR 10,000`) | `< 5 ms` | Completely bypassed by fractional micro-smurfing (`< INR 1,000`). |
| **FICO Falcon Fraud Manager** | Tier-1 Global Banks | Consortium neural scoring | Enterprise (~100+ ms) | Closed-source, high licensing cost, weak cold-start resilience for new rural users. |
| **Feedzai RiskOps** | Large Card Networks | Heavy ensemble & graph ML | Cloud cluster | High infrastructure cost; not tailored to edge micro-UPI latency budgets. |
| **Fraud Shield (Team 40)** | **Rural & UPI Micro-Transactions (`< INR 1,000`)** | **Sliding-window features + Isolation Forest + Sigmoid rule fusion + Step-Up SMS OTP** | **`< 50 ms` p95 (measured `19.69 ms`)** | **Open-source, DPDP Act 2023 compliant, zero-PII disk storage, full XAI + SOC console.** |

## 1.4 Project Work Division Across 4 Team Members

To ensure balanced engineering ownership across Machine Learning, Backend Data Systems, Cybersecurity/Authentication, and Frontend UI/Testing/Documentation, work for **Team Quantumm Coders (Team ID: 40)** is divided equally among the **four members**:

| Member Name | Roll No. & Sec | Primary Role | Core Work Package & Deliverables |
| :--- | :---: | :--- | :--- |
| **Keshav Pathak** | `12515500221` (`2D`) | **Product Lead, ML Architect & Risk/AI Engine Lead** | • End-to-end system architecture & project leadership (`app/main.py`, `app/config.py`)<br>• Isolation Forest model training, evaluation & normalization (`fraud-shield/ml/training/`, `anomaly_detector.py`)<br>• Composite Sigmoid Risk Engine & deterministic rule matrix (`risk_engine.py`)<br>• Explainability & What-If sensitivity engine (`explainability_service.py`, `explainability.py`)<br>• Gemini AI SOC Copilot integration & local telemetry fallback (`ai_copilot.py`) |
| **Gaurav** | `12515500159` (`2D`) | **Backend API & Data Engineering Lead** | • Dataset synthesis, PaySim/ULB loaders & EDA notebooks (`ml/data_processing/`, `ml/notebooks/`)<br>• Streaming 9-feature sliding-window pipeline & startup SQLite hydration (`feature_engineering.py`)<br>• FastAPI REST transaction gateway, dashboard metrics & archive routes (`transactions.py`, `dashboard.py`, `transaction_service.py`)<br>• SQLAlchemy 2.0 models, WAL session tuning & repositories (`models/`, `repositories/`, `database/`)<br>• Multi-stage Dockerfiles & Docker Compose orchestration (`Dockerfile`, `docker-compose.yml`) |
| **Adrash Parashar** | `12515500036` (`2A`) | **Cybersecurity, Privacy & Step-Up Authentication Lead** | • Adaptive 6-digit CSPRNG Step-Up OTP service & SMS gateway sandbox (`otp_service.py`, `sms_gateway.py`, `authentication.py`)<br>• Gateway HMAC-SHA256 signature verification & anti-replay guard (`hmac_auth.py`)<br>• Token Bucket rate limiter, OWASP headers & anti-injection/VPA sanitizer (`rate_limiter.py`, `security_headers.py`, `sanitization.py`)<br>• DPDP Act 2023 salted SHA-256 pseudonymization & VPA masking (`hashing.py`)<br>• Thread-safe append-only SHA-256 audit hash-chain & streaming verifier (`audit_repo.py`, `security.py`) |
| **Gauri Agnihotri** | `12515500161` (`2E`) | **Frontend UI/UX, QA Testing & Documentation Lead** | • Consolidated React + Vite + Chart.js + Three.js SOC frontend (`App.jsx`, `FraudOpsTabs.jsx`, `Modals.jsx`, `PortalAndAI.jsx`, `api.js`, `index.css`)<br>• Firebase Google SSO Auth & Firestore analyst watchlist integration (`AuthContext.jsx`)<br>• Attack traffic generator & real-time stream simulator (`simulation_service.py`, `simulation.py`)<br>• Sub-50ms SLA benchmarking suite & 91-test `pytest` verification (`benchmark_service.py`, `tests/`)<br>• Complete technical documentation, viva demo script & final project report (`docs/`) |

### Work Effort Distribution Breakdown (25% Each Across 4 Members)

```
+-----------------------------------------------------------------------------+
|                    FRAUD SHIELD TEAM 40 WORK ALLOCATION                     |
+----------------------------------+------------------------------------------+
| Member 1: Keshav Pathak (25%)    | Member 2: Gaurav (25%)                   |
| - Isolation Forest ML Pipeline   | - PaySim/ULB/UPI Data & EDA Pipeline     |
| - Composite Sigmoid Risk Engine  | - 9-Feature Sliding-Window Engine        |
| - XAI Waterfall & What-If Studio | - FastAPI Gateway, Archive & SQLite WAL  |
| - AI SOC Copilot (/api/v1/ai/*)  | - Docker & Nginx Multi-Container Setup   |
+----------------------------------+------------------------------------------+
| Member 3: Adrash Parashar (25%)  | Member 4: Gauri Agnihotri (25%)          |
| - Step-Up CSPRNG SMS OTP Engine  | - React 7-Tab SOC Console & 3D Vault     |
| - HMAC-SHA256 & Anti-Replay Auth | - Firebase Auth & Firestore Watchlist    |
| - Token Bucket & Sanitization    | - Attack Simulation & SLA Profiler       |
| - DPDP Hashing & Audit Chain     | - 91 Pytest Tests & Project Report       |
+----------------------------------+------------------------------------------+
```

*Figure 1.1: Balanced 4-Member Engineering Responsibility Matrix for Fraud Shield.*

## 1.5 Organization of the Project Report

This report follows the standard academic structure across seven chapters:
- **Chapter 1 – Introduction:** Domain motivation, problem statement, comparative systems, 4-member work division, and report layout.
- **Chapter 2 – Software Requirement Analysis:** Feasibility study, functional/non-functional requirements, use cases, and module descriptions.
- **Chapter 3 – Software Design:** Layered architecture, Level 0/1 DFDs, UML state/sequence diagrams, and SQLite relational schema design.
- **Chapter 4 – Implementation & User Interface:** Tech stack, ML & sigmoid scoring math, consolidated frontend architecture, and member-wise code ownership.
- **Chapter 5 – Software Testing:** `pytest` unit/integration suite (`91` tests), ML PR-AUC/ROC metrics, SLA concurrency benchmarks, and security test cases.
- **Chapter 6 – Conclusion:** Key outcomes, compliance impact, and future enhancements.
- **Chapter 7 – Summary:** Executive summary of the completed prototype.
- **References & Appendices:** IEEE references, abbreviations, and complete `/api/v1/*` API reference.

---

# CHAPTER 2: SOFTWARE REQUIREMENT ANALYSIS

## 2.1 Introduction to Requirement Analysis

Requirement analysis was conducted to address two competing constraints in micro-payment security:
1. **Zero Friction on Routine Rural Payments:** Everyday purchases under `INR 1,000` must settle instantly without interrupting users with SMS OTP prompts.
2. **Immediate Interception of Micro-Drain Attacks:** Rapid automated transfers, smurfing across multiple VPAs, unrecognized/shared device logins, and blacklisted recipients must trigger immediate Step-Up MFA or account protection.

All requirements map to four operational actors: **Rural Digital Wallet User**, **Payment Gateway Simulator**, **SOC Fraud Analyst**, and **System Policy Administrator**.

## 2.2 Feasibility Study

| Feasibility Type | Description | Analysis | Conclusion |
| :--- | :--- | :--- | :--- |
| **Technical Feasibility** | Evaluates ML inference latency, streaming state, and web console stack. | FastAPI ASGI, scikit-learn `IsolationForest`, SQLite WAL, React 18, Chart.js, and Three.js all run efficiently on standard commodity CPUs without GPUs. | **Feasible** |
| **Operational Feasibility** | Assesses usability for non-technical wallet users and SOC analysts. | Low-risk txns require 0 extra steps; Medium-risk prompts show clear 6-digit OTP; analysts get visual XAI deltas, 3D threat topology, and 1-click reviews. | **Highly Feasible** |
| **Economic Feasibility** | Evaluates licensing, compute, and deployment expenses. | 100% open-source stack (Python, FastAPI, SQLite, React, Docker). Zero enterprise fraud licensing fees; deployable on free/low-cost cloud VMs. | **Cost-Effective** |
| **Legal Feasibility** | Validates compliance with Indian data privacy & banking norms. | Adheres to DPDP Act 2023 (salted SHA-256 user/device hashing, masked VPAs) and RBI Digital Payment Security Controls (adaptive 2FA Step-Up OTP). | **Compliant** |
| **Schedule Feasibility** | Confirms completion within one academic semester. | Executed across iterative engineering phases (ML pipeline -> Backend API -> Security -> 7-Tab UI -> Testing/Docker -> Codebase Consolidation). | **Completed On Time** |

## 2.3 Functional Requirements

| S.No. | Requirement | Description | Primary Owner |
| :---: | :--- | :--- | :--- |
| **FR-1** | Micro-Transaction Evaluation | Ingest JSON payloads (`user_id`, `amount`, `recipient_vpa`, `device_id`, `channel`, `timestamp`) and return 3-tier verdict (`LOW`/`MEDIUM`/`HIGH`) + `S(x)`. | Gaurav / Keshav Pathak |
| **FR-2** | Streaming Feature Pipeline | Extract 9 temporal velocity, inter-arrival delta, recipient Shannon entropy, and deviation features; hydrate last 24h windows on startup. | Gaurav |
| **FR-3** | Hybrid ML + Rule Scoring | Score normalized feature vector with Isolation Forest (`scikit-learn`) and blend deterministic rule penalties via logistic sigmoid. | Keshav Pathak |
| **FR-4** | Adaptive Step-Up SMS OTP | Issue CSPRNG 6-digit OTP (`180s` TTL, max 3 attempts, max 2 resends) on Medium Risk; update transaction to `APPROVED` or `REJECTED`. | Adrash Parashar |
| **FR-5** | Security & Policy Console | Persist dynamic Low/High risk thresholds and blacklisted VPAs in SQLite (`SystemPolicy`, `BlacklistEntry`) protected by `X-Admin-Key` / `HMAC-SHA256`. | Adrash Parashar / Gaurav |
| **FR-6** | Cryptographic Audit Ledger | Append every evaluation, review, OTP result, and policy mutation to an immutable SHA-256 hash-chain verified via `/transactions/audit/verify`. | Adrash Parashar |
| **FR-7** | Explainability & What-If Studio | Compute signed feature attribution deltas and simulate hypothetical threshold/velocity scenarios before deploying policy changes. | Keshav Pathak |
| **FR-8** | 7-Tab SOC Dashboard & 3D Vault | Render live KPIs, Chart.js distributions, Attack Simulation, 3D Threat Topology (`Three.js`), AI SOC Copilot (`Gemini`), and Watchlist/Archive (`Firebase`). | Gauri Agnihotri |

## 2.4 Non-Functional Requirements

| S.No. | Quality Attribute | Target Metric / Specification | Verification Method |
| :---: | :--- | :--- | :--- |
| **NFR-1** | **End-to-End Evaluation Latency** | `p95 <= 50.0 ms` under single and concurrent load (`<= 20 ms` ML inference). | `benchmark_service.py` / SLA Profiler |
| **NFR-2** | **Detection Efficacy** | `PR-AUC >= 0.75` and `Recall @ 1% FPR >= 75.0%` on imbalanced test stream. | `evaluate_model.py` (`0.8119` / `80.56%`) |
| **NFR-3** | **Privacy & DPDP Compliance** | Zero plaintext phone numbers, user IDs, device IDs, or full VPAs persisted. | `hashing.py` + `test_security_hardening.py` |
| **NFR-4** | **Concurrency & Data Integrity** | Single-worker `--workers 1` + SQLite WAL + `RLock` prevents audit hash-chain forks. | `test_refinements_and_hardening.py` |
| **NFR-5** | **DoS & Injection Resilience** | Token Bucket rate limiting (`120 req/min`, burst `40`) + strict VPA/SQLi/XSS filters. | `rate_limiter.py` + `sanitization.py` |
| **NFR-6** | **Reliability & Atomicity** | Roll back DB cleanly and return HTTP `503` if persistence fails (never approve unrecorded txns). | `transaction_service.py` |

## 2.5 Use Case Descriptions

### Use Case 1: Routine Micro-Transaction Auto-Approval (`UC-01`)

| Field | Detail |
| :--- | :--- |
| **Use Case ID** | `UC-01` |
| **Actor** | Wallet Client / Payment Gateway |
| **Precondition** | Gateway submits valid transaction payload (`amount < 1000`, valid VPA). |
| **Main Flow** | 1. FastAPI validates schema and sanitizes strings.<br>2. `FeatureEngineeringService` extracts 9 sliding-window features (`< 0.3 ms`).<br>3. `AnomalyDetectorService` + `RiskEngineService` compute `S(x) < 0.45` (`LOW`).<br>4. Transaction saved as `APPROVED` + audit hash-chain entry committed. |
| **Postcondition** | Returns HTTP `200` with `APPROVED` in `< 50 ms` without OTP prompt. |

### Use Case 2: Medium-Risk Velocity Burst & Step-Up OTP (`UC-02`)

| Field | Detail |
| :--- | :--- |
| **Use Case ID** | `UC-02` |
| **Actor** | Wallet User & OTP Verification Service |
| **Precondition** | Rapid transaction sequence triggers `RULE_RAPID_FIRE` / `RULE_NEW_OR_SHARED_DEVICE`. |
| **Main Flow** | 1. Risk Engine scores `0.45 <= S(x) < 0.80` (`MEDIUM`).<br>2. Transaction saved as `PENDING_VERIFICATION`; `OTPService` generates CSPRNG 6-digit OTP (`180s` TTL).<br>3. User enters OTP in `OtpModal` -> `POST /api/v1/auth/verify-otp`.<br>4. Hash verified in constant time -> transaction transitions to `APPROVED`. |
| **Alternate Flow** | 3 invalid OTP attempts or TTL expiry locks session (`REJECTED`), incrementing 24h failed-OTP history. |

### Use Case 3: High-Risk Freeze & Analyst Override (`UC-03`)

| Field | Detail |
| :--- | :--- |
| **Use Case ID** | `UC-03` |
| **Actor** | SOC Fraud Analyst |
| **Precondition** | Blacklisted VPA, `amount >= 1000`, or severe burst yields `S(x) >= 0.80` (`HIGH`). |
| **Main Flow** | 1. System sets status `SECURITY_FLAGGED` immediately.<br>2. Analyst inspects feature attributions in Explainability Lab or `TransactionDetailModal`.<br>3. Analyst submits manual decision (`APPROVE` or `REJECT` + `blacklist_recipient: true`) with `X-Admin-Key`.<br>4. Blacklist persisted to SQLite (`BlacklistEntry`) and logged to `AuditLog`. |
| **Postcondition** | Future transfers to that VPA automatically trigger `RULE_BLACKLISTED_RECIPIENT`. |

## 2.6 Module Descriptions

1. **Module 1 – Streaming Feature & ML Scoring Module (`Keshav Pathak` & `Gaurav`):** Maintains sliding-window buffers (`5m`, `1h`, `24h`) hydrated from SQLite at startup, extracts 9 behavioral features, and executes scikit-learn `IsolationForest` scoring.
2. **Module 2 – Composite Risk, Policy & Explainability Module (`Keshav Pathak`):** Evaluates 8 deterministic security rules, fuses scores via calibrated logistic sigmoid, persists dynamic thresholds & blacklists, and generates signed feature attributions & What-If simulations.
3. **Module 3 – Step-Up OTP & Security Hardening Module (`Adrash Parashar`):** Manages CSPRNG OTP generation/verification/resend, HMAC-SHA256 gateway signatures, Token Bucket rate limiting, input sanitization, DPDP pseudonymization, and tamper-evident audit logging.
4. **Module 4 – Ingestion Gateway, Archive & Persistence Module (`Gaurav`):** Exposes FastAPI `/api/v1/*` routes, SQLAlchemy 2.0 ORM models, SQLite WAL persistence, and containerized Docker/Nginx builds.
5. **Module 5 – 7-Tab React SOC Console, AI Copilot & QA Suite (`Gauri Agnihotri`):** Delivers the consolidated React frontend (`App.jsx`, `FraudOpsTabs.jsx`, `Modals.jsx`, `PortalAndAI.jsx`, `AuthContext.jsx`), Three.js 3D Threat Vault, Gemini AI Copilot integration, attack simulator, SLA profiler, and 91 automated `pytest` checks.

---

# CHAPTER 3: SOFTWARE DESIGN

## 3.1 System Architecture Overview

Fraud Shield follows a clean, layered 3-tier micro-architecture designed for single-worker deterministic state paired with SQLite WAL persistence:

1. **Presentation Layer (`fraud-shield/frontend/src/`):** Consolidated React 18 + Vite SPA communicating via `/api/v1/*` reverse proxy (`vite.config.js` in dev, `nginx.conf` in Docker), supporting Chart.js analytics, Three.js interactive 3D Threat Vault (`FraudShield3DScene`), and Firebase Google SSO (`AuthContext.jsx`).
2. **Application & ML Layer (`fraud-shield/backend/app/`):** FastAPI ASGI application (`uvicorn --workers 1`) protected by `SecurityHeadersMiddleware`, `RateLimiterMiddleware`, `hmac_auth.py`, and `sanitization.py`, orchestrating `FeatureEngineeringService`, `AnomalyDetectorService`, `RiskEngineService`, `OTPService`, `ExplainabilityService`, and `ai_copilot`.
3. **Persistence & Audit Layer (`SQLite WAL` + `SQLAlchemy 2.0`):** Durable tables (`users`, `transactions`, `risk_assessments`, `otp_sessions`, `audit_logs`, `blacklist_entries`, `system_policies`) protected by `AuditRepository.chain_lock` (`threading.RLock`) so concurrent evaluations never fork the SHA-256 hash-chain.

## 3.2 Data Flow Diagrams

### Level 0 DFD – Context Diagram

```
[Wallet Client / Gateway] ──(1. Txn JSON + Signature)──▶ +----------------------+
                                                         |     FRAUD SHIELD     |
[SOC Analyst Console]     ◀─(2. Risk Verdict / Telemetry)|  REAL-TIME DEFENSE   |
[SOC Analyst Console]     ──(3. OTP / Review / Policy)──▶|        SYSTEM        |
                                                         +----------------------+
```

*Figure 3.1: Level 0 Data Flow Diagram (Context Diagram).*

### Level 1 DFD – Transaction Evaluation & Step-Up Authentication Pipeline

```
[Payment Gateway]
       │ (1) POST /api/v1/transactions/evaluate
       ▼
[1.0 Sanitization & Rate Limit Gate]
       │ (2) Validated Payload + DPDP user_hash & device_hash
       ▼
[2.0 Sliding-Window Feature Engine] ◀──(Startup Hydration)── [(D1) transactions DB]
       │ (3) 9-Feature Vector [amount, 5m/1h/24h, delta_t, entropy, ratio]
       ▼
[3.0 Isolation Forest ML + 8-Rule Engine] ◀────────────────── [(D2) system_policies & blacklist]
       │ (4) Composite Score S(x) in [0, 1] + Risk Tier
       ├──────────────┬────────────────────────┐
   S < 0.45    0.45 <= S < 0.80            S >= 0.80
       │              │                        │
       ▼              ▼                        ▼
 [APPROVED]   [4.0 Step-Up SMS OTP]    [SECURITY_FLAGGED]
                      │
              [(D3) otp_sessions] ──▶ [5.0 Cryptographic Audit Hash-Chain (audit_logs)]
```

*Figure 3.2: Level 1 Data Flow Diagram.*

## 3.3 UML Diagrams

### Transaction Lifecycle State Transition & Sequence Flow

```
Wallet Client            FastAPI Gateway           ML & Risk Engine          OTP & Audit Store
     │                          │                          │                         │
     │──POST /evaluate─────────▶│                          │                         │
     │                          │──Extract 9 Features─────▶│                         │
     │                          │                          │──IsolationForest+Rules──│
     │                          │◀─Composite S(x) & Tier───│                         │
     │                          │                          │                         │
     │   [If LOW: S < 0.45]     │───────────────────────────────────────────────────▶│ Commit APPROVED + Hash Chain
     │◀──200 APPROVED (<50ms)───│                                                    │
     │                          │                                                    │
     │   [If MEDIUM: 0.45..0.8] │───────────────────────────────────────────────────▶│ Save PENDING + CSPRNG OTP
     │◀──200 PENDING + sess_id──│                                                    │
     │──POST /auth/verify-otp──▶│───────────────────────────────────────────────────▶│ Verify SHA-256 OTP Digest
     │◀──200 APPROVED───────────│                                                    │ Commit Audit Log
     │                          │                                                    │
     │   [If HIGH: S >= 0.80]   │───────────────────────────────────────────────────▶│ Freeze SECURITY_FLAGGED
     │◀──200 SECURITY_FLAGGED───│                                                    │
```

*Figure 3.3: Transaction Evaluation & Adaptive Step-Up OTP Sequence Diagram.*

## 3.4 Database Design (SQLite WAL via SQLAlchemy 2.0)

### Table 3.1: `users`
| Column | Data Type | Key | Description |
| :--- | :--- | :--- | :--- |
| `user_hash` | `String(64)` | Primary Key | Salted SHA-256 pseudonymized user identifier (zero raw PII). |
| `phone_masked` | `String(20)` | — | Redacted phone indicator (e.g., `+91****3210`). |
| `cohort_type` | `String(50)` | — | Account classification (`RURAL_FIRST_TIME`, `ESTABLISHED`, etc.). |
| `created_at` | `DateTime` | — | Account creation UTC timestamp. |

### Table 3.2: `transactions`
| Column | Data Type | Key | Description |
| :--- | :--- | :--- | :--- |
| `txn_id` | `String(64)` | Primary Key | UUID transaction identifier. |
| `user_hash` | `String(64)` | Foreign Key -> `users.user_hash` | Pseudonymized sender identifier. |
| `device_hash` | `String(64)` | Indexed | Salted SHA-256 device fingerprint hash. |
| `amount` | `Float` | Not Null | Micro-transaction amount (`INR`). |
| `recipient_vpa_masked` | `String(100)` | Not Null | Masked destination UPI VPA (`a***z@bank`). |
| `merchant_category` / `channel` | `String(50)` | — | Transaction category (`P2P_TRANSFER`) and channel (`UPI_APP`). |
| `status` | `String(30)` | Indexed | `APPROVED`, `PENDING_VERIFICATION`, `REJECTED`, `SECURITY_FLAGGED`. |
| `created_at` | `DateTime` | Indexed | Transaction UTC timestamp. |

### Table 3.3: `risk_assessments`
| Column | Data Type | Key | Description |
| :--- | :--- | :--- | :--- |
| `id` | `Integer` | Primary Key | Auto-increment assessment ID. |
| `txn_id` | `String(64)` | Unique FK -> `transactions.txn_id` | Evaluated transaction reference. |
| `ml_score` | `Float` | Not Null | Normalized Isolation Forest anomaly score `[0.0, 1.0]`. |
| `composite_score` | `Float` | Not Null | Final fused risk score `S(x)` in `[0.0, 1.0]`. |
| `risk_tier` | `String(20)` | Indexed | `LOW`, `MEDIUM`, or `HIGH`. |
| `rules_json` / `features_json` | `Text` | — | JSON arrays of triggered rules and extracted 9-feature vector. |
| `explanation` | `Text` | — | Human-readable decision explanation. |
| `latency_ms` | `Float` | — | Measured end-to-end evaluation duration (ms). |

### Table 3.4: `otp_sessions`
| Column | Data Type | Key | Description |
| :--- | :--- | :--- | :--- |
| `session_id` | `String(64)` | Primary Key | Unique OTP session identifier (`otp_sess_*`). |
| `txn_id` | `String(64)` | Unique FK -> `transactions.txn_id` | Linked transaction awaiting verification. |
| `user_hash` | `String(64)` | Indexed | Pseudonymized user reference for 24h failed-OTP queries. |
| `otp_hash` | `String(64)` | Not Null | Salted SHA-256 hash of CSPRNG 6-digit OTP (never stored in plaintext). |
| `attempts` / `resend_count` | `Integer` | Default `0` | Tracks max 3 verification tries and max 2 resends. |
| `status` | `String(20)` | Indexed | `ACTIVE`, `VERIFIED`, `LOCKED`, `EXPIRED`. |
| `expires_at` | `DateTime` | — | UTC expiry (`+180 seconds`). |

### Table 3.5: `audit_logs`
| Column | Data Type | Key | Description |
| :--- | :--- | :--- | :--- |
| `id` | `Integer` | Primary Key | Monotonic audit block sequence number. |
| `entity_type` / `entity_id` | `String(50/64)` | Indexed | Target entity (`TRANSACTION`, `SECURITY_POLICY`) and ID. |
| `action` / `actor` | `String(50)` | — | Event (`EVALUATED`, `ANALYST_REVIEW`, `BLACKLIST_ADDED`) and actor. |
| `details_json` | `Text` | — | Canonical JSON event metadata. |
| `prev_hash` | `String(64)` | Not Null | SHA-256 digest of immediately preceding block. |
| `record_hash` | `String(64)` | Unique Indexed | SHA-256 digest chaining current payload with `prev_hash`. |
| `timestamp` | `DateTime` | Indexed | UTC audit creation timestamp. |

### Table 3.6: `blacklist_entries` & `system_policies`
| Table | Columns | Description |
| :--- | :--- | :--- |
| **`blacklist_entries`** | `vpa` (PK), `vpa_hash`, `reason`, `added_by`, `created_at` | Persists malicious/mule VPAs across restarts; loaded into `RiskEngineService`. |
| **`system_policies`** | `id` (PK `=1`), `threshold_low` (`0.45`), `threshold_high` (`0.80`), `updated_at` | Persists dynamic tier cutoff boundaries updated from Security Console. |

---

# CHAPTER 4: IMPLEMENTATION AND USER INTERFACE

## 4.1 Technology Stack Used

| Layer | Technology | Version | Role in Fraud Shield |
| :--- | :--- | :--- | :--- |
| **Backend API** | Python + FastAPI + Uvicorn | Python `3.12`, FastAPI `>=0.110` | Single-worker ASGI REST gateway (`--workers 1`) & Swagger `/docs`. |
| **ORM & Database** | SQLAlchemy + SQLite WAL | SQLAlchemy `>=2.0.28` | Relational persistence, WAL concurrency, atomic SHA-256 audit chain. |
| **Machine Learning** | scikit-learn, NumPy, pandas, joblib | scikit-learn `>=1.4.1` | Pre-trained `IsolationForest` pipeline (`n_estimators=100`, `max_samples=256`). |
| **Frontend UI** | React + Vite | React `18.2`, Vite `5.1+` | Consolidated multi-tab SOC console & live dev/Nginx proxy. |
| **Visualizations** | Chart.js + Three.js | Chart.js `4.4.2`, Three.js `0.187` | Risk doughnut, SLA latency bar charts, XAI bars, interactive 3D Threat Vault. |
| **Identity & AI** | Firebase Auth/Firestore + Gemini API | Firebase `13.4.0` | Google SSO, analyst watchlists, chat history, and AI SOC Copilot. |
| **Testing & DevOps** | pytest + httpx + Docker + Nginx | pytest `9.2` | Automated regression/concurrency suite (`91` tests) & multi-stage containers. |

## 4.2 AI/ML & Risk Scoring Architecture

### 4.2.1 9-Feature Sliding-Window Behavioral Vector (`Gaurav`)

| Feature Name | Window / Scope | Purpose in Detecting Micro-Fraud |
| :--- | :--- | :--- |
| `amount` | Current Txn | Monetary denomination of the UPI transfer (`INR`). |
| `txn_count_5m` | 5 Minutes | Counts rapid consecutive transfers (detects automated velocity bursts). |
| `txn_count_1h` | 1 Hour | Captures medium-term burst frequency. |
| `txn_count_24h` | 24 Hours | Establishes daily user transaction cadence. |
| `amount_sum_5m` | 5 Minutes | Tracks cumulative draining over short intervals despite low per-txn amounts. |
| `amount_sum_1h` | 1 Hour | Measures cumulative hourly exposure. |
| `delta_t_seconds` | Prior Txn | Inter-arrival gap; values `< 15s` strongly indicate scripted bot execution. |
| `recipient_entropy_1h` | 1 Hour | Shannon diversity `H(X)` of destination VPAs; detects multi-mule smurfing dispersion. |
| `amount_deviation_ratio` | Current / 24h Avg | Detects sudden spikes relative to a user's historical baseline (`>= 4x`). |

### 4.2.2 Isolation Forest & Logistic Sigmoid Score Fusion (`Keshav Pathak`)

1. **Unsupervised Scoring:** The feature vector is passed to `IsolationForest` (`fraud-shield/backend/artifacts/isolation_forest_pipeline.joblib`), which isolates rare behavioral anomalies via shorter average tree path lengths `E(h(x))`, normalized to `S_ml in [0.0, 1.0]`.
2. **8-Rule Deterministic Security Matrix (`risk_engine.py`):**

| Rule ID | Condition Triggered | Penalty Weight |
| :--- | :--- | :---: |
| `RULE_BLACKLISTED_RECIPIENT` | Destination VPA matches persisted `BlacklistEntry` | Hard Block (`>= 0.90`) |
| `RULE_MICRO_TXN_LIMIT_EXCEEDED` | Amount `>= 1000.0 INR` outside micro-txn domain | `0.85` |
| `RULE_VELOCITY_BURST` | `txn_count_5m >= 5` | `0.65` |
| `RULE_RAPID_FIRE` | `delta_t_seconds < 15.0` | `0.55` |
| `RULE_NEW_OR_SHARED_DEVICE` | Unseen `device_hash` or shared across flagged accounts | `0.45` |
| `RULE_RECIPIENT_CHURN` | `recipient_entropy_1h >= 1.8` | `0.45` |
| `RULE_REPEATED_AUTH_FAILURES` | `failed_otp_attempts >= 2` in preceding 24h | `0.50` |
| `RULE_AMOUNT_SPIKE` | `amount_deviation_ratio >= 4.0` | `0.40` |

3. **Calibrated Sigmoid Fusion & Tier Mapping:**  
   `S(x) = sigmoid(w_ml * S_ml + sum(w_i * R_i) - bias)`  
   - **LOW (`S(x) < 0.45`):** Auto-approved (`APPROVED`).
   - **MEDIUM (`0.45 <= S(x) < 0.80`):** Challenged (`PENDING_VERIFICATION`) via 6-digit SMS OTP.
   - **HIGH (`S(x) >= 0.80`):** Frozen (`SECURITY_FLAGGED`) for SOC analyst review.

## 4.3 Frontend Implementation (`Gauri Agnihotri`)

The React frontend is streamlined into clean modular bundles inside `fraud-shield/frontend/src/`:
- **`App.jsx` (`ErrorBoundary`, `Navbar`, `KpiRibbon`, `RiskDistributionChart`, `App`):** 7-tab command layout with live 4-second polling, KPI cards, risk tier doughnut chart, Demo Seed trigger, Audit Chain modal, SLA Profiler modal, and analyst session controls.
- **`components/FraudOpsTabs.jsx`:** Houses Tab 1–4 controls (`SimulationControl`, `TransactionEvaluator` with `device_id` & presets, `LiveTransactionFeed` with filters, `ExplainabilityStudio` with What-If sliders, and `SecurityPolicyCenter` for thresholds, blacklist & HMAC signature testing).
- **`components/PortalAndAI.jsx`:** Houses `LoginPortal3D` (Google SSO + credential/guest entry), Tab 5 `FraudShield3DScene` (Three.js interactive 3D gateway ring visualizer), Tab 6 `GeminiCopilotPanel` (multi-turn SOC investigation chat & Google Search/fallback threat intel), and Tab 7 `AnalystWorkspacePanel` (Firebase Firestore watchlist + persistent SQLite archive).
- **`components/Modals.jsx`:** Houses `OtpModal` (interactive sandbox OTP autofill, verify, resend, attempt counter), `TransactionDetailModal` (manual analyst `APPROVE`/`REJECT` + recipient blacklist), `AuditLedgerModal` (live SHA-256 chain verification), and `PerformanceBenchmarkModal` (Chart.js component latency bars).
- **`context/AuthContext.jsx` & `services/api.js`:** Unified Firebase Auth/Firestore setup and API wrapper automatically attaching `X-Admin-Key` and optional Firebase Bearer tokens.

## 4.4 Detailed File-Level Contribution Map (4 Members)

| Member Name (Roll No.) | Verified Codebase & Deliverable Ownership |
| :--- | :--- |
| **Keshav Pathak** (`12515500221`) | `backend/app/main.py`, `app/config.py`, `app/api/ai_copilot.py`, `app/api/explainability.py`, `app/services/anomaly_detector.py`, `app/services/risk_engine.py`, `app/services/explainability_service.py`, `ml/training/train_isolation_forest.py`, `ml/evaluation/evaluate_model.py` |
| **Gaurav** (`12515500159`) | `app/api/transactions.py`, `app/api/dashboard.py`, `app/services/feature_engineering.py`, `app/services/transaction_service.py`, `app/models/*`, `app/repositories/transaction_repo.py`, `app/repositories/user_repo.py`, `app/schemas/*`, `app/database/*`, `ml/data_processing/*`, `Dockerfile`, `docker-compose.yml` |
| **Adrash Parashar** (`12515500036`) | `app/api/authentication.py`, `app/api/security.py`, `app/services/otp_service.py`, `app/services/sms_gateway.py`, `app/repositories/otp_repo.py`, `app/repositories/audit_repo.py`, `app/security/hashing.py`, `app/security/hmac_auth.py`, `app/security/rate_limiter.py`, `app/security/sanitization.py`, `app/security/security_headers.py` |
| **Gauri Agnihotri** (`12515500161`) | `frontend/src/App.jsx`, `frontend/src/index.css`, `frontend/src/components/FraudOpsTabs.jsx`, `frontend/src/components/Modals.jsx`, `frontend/src/components/PortalAndAI.jsx`, `frontend/src/context/AuthContext.jsx`, `frontend/src/services/api.js`, `app/api/simulation.py`, `app/api/benchmark.py`, `app/services/simulation_service.py`, `app/services/benchmark_service.py`, `backend/tests/*` (91 tests), `fraud-shield/docs/*` |

---

# CHAPTER 5: SOFTWARE TESTING

## 5.1 Automated Backend Testing (`pytest`)

All 16 automated test suites inside `fraud-shield/backend/tests/` (`91` test cases total) verify every subsystem end-to-end:
- `test_ai_and_archive.py` (`4` tests) – AI Copilot fallback, Threat Intel search, SQLite Archive & manual review queries
- `test_api_transactions.py` (`6` tests), `test_dashboard.py` (`1` test), `test_health.py` (`3` tests) – REST evaluation & telemetry contracts
- `test_features.py` (`7` tests), `test_model.py` (`5` tests), `test_dataset_exploration.py` (`4` tests) – Sliding window, Isolation Forest, datasets
- `test_risk_engine.py` (`8` tests), `test_explainability.py` (`4` tests) – Rules, sigmoid calibration, What-If sensitivity
- `test_otp_service.py` (`8` tests), `test_persistence.py` (`7` tests) – CSPRNG OTP lifecycle, DB persistence, audit chain
- `test_security_hardening.py` (`7` tests), `test_refinements_and_hardening.py` (`11` tests) – Rate limiting, HMAC signatures, concurrency hash-chain lock, restart hydration, `device_hash`, `>= INR 1000` guard
- `test_performance_benchmarks.py` (`4` tests), `test_simulation.py` (`7` tests), `test_containerization.py` (`5` tests) – SLA bounds, scenario triggers, Docker/Nginx specs

**Latest Verified Execution Result:** **`91 passed, 0 failed`** in **`38.67s`**.

## 5.2 Model Evaluation & SLA Performance Benchmarking

### Table 5.1: Isolation Forest Empirical Evaluation Metrics (`held_out_test_set.csv`, `6,000` samples, `0.6%` fraud)

| Metric | Target (Synopsis) | Measured Value | Status |
| :--- | :--- | :--- | :---: |
| **Precision-Recall AUC (PR-AUC)** | `>= 0.75` | **`0.8119`** | **PASSED** |
| **ROC-AUC** | Diagnostic | **`0.9826`** | **PASSED** |
| **Recall @ 1% FPR** | `>= 75.0%` | **`80.56%`** | **PASSED** |
| **Max F1 Score** | High Harmonic Mean | **`0.8358`** (Precision `90.32%`, Recall `77.78%`) | **PASSED** |
| **ML Model Inference p95** | `<= 20.0 ms` | **`11.644 ms`** (Mean `8.867 ms`, p50 `8.542 ms`) | **PASSED** |

### Table 5.2: Live Subcomponent End-to-End SLA Profile (`performance_benchmark_report.json`)

- **Overall End-to-End Mean Latency:** **`17.981 ms`**
- **Overall End-to-End p95 Latency:** **`19.685 ms`** (**SLA Target `<= 50.0 ms` — `sla_met: true`**)
- **Feature Extraction Measured Mean / p95:** **`0.113 ms` / `0.210 ms`** (Budget `<= 10.0 ms`)

## 5.3 Black Box & Security Hardening Test Cases

| TC ID | Scenario Tested | Input Condition | Observed Behavior | Result |
| :---: | :--- | :--- | :--- | :---: |
| **TC-01** | Routine Micro-Payment | `INR 150`, normal velocity, known device | `LOW` risk (`S < 0.45`), HTTP `200`, status `APPROVED`, no OTP | **Pass** |
| **TC-02** | Sub-15s Velocity Burst & New Device | Rapid sequence on new `device_id` | `MEDIUM` risk, triggers `RULE_RAPID_FIRE` + `RULE_NEW_OR_SHARED_DEVICE`, `PENDING_VERIFICATION` | **Pass** |
| **TC-03** | Step-Up OTP Verification | Valid 6-digit OTP submitted `< 180s` | Status transitions to `APPROVED`; audit log appended | **Pass** |
| **TC-04** | Brute-Force OTP Lockout | 3 consecutive wrong OTP guesses | Session marked `LOCKED`, transaction `REJECTED`, counted in 24h OTP failure rule | **Pass** |
| **TC-05** | Blacklisted Mule VPA | Transfer to `blacklisted_mule99@upi` | Hard block `HIGH` risk (`SECURITY_FLAGGED`) via `RULE_BLACKLISTED_RECIPIENT` | **Pass** |
| **TC-06** | Unauthenticated Admin Mutation | `POST /system/security/blacklist` without `X-Admin-Key`/HMAC | Rejected with HTTP `401 Unauthorized` | **Pass** |
| **TC-07** | Token Bucket Burst Limit | Excessive burst `> 40` requests | Throttled cleanly with HTTP `429` + `Retry-After` header | **Pass** |

## 5.4 Concurrency & Hash-Chain Integrity Verification

- Multi-threaded concurrent transaction evaluations (`benchmark_service` and background `SimulationControl`) serialize writes using `AuditRepository.chain_lock` (`threading.RLock`) over SQLite WAL mode, guaranteeing zero `prev_hash` forks.
- `verify_chain_integrity()` streams audit records in batches (`yield_per(500)`) with bounded memory, returning `valid: True` across all verified blocks on `/api/v1/transactions/audit/verify`.

---

# CHAPTER 6: CONCLUSION

**Fraud Shield** successfully fulfills every technical, security, and academic objective required to safeguard vulnerable first-time digital wallet users in micro-transaction ecosystems (`< INR 1,000`). By uniting a sub-millisecond 9-feature sliding-window pipeline, unsupervised `IsolationForest` anomaly detection (`PR-AUC 0.8119`, `Recall @ 1% FPR 80.56%`), calibrated sigmoid rule fusion, and adaptive 6-digit Step-Up SMS OTP authentication within a strict **`< 50 ms` p95 SLA**, the platform stops rapid velocity bursts, smurfing, device-sharing anomalies, and blacklisted mule siphoning without frustrating legitimate low-ticket commerce.

With DPDP Act 2023 salted SHA-256 pseudonymization, HMAC-SHA256 gateway authentication, atomic append-only SHA-256 audit logging, Docker/Nginx multi-stage deployment, and a streamlined 7-tab React + Three.js + AI Copilot SOC Console built through equal 4-member collaboration (`Quantumm Coders, Team ID: 40`), Fraud Shield stands as a production-structured, tested (`91/91` pytest checks passing), and viva-ready capstone solution.

**Future Scope:** Multi-hop Graph Neural Networks (GNN) for cross-bank mule syndicate clustering, federated regional model training across Payment Service Providers, and regional-language voice IVR OTP prompts for non-literate rural users.

---

# CHAPTER 7: SUMMARY

**Fraud Shield** was designed and implemented by **Keshav Pathak**, **Gaurav**, **Adrash Parashar**, and **Gauri Agnihotri** (`Team Quantumm Coders`, `Group 40`, GLA University, Mathura) under a cleanly divided 4-person engineering plan spanning ML modeling, FastAPI backend data systems, security/OTP authentication, and frontend UI/QA/documentation.

The FastAPI backend processes streaming transactions across a 9-feature sliding window hydrated from SQLite WAL, scores anomalies via `IsolationForest` blended with 8 deterministic rules, verifies Medium-risk events through CSPRNG 6-digit Step-Up SMS OTPs, and chains every state mutation into an immutable SHA-256 audit log. The React + Vite dashboard consolidates live telemetry, Payment Sandbox, Explainability & What-If Studio, Security Policy & Blacklist controls, interactive Three.js 3D Threat Vault, Gemini AI SOC Copilot, and Firebase Watchlist & Archive into clean modular files. Full verification across production Vite bundling (`1,514` modules), live SLA profiling (`19.69 ms` p95), and `91/91` passing backend tests confirms readiness for final evaluation and defense.

---

## REFERENCES

[1] Reserve Bank of India, *"Annual Report 2023-24: Assessment and Prospects of Payment and Settlement Systems,"* RBI Official Publications, Mumbai, India, May 2024. Available: https://www.rbi.org.in  
[2] National Payments Corporation of India (NPCI), *"UPI Product Statistics and Monthly Metrics,"* NPCI Official Portal, Mumbai, India, 2024. Available: https://www.npci.org.in  
[3] Ministry of Law and Justice, *"The Digital Personal Data Protection Act, 2023 (No. 22 of 2023),"* The Gazette of India, New Delhi, India, Aug. 2023. Available: https://www.meity.gov.in  
[4] Reserve Bank of India, *"Master Direction on Digital Payment Security Controls,"* RBI/2020-21/74, Mumbai, India, Feb. 2021. Available: https://www.rbi.org.in  
[5] F. T. Liu, K. M. Ting, and Z.-H. Zhou, *"Isolation Forest,"* in Proc. 2008 Eighth IEEE International Conference on Data Mining (ICDM), Pisa, Italy, 2008, pp. 413–422. DOI: `10.1109/ICDM.2008.17`  
[6] E. A. Lopez-Rojas, A. Elmir, and S. Axelsson, *"PaySim: A financial mobile money simulator for fraud detection,"* in Proc. 28th European Modeling and Simulation Symposium (EMSS), 2016, pp. 249–255.  
[7] A. Dal Pozzolo, O. Caelen, R. A. Johnson, and G. Bontempi, *"Calibrating Probability with Undersampling for Unbalanced Classification,"* IEEE SSCI, 2015, pp. 159–166.  
[8] P. A. Grassi, M. E. Garcia, and J. L. Fenton, *"Digital Identity Guidelines: Authentication and Lifecycle Management,"* NIST Special Publication 800-63B, Dec. 2020.  
[9] P. K. Sahoo and B. K. Mohapatra, *"Detecting smurfing and low-value velocity fraud in real-time mobile payment ecosystems,"* Journal of Financial Crime, vol. 30, no. 4, pp. 912–927, 2023.  
[10] FastAPI, SQLAlchemy, scikit-learn, React, Vite, Chart.js, Three.js, and Docker Official Documentation (2024–2026).

---

## APPENDIX A: LIST OF ABBREVIATIONS

| Abbreviation | Full Form |
| :--- | :--- |
| **AIML** | Artificial Intelligence and Machine Learning |
| **API** | Application Programming Interface |
| **ASGI** | Asynchronous Server Gateway Interface |
| **CSPRNG** | Cryptographically Secure Pseudo-Random Number Generator |
| **DPDP Act** | Digital Personal Data Protection Act, 2023 |
| **EDA** | Exploratory Data Analysis |
| **ERD** | Entity-Relationship Diagram |
| **FPR** | False Positive Rate |
| **HMAC** | Hash-Based Message Authentication Code |
| **MFA / OTP** | Multi-Factor Authentication / One-Time Password |
| **NPCI** | National Payments Corporation of India |
| **ORM** | Object-Relational Mapping |
| **PR-AUC / ROC-AUC** | Precision-Recall / Receiver Operating Characteristic Area Under Curve |
| **RBI** | Reserve Bank of India |
| **SLA** | Service Level Agreement |
| **SOC** | Security Operations Center |
| **UPI / VPA** | Unified Payments Interface / Virtual Payment Address |
| **WAL** | Write-Ahead Logging |
| **XAI** | Explainable Artificial Intelligence |

---

## APPENDIX B: SAMPLE API ENDPOINTS

All API routes are mounted under `/api/v1`. Privileged state-mutating routes enforce `X-Admin-Key` or `X-Signature` (`HMAC-SHA256`) + `X-Timestamp`.

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Public | Service health, risk thresholds, ML status, and SQLite WAL status. |
| `POST` | `/api/v1/transactions/evaluate` | Public / HMAC | Extracts 9 features, runs Isolation Forest + 8 rules, persists txn & audit hash. |
| `GET` | `/api/v1/transactions` | Public | Lists evaluated transactions with optional status/tier filters. |
| `POST` | `/api/v1/transactions/{txn_id}/review` | Privileged | Analyst manual override (`APPROVE`/`REJECT` + optional recipient blacklist). |
| `GET` | `/api/v1/transactions/audit/verify` | Public | Verifies full SHA-256 audit hash-chain integrity in streamed batches. |
| `POST` | `/api/v1/auth/verify-otp` | Public | Validates 6-digit Step-Up OTP (`180s` TTL, max 3 attempts). |
| `POST` | `/api/v1/auth/resend-otp` | Public | Issues fresh OTP token (max 2 resends per session). |
| `GET` | `/api/v1/dashboard/metrics` | Public | Live approval/challenge/block counts, `p95_latency_ms`, and risk breakdown. |
| `GET` | `/api/v1/archive/transactions` | Public | Retrieves persisted historical transactions for Watchlist & Archive view. |
| `POST` | `/api/v1/explainability/what-if` | Public | Simulates hypothetical risk score & rule triggers across custom parameters. |
| `POST` | `/api/v1/simulation/trigger-scenario` | Public | Triggers synthetic `MULE_SMURFING`, `BLACKLIST_HIT`, or `AMOUNT_SPIKE` bursts. |
| `POST` | `/api/v1/system/benchmark/run` | Public | Runs multi-threaded `< 50ms` SLA & component latency benchmark. |
| `POST` | `/api/v1/system/security/blacklist` | Privileged | Registers malicious recipient VPA into persisted SQLite blacklist. |
| `PATCH` | `/api/v1/system/security/thresholds` | Privileged | Tunes & persists Low/High composite risk tier thresholds. |
| `POST` | `/api/v1/ai/chat` | Public | Multi-turn SOC Copilot chat grounded in live SQLite telemetry / Gemini API. |
