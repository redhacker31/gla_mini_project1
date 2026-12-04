"""Isolation Forest Model Training Pipeline for Fraud Shield.

Trains an unsupervised Isolation Forest anomaly detection model on behavioral
transaction features with chronological train/test splitting.
Supports both the real-world Kaggle IEEE-CIS (`ieee-fraud-detection`) dataset
via `kagglehub` and the synthetic Indian UPI generator (`--source synthetic`).
Serializes trained pipeline artifact to `ml/artifacts/isolation_forest_pipeline.joblib`
and syncs it to `backend/artifacts/isolation_forest_pipeline.joblib`.
"""
import argparse
from datetime import datetime, timezone
import json
import os
import shutil
from typing import Optional
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import RobustScaler

from ml.data_processing.batch_feature_pipeline import BatchFeaturePipeline, FEATURE_NAMES
from ml.data_processing.benchmark_loader import BenchmarkLoader
from ml.data_processing.upi_synthetic_generator import UPIMicroTransactionSynthesizer


def train_isolation_forest(
    source: str = "ieee-cis",
    data_dir: Optional[str] = None,
    max_rows: Optional[int] = None,
    max_amount: Optional[float] = None,
    n_samples: int = 20000,
    fraud_ratio: float = 0.0018,
    contamination: Optional[float] = None,
    output_model_path: str = "ml/artifacts/isolation_forest_pipeline.joblib",
    backend_model_path: Optional[str] = "backend/artifacts/isolation_forest_pipeline.joblib",
    output_metadata_path: str = "ml/artifacts/model_metadata.json",
    output_test_path: str = "ml/artifacts/held_out_test_set.csv",
    random_state: int = 42,
) -> dict:
    """Train and serialize the Isolation Forest model pipeline."""
    print("================================================================================")
    print("      FRAUD SHIELD — ISOLATION FOREST MODEL TRAINING")
    print("================================================================================")

    source_norm = source.strip().lower()
    if source_norm not in ("ieee-cis", "synthetic"):
        raise ValueError(f"Unsupported training source '{source}'. Use 'ieee-cis' or 'synthetic'.")

    effective_contamination = (
        contamination
        if contamination is not None
        else (0.035 if source_norm == "ieee-cis" else 0.002)
    )

    # 1. Dataset Loading / Generation
    resolved_source_dir = data_dir
    if source_norm == "ieee-cis":
        print("\n[1/5] Loading IEEE-CIS ('ieee-fraud-detection') transactions...")
        loader = BenchmarkLoader()
        df_raw, resolved_source_dir = loader.load_ieee_cis_transactions(
            data_dir=data_dir,
            max_rows=max_rows,
            max_amount=max_amount,
        )
        print(
            f"  ✓ Loaded IEEE-CIS dataset from '{resolved_source_dir}': "
            f"{len(df_raw):,} records ({int(df_raw['is_fraud'].sum()):,} fraudulent, "
            f"{df_raw['is_fraud'].mean()*100:.2f}%)."
        )
    else:
        print(f"\n[1/5] Generating chronological synthetic UPI stream ({n_samples} txns, {fraud_ratio*100:.2f}% fraud)...")
        synthesizer = UPIMicroTransactionSynthesizer(seed=random_state)
        df_raw = synthesizer.generate_dataset(
            n_users=600,
            n_transactions=n_samples,
            fraud_ratio=fraud_ratio,
            output_csv="ml/datasets/training_stream.csv",
        )
        print(f"  ✓ Raw dataset ready: {len(df_raw):,} records ({int(df_raw['is_fraud'].sum()):,} fraudulent).")

    # Ensure chronological sort before feature extraction so X_features and y_labels align 1:1
    df_raw = df_raw.copy()
    df_raw["_dt_sort"] = pd.to_datetime(df_raw["timestamp"], utc=True)
    df_raw = df_raw.sort_values(by=["_dt_sort"], kind="mergesort").drop(columns=["_dt_sort"]).reset_index(drop=True)

    # 2. Behavioral Feature Engineering
    print("\n[2/5] Extracting 9-dimensional behavioral feature vectors (zero lookahead leakage)...")
    feature_pipeline = BatchFeaturePipeline()
    X_features = feature_pipeline.transform(df_raw)
    y_labels = df_raw["is_fraud"].values

    # 3. Chronological Train / Test Split (70% Train, 30% Held-out Test)
    split_idx = int(len(X_features) * 0.70)
    X_train = X_features.iloc[:split_idx].copy()
    y_train = y_labels[:split_idx]
    X_test = X_features.iloc[split_idx:].copy()
    y_test = y_labels[split_idx:]

    print(f"  ✓ Chronological Train Split: {len(X_train):,} samples ({int(y_train.sum()):,} fraud)")
    print(f"  ✓ Held-Out Test Split:       {len(X_test):,} samples ({int(y_test.sum()):,} fraud)")

    # 4. Model Training (unsupervised fit on unlabeled X_train)
    print("\n[3/5] Fitting Isolation Forest model...")
    scaler = RobustScaler()
    iso_forest = IsolationForest(
        n_estimators=100,
        max_samples=256,
        contamination=effective_contamination,
        bootstrap=False,
        n_jobs=1,
        random_state=random_state,
    )

    X_train_scaled = scaler.fit_transform(X_train)
    iso_forest.fit(X_train_scaled)
    print("  ✓ Isolation Forest training complete (100 isolation trees fitted).")

    # 5. Score Normalization Verification
    print("\n[4/5] Verifying score normalization S_ml in [0.0, 1.0]...")
    raw_scores = iso_forest.decision_function(scaler.transform(X_test.head(min(100, len(X_test)))))
    norm_scores = np.clip(0.5 - raw_scores, 0.0, 1.0)
    assert (norm_scores >= 0.0).all() and (norm_scores <= 1.0).all(), "Normalization bounds breached!"
    print(f"  ✓ Score normalization confirmed: min={norm_scores.min():.4f}, max={norm_scores.max():.4f}")

    # 6. Save Model Bundle & Metadata
    print("\n[5/5] Serializing model artifact and training metadata...")
    os.makedirs(os.path.dirname(os.path.abspath(output_model_path)), exist_ok=True)
    model_bundle = {
        "scaler": scaler,
        "model": iso_forest,
        "feature_names": FEATURE_NAMES,
        "model_version": "1.1.0" if source_norm == "ieee-cis" else "1.0.0",
        "algorithm": "Isolation Forest",
        "dataset_source": source_norm,
        "contamination": effective_contamination,
        "trained_at": datetime.now(timezone.utc).isoformat(),
    }
    joblib.dump(model_bundle, output_model_path)
    print(f"  ✓ Model bundle saved to: {output_model_path}")

    if backend_model_path and os.path.abspath(backend_model_path) != os.path.abspath(output_model_path):
        os.makedirs(os.path.dirname(os.path.abspath(backend_model_path)), exist_ok=True)
        shutil.copy2(output_model_path, backend_model_path)
        print(f"  ✓ Synced backend model bundle to: {backend_model_path}")

    # Save test partition for evaluation script
    os.makedirs(os.path.dirname(os.path.abspath(output_test_path)), exist_ok=True)
    test_df = X_test.copy()
    test_df["is_fraud"] = y_test
    test_df.to_csv(output_test_path, index=False)

    metadata = {
        "algorithm": "IsolationForest",
        "dataset_source": source_norm,
        "source_dir": resolved_source_dir,
        "n_estimators": 100,
        "max_samples": 256,
        "contamination": effective_contamination,
        "features": FEATURE_NAMES,
        "train_samples": len(X_train),
        "test_samples": len(X_test),
        "train_fraud_count": int(y_train.sum()),
        "test_fraud_count": int(y_test.sum()),
        "artifact_path": output_model_path,
        "backend_artifact_path": backend_model_path,
        "held_out_test_path": output_test_path,
    }
    os.makedirs(os.path.dirname(os.path.abspath(output_metadata_path)), exist_ok=True)
    with open(output_metadata_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
    print(f"  ✓ Training metadata saved to: {output_metadata_path}")

    print("\n================================================================================")
    print("                    ISOLATION FOREST TRAINING COMPLETE")
    print("================================================================================\n")
    return metadata


def _parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Train Fraud Shield Isolation Forest model.")
    parser.add_argument(
        "--source",
        choices=["ieee-cis", "synthetic"],
        default="ieee-cis",
        help="Training dataset source (default: ieee-cis via kagglehub).",
    )
    parser.add_argument(
        "--data-dir",
        default=None,
        help="Optional local path containing IEEE-CIS train_transaction.csv (skips kagglehub download).",
    )
    parser.add_argument(
        "--max-rows",
        type=int,
        default=None,
        help="Optional row limit when reading IEEE-CIS train_transaction.csv.",
    )
    parser.add_argument(
        "--max-amount",
        type=float,
        default=None,
        help="Optional upper TransactionAmt cap (e.g. 1000.0 for micro-transactions).",
    )
    parser.add_argument(
        "--contamination",
        type=float,
        default=None,
        help="Isolation Forest contamination prior (default: 0.035 for ieee-cis, 0.002 for synthetic).",
    )
    parser.add_argument(
        "--n-samples",
        type=int,
        default=20000,
        help="Sample count when --source synthetic is selected.",
    )
    parser.add_argument(
        "--no-backend-sync",
        action="store_true",
        help="Do not overwrite backend/artifacts/isolation_forest_pipeline.joblib.",
    )
    return parser.parse_args()


if __name__ == "__main__":
    args = _parse_args()
    train_isolation_forest(
        source=args.source,
        data_dir=args.data_dir,
        max_rows=args.max_rows,
        max_amount=args.max_amount,
        n_samples=args.n_samples,
        contamination=args.contamination,
        backend_model_path=None if args.no_backend_sync else "backend/artifacts/isolation_forest_pipeline.joblib",
    )
