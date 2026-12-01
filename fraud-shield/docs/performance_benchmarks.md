# Fraud Shield — Performance Benchmarking & Sub-50ms SLA Concurrency Profile

**Report Generated:** 2026-12-01T14:28:17.527804+00:00  
**Execution Environment:** Commodity x86_64 CPU (Local SQLite WAL Mode)  
**SLA Compliance Status:** PASSED (Sub-50ms Compliant)  

---

## 1. Executive Summary
- **Measured End-to-End p95 Latency:** `15.415 ms` (Target: `<= 50.0 ms`).
- **Measured End-to-End Mean Latency:** `11.12 ms`.
- **SLA Budget Ceiling:** `50.0 ms`.
- **Target SLA Margin:** `34.59 ms` buffer beneath maximum threshold.

---

## 2. Pipeline Subcomponent Latency Breakdown

| Component | Budget Ceiling | Min (ms) | Mean (ms) | Median (ms) | p95 (ms) | p99 (ms) | SLA Status |
|---|---|---|---|---|---|---|---|
| **Feature Extraction** | `10.0 ms` | 0.12 | 0.17 | 0.17 | 0.21 | 0.24 | **PASSED** |
| **Isolation Forest ML** | `15.0 ms` | 0.33 | 0.42 | 0.41 | 0.52 | 0.55 | **PASSED** |
| **Rule Engine & Sigmoid Fusion** | `5.0 ms` | 0.07 | 0.10 | 0.09 | 0.12 | 0.12 | **PASSED** |
| **Persistence & Audit Chaining** | `10.0 ms` | 7.46 | 10.44 | 9.42 | 14.56 | 17.92 | **EXCEEDED** |
| **End-to-End Gateway Pipeline** | `50.0 ms` | 8.03 | 11.12 | 10.16 | 15.41 | 18.69 | **PASSED** |

---

## 3. Concurrency Stress Profiling

| Concurrency (Clients) | Total Requests | Throughput (RPS) | Median (ms) | p95 (ms) | p99 (ms) | SLA Compliance |
|---|---|---|---|---|---|---|
| **10 Workers** | 50 | **100.5 req/s** | 0.56 | 0.85 | 0.92 | **PASSED** |

---

## 4. Visual Artifacts
- **Benchmark Plot Artifact:** Saved to [`ml/artifacts/performance_benchmark_plot.png`](../ml/artifacts/performance_benchmark_plot.png).
- **JSON Report:** Serialized to [`ml/artifacts/performance_benchmark_report.json`](../ml/artifacts/performance_benchmark_report.json).
