from __future__ import annotations

import pandas as pd
from pydantic import BaseModel, ConfigDict, Field

from student_risk.config import FEATURE_COLUMNS, FEATURE_RANGES


def _field(column: str, as_int: bool = False):
    low, high = FEATURE_RANGES[column]
    if as_int:
        return Field(..., ge=int(low), le=int(high), description=column)
    return Field(..., ge=float(low), le=float(high), description=column)


class StudentFeatures(BaseModel):
    """The 10 academic features used by the Stage 2 models."""

    model_config = ConfigDict(
        extra="forbid",
        json_schema_extra={
            "example": {
                "CGPA": 7.35,
                "Last_Semester_SGPA": 6.27,
                "Backlogs": 2,
                "Previous_Semester_Internal_Marks": 19.6,
                "Previous_Semester_Attendance": 66.3,
                "Previous_Semester_Assignment_Score": 54.7,
                "Previous_Semester_Test_Score": 62.1,
                "Current_Semester_Attendance": 61.9,
                "Current_Semester_Test_Score": 41.0,
                "Assignment_Completion_Percent": 20.0,
            }
        },
    )

    CGPA: float = _field("CGPA")
    Last_Semester_SGPA: float = _field("Last_Semester_SGPA")
    Backlogs: int = _field("Backlogs", as_int=True)
    Previous_Semester_Internal_Marks: float = _field("Previous_Semester_Internal_Marks")
    Previous_Semester_Attendance: float = _field("Previous_Semester_Attendance")
    Previous_Semester_Assignment_Score: float = _field("Previous_Semester_Assignment_Score")
    Previous_Semester_Test_Score: float = _field("Previous_Semester_Test_Score")
    Current_Semester_Attendance: float = _field("Current_Semester_Attendance")
    Current_Semester_Test_Score: float = _field("Current_Semester_Test_Score")
    Assignment_Completion_Percent: float = _field("Assignment_Completion_Percent")

    def to_frame(self) -> pd.DataFrame:
        payload = self.model_dump()
        return pd.DataFrame([payload], columns=FEATURE_COLUMNS)


class ModelPrediction(BaseModel):
    model: str
    Academic_Risk: str
    probabilities: dict[str, float]


class PredictResponse(BaseModel):
    Academic_Risk: str
    probabilities: dict[str, float]
    model: str
    comparison: ModelPrediction


class HealthResponse(BaseModel):
    status: str
    primary_model: str
    comparison_model: str
    features: list[str]
    loaded: bool
