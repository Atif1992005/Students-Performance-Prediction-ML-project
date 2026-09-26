from __future__ import annotations

import numpy as np
import pandas as pd

from student_risk.config import (
    ASSIGNMENT_PERCENT_COLUMN,
    ASSIGNMENT_RAW_COLUMN,
    FEATURE_COLUMNS,
    TARGET_COLUMN,
)


def assignment_to_percent(value: object) -> float:
    """Convert values like ``3/5`` to 60.0. Pass through numeric percents."""
    if value is None or (isinstance(value, float) and np.isnan(value)):
        return np.nan
    if isinstance(value, (int, np.integer, float, np.floating)) and not isinstance(
        value, bool
    ):
        numeric = float(value)
        if 0.0 <= numeric <= 1.0:
            return numeric * 100.0
        return numeric

    text = str(value).strip()
    if not text or text.lower() in {"nan", "none", "null"}:
        return np.nan

    if "/" in text:
        numerator_text, denominator_text = text.split("/", 1)
        numerator = float(numerator_text.strip())
        denominator = float(denominator_text.strip())
        if denominator == 0:
            return np.nan
        return (numerator / denominator) * 100.0

    return float(text)


def add_assignment_completion_percent(df: pd.DataFrame) -> pd.DataFrame:
    """Add ``Assignment_Completion_Percent`` from the raw fraction column."""
    if ASSIGNMENT_RAW_COLUMN not in df.columns:
        raise KeyError(
            f"Expected assignment column '{ASSIGNMENT_RAW_COLUMN}' in the dataset."
        )
    prepared = df.copy()
    prepared[ASSIGNMENT_PERCENT_COLUMN] = prepared[ASSIGNMENT_RAW_COLUMN].map(
        assignment_to_percent
    )
    return prepared


def prepare_features_and_target(df: pd.DataFrame) -> tuple[pd.DataFrame, pd.Series]:
    """Return model-ready X (features) and y (Academic_Risk labels)."""
    prepared = add_assignment_completion_percent(df)
    missing_features = [col for col in FEATURE_COLUMNS if col not in prepared.columns]
    if missing_features:
        raise KeyError(f"Missing feature columns: {missing_features}")
    if TARGET_COLUMN not in prepared.columns:
        raise KeyError(f"Missing target column: {TARGET_COLUMN}")

    X = prepared[FEATURE_COLUMNS].apply(pd.to_numeric, errors="coerce")
    y = prepared[TARGET_COLUMN].astype("string").str.strip()
    return X, y


def build_modeling_frame(df: pd.DataFrame) -> pd.DataFrame:
    """Single table with prepared features plus the target label."""
    X, y = prepare_features_and_target(df)
    frame = X.copy()
    frame[TARGET_COLUMN] = y
    return frame
