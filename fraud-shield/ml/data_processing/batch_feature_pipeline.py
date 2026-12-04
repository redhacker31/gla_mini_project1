"""Batch Feature Pipeline for Offline ML Training and Dataset Preprocessing.

Transforms raw historical transaction records into ML-ready behavioral feature vectors.
Strictly ensures zero future data leakage by evaluating rolling windows
only over preceding transactions (t < t_current).
"""
from collections import deque
from datetime import datetime, timezone
from typing import Deque, Dict, List, Optional, Tuple
import math
import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin

FEATURE_NAMES = [
    "amount",
    "txn_count_5m",
    "txn_count_1h",
    "txn_count_24h",
    "amount_sum_5m",
    "amount_sum_1h",
    "delta_t_seconds",
    "recipient_entropy_1h",
    "amount_deviation_ratio",
]


def calculate_shannon_entropy(recipients: List[str]) -> float:
    """Calculate Shannon Entropy H(X) = -sum(p * log2(p)) for recipient distribution."""
    if not recipients:
        return 0.0
    n = len(recipients)
    counts: Dict[str, int] = {}
    for r in recipients:
        counts[r] = counts.get(r, 0) + 1
    entropy = 0.0
    for count in counts.values():
        p = count / n
        if p > 0:
            entropy -= p * math.log2(p)
    return round(float(entropy), 4)


class BatchFeaturePipeline(BaseEstimator, TransformerMixin):
    """Generates rolling behavioral velocity features from a chronological transaction stream."""

    def __init__(self):
        self.feature_names = FEATURE_NAMES

    def fit(self, X: pd.DataFrame, y=None):
        return self

    def transform(self, df: pd.DataFrame) -> pd.DataFrame:
        """Transform raw transaction dataframe into behavioral feature matrix.
        
        Expects columns: ['user_id', 'amount', 'timestamp', 'recipient_vpa']
        """
        # Ensure proper datetime parsing and chronological ordering
        data = df.copy()
        data["_dt"] = pd.to_datetime(data["timestamp"], utc=True)
        data = data.sort_values(by=["_dt"], kind="mergesort").reset_index(drop=True)
        data["_ts"] = data["_dt"].dt.as_unit("ns").astype("int64") / 1e9

        features: List[Dict[str, float]] = []

        # Per-user 24h sliding deque + cumulative average state (zero lookahead leakage)
        user_windows: Dict[str, Deque[Tuple[float, float, str]]] = {}
        user_last_ts: Dict[str, float] = {}
        user_cum_amt: Dict[str, float] = {}
        user_cum_cnt: Dict[str, int] = {}

        has_recipient = "recipient_vpa" in data.columns
        uid_vals = data["user_id"].astype(str).tolist()
        amt_vals = data["amount"].astype(float).tolist()
        ts_vals = data["_ts"].tolist()
        rec_vals = data["recipient_vpa"].astype(str).tolist() if has_recipient else ["unknown"] * len(data)

        for u, amt, t_curr, recipient in zip(uid_vals, amt_vals, ts_vals, rec_vals):
            window = user_windows.get(u)
            if window is None:
                window = deque()
                user_windows[u] = window
                delta_t = 86400.0
                cum_amt = 0.0
                cum_cnt = 0
            else:
                delta_t = max(t_curr - user_last_ts[u], 0.0)
                cum_amt = user_cum_amt[u]
                cum_cnt = user_cum_cnt[u]

            t_5m = t_curr - 300.0
            t_1h = t_curr - 3600.0
            t_24h = t_curr - 86400.0

            # Prune events older than 24h from the sliding window
            while window and window[0][0] < t_24h:
                window.popleft()

            count_24h = len(window)
            count_1h = 0
            count_5m = 0
            sum_1h = 0.0
            sum_5m = 0.0
            recipients_1h: List[str] = []

            for h_t, h_amt, h_rec in reversed(window):
                if h_t < t_1h:
                    break
                count_1h += 1
                sum_1h += h_amt
                recipients_1h.append(h_rec)
                if h_t >= t_5m:
                    count_5m += 1
                    sum_5m += h_amt

            entropy_1h = calculate_shannon_entropy(recipients_1h)

            if cum_cnt > 0:
                hist_mean = cum_amt / cum_cnt
                amt_ratio = amt / max(hist_mean, 10.0)
            else:
                amt_ratio = 1.0

            features.append({
                "amount": amt,
                "txn_count_5m": float(count_5m),
                "txn_count_1h": float(count_1h),
                "txn_count_24h": float(count_24h),
                "amount_sum_5m": float(sum_5m),
                "amount_sum_1h": float(sum_1h),
                "delta_t_seconds": float(delta_t),
                "recipient_entropy_1h": float(entropy_1h),
                "amount_deviation_ratio": round(float(amt_ratio), 4),
            })

            window.append((t_curr, amt, recipient))
            user_last_ts[u] = t_curr
            user_cum_amt[u] = cum_amt + amt
            user_cum_cnt[u] = cum_cnt + 1

        feature_df = pd.DataFrame(features, columns=FEATURE_NAMES)
        return feature_df

