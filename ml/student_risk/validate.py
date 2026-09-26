from __future__ import annotations

from typing import Any

import pandas as pd

from student_risk.config import (
    ASSIGNMENT_PERCENT_COLUMN,
    ASSIGNMENT_RAW_COLUMN,
    EXPECTED_RISK_LABELS,
    FEATURE_COLUMNS,
    FEATURE_RANGES,
    TARGET_COLUMN,
)
from student_risk.prepare import add_assignment_completion_percent


def _range_violations(series: pd.Series, low: float, high: float) -> int:
    numeric = pd.to_numeric(series, errors="coerce")
    return int(((numeric < low) | (numeric > high)).sum())


def validate_dataset(df: pd.DataFrame) -> dict[str, Any]:
    """Inspect schema, missing values, duplicates, labels, and numeric ranges."""
    prepared = add_assignment_completion_percent(df)

    expected_raw_columns = [
        col
        for col in FEATURE_COLUMNS
        if col != ASSIGNMENT_PERCENT_COLUMN
    ] + [ASSIGNMENT_RAW_COLUMN, TARGET_COLUMN]

    missing_columns = [col for col in expected_raw_columns if col not in df.columns]
    extra_columns = [col for col in df.columns if col not in expected_raw_columns]

    missing_counts = prepared.isna().sum().astype(int).to_dict()
    duplicate_rows = int(df.duplicated().sum())

    risk_counts = (
        prepared[TARGET_COLUMN].value_counts(dropna=False).to_dict()
        if TARGET_COLUMN in prepared.columns
        else {}
    )
    unexpected_labels = sorted(
        set(prepared[TARGET_COLUMN].dropna().astype(str).unique())
        - set(EXPECTED_RISK_LABELS)
    )

    range_report: dict[str, Any] = {}
    total_out_of_range = 0
    for column, (low, high) in FEATURE_RANGES.items():
        if column not in prepared.columns:
            range_report[column] = {"status": "missing"}
            continue
        n_invalid = _range_violations(prepared[column], low, high)
        numeric = pd.to_numeric(prepared[column], errors="coerce")
        total_out_of_range += n_invalid
        range_report[column] = {
            "expected": [low, high],
            "observed_min": None if numeric.dropna().empty else float(numeric.min()),
            "observed_max": None if numeric.dropna().empty else float(numeric.max()),
            "out_of_range_count": n_invalid,
        }

    assignment_unparsed = int(prepared[ASSIGNMENT_PERCENT_COLUMN].isna().sum())
    assignment_samples = (
        prepared[ASSIGNMENT_RAW_COLUMN]
        .astype(str)
        .value_counts()
        .head(10)
        .to_dict()
    )

    issues: list[str] = []
    if missing_columns:
        issues.append(f"Missing expected columns: {missing_columns}")
    if duplicate_rows:
        issues.append(f"Found {duplicate_rows} duplicate rows")
    if any(count > 0 for col, count in missing_counts.items() if col in FEATURE_COLUMNS + [TARGET_COLUMN, ASSIGNMENT_RAW_COLUMN]):
        issues.append("Missing values present in raw or prepared columns")
    if unexpected_labels:
        issues.append(f"Unexpected Academic_Risk labels: {unexpected_labels}")
    if total_out_of_range:
        issues.append(f"{total_out_of_range} values fall outside expected ranges")
    if assignment_unparsed:
        issues.append(
            f"{assignment_unparsed} assignment values could not be converted to percent"
        )

    return {
        "n_rows": int(len(df)),
        "n_columns": int(df.shape[1]),
        "columns": list(df.columns),
        "dtypes": {col: str(dtype) for col, dtype in df.dtypes.items()},
        "missing_columns": missing_columns,
        "extra_columns": extra_columns,
        "missing_value_counts": missing_counts,
        "duplicate_rows": duplicate_rows,
        "risk_label_counts": {str(k): int(v) for k, v in risk_counts.items()},
        "unexpected_risk_labels": unexpected_labels,
        "range_checks": range_report,
        "assignment_conversion": {
            "raw_column": ASSIGNMENT_RAW_COLUMN,
            "percent_column": ASSIGNMENT_PERCENT_COLUMN,
            "unparsed_count": assignment_unparsed,
            "top_raw_values": assignment_samples,
        },
        "issues": issues,
        "passed": len(issues) == 0,
    }
