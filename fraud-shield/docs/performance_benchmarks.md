# Fraud Shield — Performance Benchmarking & Sub-50ms SLA Concurrency Profile

**Report Generated:** 2026-12-03T06:07:24.975091+00:00  
**Execution Environment:** Commodity x86_64 CPU (Local SQLite WAL Mode)  
**SLA Compliance Status:** PASSED (Sub-50ms Compliant)  

---

## 1. Executive Summary
- **Measured End-to-End p95 Latency:** `42.461 ms` (Target: `<= 50.0 ms`).
- **Measured End-to-End Mean Latency:** `18.252 ms`.
- **SLA Budget Ceiling:** `50.0 ms`.
- **Target SLA Margin:** `7.54 ms` buffer beneath maximum threshold.

---

## 2. Pipeline Subcomponent Latency Breakdown

| Component | Budget Ceiling | Min (ms) | Mean (ms) | Median (ms) | p95 (ms) | p99 (ms) | SLA Status |
|---|---|---|---|---|---|---|---|
| **Feature Extraction** | `10.0 ms` | 0.05 | 0.08 | 0.08 | 0.12 | 0.13 | **PASSED** |
| **Isolation Forest ML** | `15.0 ms` | 7.38 | 9.09 | 8.78 | 10.76 | 12.52 | **PASSED** |
| **Rule Engine & Sigmoid Fusion** | `5.0 ms` | 0.03 | 0.06 | 0.05 | 0.08 | 0.10 | **PASSED** |
| **Persistence & Audit Chaining** | `10.0 ms` | 2.46 | 9.02 | 5.69 | 33.59 | 52.54 | **EXCEEDED** |
| **End-to-End Gateway Pipeline** | `50.0 ms` | 11.33 | 18.25 | 15.12 | 42.46 | 60.86 | **PASSED** |

---

## 3. Concurrency Stress Profiling

| Concurrency (Clients) | Total Requests | Throughput (RPS) | Median (ms) | p95 (ms) | p99 (ms) | SLA Compliance |
|---|---|---|---|---|---|---|
| **10 Workers** | 50 | **55.3 req/s** | 10.46 | 14.22 | 34.98 | **PASSED** |
| **25 Workers** | 50 | **50.8 req/s** | 9.80 | 14.07 | 29.88 | **PASSED** |

---

## 4. Visual Artifacts
- **Benchmark Plot Artifact:** Saved to [`ml/artifacts/performance_benchmark_plot.png`](file:///D:/projects/3rd%20sem%20mini%20project/fraud-shield/ml/artifacts/performance_benchmark_plot.png).
- **JSON Report:** Serialized to [`ml/artifacts/performance_benchmark_report.json`](file:///D:/projects/3rd%20sem%20mini%20project/fraud-shield/ml/artifacts/performance_benchmark_report.json).
