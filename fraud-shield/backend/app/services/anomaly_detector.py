"""Real-Time ML Anomaly Detection Service for FastAPI Gateway.

Loads the trained Isolation Forest pipeline and computes normalized
anomaly scores S_ml in [0.0, 1.0] within a sub-15ms inference budget.
"""
from typing import Dict, List, Optional
import os
import time
import joblib
import numpy as np


class AnomalyDetectorService:
    """Manages the serialized Isolation Forest model and inference lifecycle."""

    def __init__(self, model_path: Optional[str] = None):
        if model_path is None:
            # Check configured path via settings or environment
            env_path = os.getenv("MODEL_ARTIFACT_PATH")
            try:
                from app.config import settings
                if settings.MODEL_ARTIFACT_PATH:
                    env_path = settings.MODEL_ARTIFACT_PATH
            except Exception:
                pass

            base_dir = os.path.dirname(os.path.abspath(__file__))
            candidates = []
            if env_path:
                candidates.append(os.path.abspath(env_path))

            candidates.extend([
                os.path.abspath(os.path.join(base_dir, "../../artifacts/isolation_forest_pipeline.joblib")),
                os.path.abspath("artifacts/isolation_forest_pipeline.joblib"),
                os.path.abspath(os.path.join(base_dir, "../../../ml/artifacts/isolation_forest_pipeline.joblib")),
                os.path.abspath("fraud-shield/ml/artifacts/isolation_forest_pipeline.joblib"),
                os.path.abspath("ml/artifacts/isolation_forest_pipeline.joblib"),
                os.path.abspath("../ml/artifacts/isolation_forest_pipeline.joblib"),
                os.path.abspath("../../ml/artifacts/isolation_forest_pipeline.joblib"),
            ])
            self.model_path = next((c for c in candidates if os.path.exists(c)), candidates[0])
        else:
            self.model_path = model_path

        self.model = None
        self.scaler = None
        self.feature_names = []
        self.is_loaded = False
        self._scaler_center: Optional[np.ndarray] = None
        self._scaler_scale: Optional[np.ndarray] = None
        self._compiled_trees = None
        self._c_norm: float = 1.0
        self._offset: float = 0.0
        self._load_model()

    def _load_model(self):
        """Load serialized model bundle if present."""
        if os.path.exists(self.model_path):
            try:
                bundle = joblib.load(self.model_path)
                self.scaler = bundle.get("scaler")
                self.model = bundle.get("model")
                self.feature_names = bundle.get("feature_names", [])
                if self.model is not None and hasattr(self.model, "n_jobs"):
                    # Avoid multi-process/thread dispatch overhead on single-sample edge inference
                    self.model.n_jobs = 1
                if self.scaler is not None and hasattr(self.scaler, "center_") and hasattr(self.scaler, "scale_"):
                    self._scaler_center = np.asarray(self.scaler.center_, dtype=np.float64)
                    self._scaler_scale = np.asarray(self.scaler.scale_, dtype=np.float64)
                self._compile_iforest()
                self.is_loaded = True
            except Exception as e:
                print(f"[WARN] Failed to load Isolation Forest from {self.model_path}: {e}")
                self.is_loaded = False

    def _compile_iforest(self):
        """Precompile IsolationForest decision trees for sub-millisecond single-sample scoring."""
        if self.model is None or not hasattr(self.model, "estimators_") or not hasattr(self.model, "estimators_features_"):
            self._compiled_trees = None
            return
        try:
            from sklearn.ensemble._iforest import _average_path_length

            self._c_norm = float(_average_path_length([self.model._max_samples])[0])
            self._offset = float(self.model.offset_)
            compiled = []
            for est, feat_map in zip(self.model.estimators_, self.model.estimators_features_):
                tr = est.tree_
                cl = tr.children_left.tolist()
                cr = tr.children_right.tolist()
                th = tr.threshold.tolist()
                feat = [int(feat_map[k]) if k >= 0 else -1 for k in tr.feature]
                apl = _average_path_length(tr.weighted_n_node_samples)
                depths = [0.0] * tr.node_count
                stack = [(0, 0)]
                while stack:
                    node, depth = stack.pop()
                    if cl[node] == cr[node]:
                        depths[node] = float(depth + apl[node])
                    else:
                        stack.append((cl[node], depth + 1))
                        stack.append((cr[node], depth + 1))
                compiled.append((cl, cr, feat, th, depths))
            self._compiled_trees = compiled
        except Exception:
            self._compiled_trees = None

    def _scale_array(self, matrix: np.ndarray) -> np.ndarray:
        """Apply RobustScaler parameters via direct NumPy arithmetic when available."""
        if self._scaler_center is not None and self._scaler_scale is not None:
            return (matrix.astype(np.float64, copy=False) - self._scaler_center) / self._scaler_scale
        if self.scaler is not None:
            import pandas as pd
            if self.feature_names and len(self.feature_names) == matrix.shape[1]:
                feat_df = pd.DataFrame(matrix, columns=self.feature_names)
                return self.scaler.transform(feat_df)
            return self.scaler.transform(matrix)
        return matrix

    def predict_anomaly_score(self, feature_vector: np.ndarray) -> float:
        """Predict normalized anomaly score S_ml in [0.0, 1.0] for a 1D or 2D feature array.
        
        Score Interpretation:
          - S_ml ~ 0.0: Deep within legitimate cluster (routine micro-commerce).
          - S_ml ~ 0.5: Near decision boundary.
          - S_ml > 0.7: Strong anomaly / rapid velocity outlier.
        """
        if feature_vector.ndim == 1:
            features = feature_vector.reshape(1, -1)
        else:
            features = feature_vector

        # 1. Primary Model Inference
        if self.is_loaded and self.model is not None:
            scaled_feats = self._scale_array(features)
            if self._compiled_trees is not None and scaled_feats.shape[0] == 1:
                row = scaled_feats[0].astype(np.float32).tolist()
                total_depth = 0.0
                for cl, cr, feat, th, depths in self._compiled_trees:
                    node = 0
                    while cl[node] != cr[node]:
                        node = cl[node] if row[feat[node]] <= th[node] else cr[node]
                    total_depth += depths[node]
                raw_decision = -(2.0 ** (-(total_depth / len(self._compiled_trees)) / self._c_norm)) - self._offset
                score = float(min(1.0, max(0.0, 0.5 - raw_decision)))
                return round(score, 4)

            raw_decision = self.model.decision_function(scaled_feats)[0]
            # Normalized score: clip(0.5 - raw_decision, 0.0, 1.0)
            score = float(np.clip(0.5 - raw_decision, 0.0, 1.0))
            return round(score, 4)

        # 2. Heuristic Statistical Fallback (if model artifact not yet generated)
        # Vector order: [amount, count_5m, count_1h, count_24h, sum_5m, sum_1h, delta_t, entropy_1h, amt_ratio]
        count_5m = float(features[0, 1])
        delta_t = float(features[0, 6])
        entropy = float(features[0, 7])
        amount = float(features[0, 0])

        score = 0.15  # Base routine baseline
        if count_5m >= 5:
            score += 0.45
        elif count_5m >= 3:
            score += 0.25

        if delta_t < 30.0:
            score += 0.20
        elif delta_t < 60.0:
            score += 0.10

        if entropy > 1.5:
            score += 0.15

        if amount > 500.0:
            score += 0.10

        return round(float(np.clip(score, 0.0, 1.0)), 4)

    def predict_anomaly_scores_batch(self, feature_matrix: np.ndarray) -> np.ndarray:
        """Batch predict normalized anomaly scores S_ml in [0.0, 1.0] for an (N, D) array."""
        if feature_matrix.ndim == 1:
            matrix = feature_matrix.reshape(1, -1)
        else:
            matrix = feature_matrix

        if self.is_loaded and self.model is not None:
            if self._compiled_trees is not None and matrix.shape[0] <= 32:
                return np.array([self.predict_anomaly_score(row) for row in matrix], dtype=np.float64)

            scaled_feats = self._scale_array(matrix)
            raw_decisions = self.model.decision_function(scaled_feats)
            scores = np.clip(0.5 - raw_decisions, 0.0, 1.0)
            return np.round(scores, 4)

        return np.array([self.predict_anomaly_score(row) for row in matrix], dtype=np.float64)


# Singleton instance for backend runtime
anomaly_detector_service = AnomalyDetectorService()
