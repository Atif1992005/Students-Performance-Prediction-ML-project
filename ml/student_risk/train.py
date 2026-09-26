from __future__ import annotations

from typing import Any

import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

from student_risk.config import (
    FEATURE_COLUMNS,
    RANDOM_STATE,
    TARGET_COLUMN,
    TEST_SIZE,
)
from student_risk.eda import RISK_ORDER


def stratified_split(
    frame: pd.DataFrame,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.Series, pd.Series]:
    """Create an 80/20 stratified train-test split on Academic_Risk."""
    X = frame[FEATURE_COLUMNS]
    y = frame[TARGET_COLUMN].astype(str).str.strip()
    return train_test_split(
        X,
        y,
        test_size=TEST_SIZE,
        random_state=RANDOM_STATE,
        stratify=y,
    )


def _scaled_classifier(estimator) -> Pipeline:
    scaler = ColumnTransformer(
        [("scale", StandardScaler(), FEATURE_COLUMNS)],
        remainder="drop",
    )
    return Pipeline([("preprocess", scaler), ("model", estimator)])


def _unscaled_classifier(estimator) -> Pipeline:
    return Pipeline([("model", estimator)])


def build_model_zoo() -> dict[str, Pipeline]:
    """Logistic Regression uses scaling; tree models do not."""
    return {
        "Logistic Regression": _scaled_classifier(
            LogisticRegression(
                max_iter=2000,
                solver="lbfgs",
                class_weight="balanced",
                random_state=RANDOM_STATE,
            )
        ),
        "Decision Tree": _unscaled_classifier(
            DecisionTreeClassifier(
                random_state=RANDOM_STATE,
                class_weight="balanced",
            )
        ),
        "Random Forest": _unscaled_classifier(
            RandomForestClassifier(
                n_estimators=200,
                random_state=RANDOM_STATE,
                class_weight="balanced",
                n_jobs=-1,
            )
        ),
    }


def train_models(
    X_train: pd.DataFrame,
    y_train: pd.Series,
) -> dict[str, Pipeline]:
    fitted: dict[str, Pipeline] = {}
    for name, pipeline in build_model_zoo().items():
        fitted[name] = pipeline.fit(X_train, y_train)
    return fitted


def split_summary(y_train: pd.Series, y_test: pd.Series) -> dict[str, Any]:
    def counts(series: pd.Series) -> dict[str, int]:
        value_counts = series.value_counts()
        return {label: int(value_counts.get(label, 0)) for label in RISK_ORDER}

    return {
        "test_size": TEST_SIZE,
        "random_state": RANDOM_STATE,
        "stratified": True,
        "train_rows": int(len(y_train)),
        "test_rows": int(len(y_test)),
        "train_class_counts": counts(y_train),
        "test_class_counts": counts(y_test),
        "class_order": list(RISK_ORDER),
    }
