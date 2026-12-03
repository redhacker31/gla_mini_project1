# Fraud Shield — Performance Benchmarking & Sub-50ms SLA Concurrency Profile

**Report Generated:** 2026-12-03T06:50:38.737357+00:00  
**Execution Environment:** Commodity x86_64 CPU (Local SQLite WAL Mode)  
**SLA Compliance Status:** PASSED (Sub-50ms Compliant)  

---

## 1. Executive Summary
- **Measured End-to-End p95 Latency:** `19.685 ms` (Target: `<= 50.0 ms`).
- **Measured End-to-End Mean Latency:** `17.981 ms`.
- **SLA Budget Ceiling:** `50.0 ms`.
- **Target SLA Margin:** `30.32 ms` buffer beneath maximum threshold.

---

## 2. Pipeline Subcomponent Latency Breakdown

| Component | Budget Ceiling | Min (ms) | Mean (ms) | Median (ms) | p95 (ms) | p99 (ms) | SLA Status |
|---|---|---|---|---|---|---|---|
| **Feature Extraction** | `10.0 ms` | 0.07 | 0.11 | 0.10 | 0.21 | 0.21 | **PASSED** |
| **Isolation Forest ML** | `15.0 ms` | 8.38 | 11.24 | 11.45 | 13.35 | 13.54 | **PASSED** |
| **Rule Engine & Sigmoid Fusion** | `5.0 ms` | 0.06 | 0.08 | 0.08 | 0.09 | 0.10 | **PASSED** |
| **Persistence & Audit Chaining** | `10.0 ms` | 2.22 | 6.55 | 6.70 | 9.90 | 14.23 | **PASSED** |
| **End-to-End Gateway Pipeline** | `50.0 ms` | 15.41 | 17.98 | 17.85 | 19.68 | 24.11 | **PASSED** |

---

## 3. Concurrency Stress Profiling

| Concurrency (Clients) | Total Requests | Throughput (RPS) | Median (ms) | p95 (ms) | p99 (ms) | SLA Compliance |
|---|---|---|---|---|---|---|
| **10 Workers** | 50 | **52.1 req/s** | 11.77 | 28.43 | 41.29 | **PASSED** |

---

## 4. Visual Artifacts
- **Benchmark Plot Artifact:** Saved to [`ml/artifacts/performance_benchmark_plot.png`](file:///D:/projects/3rd%20sem%20mini%20project/fraud-shield/ml/artifacts/performance_benchmark_plot.png).
- **JSON Report:** Serialized to [`ml/artifacts/performance_benchmark_report.json`](file:///D:/projects/3rd%20sem%20mini%20project/fraud-shield/ml/artifacts/performance_benchmark_report.json).
