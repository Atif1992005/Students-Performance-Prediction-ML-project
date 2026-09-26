from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
ML_ROOT = Path(__file__).resolve().parents[1]

RAW_DATA_PATH = PROJECT_ROOT / "student_academic_risk_dataset_20000.csv"

PROCESSED_DIR = ML_ROOT / "data" / "processed"
PREPARED_DATA_PATH = PROCESSED_DIR / "features_and_target.csv"
MODELS_DIR = ML_ROOT / "models"
PRIMARY_MODEL_NAME = "Logistic Regression"
COMPARISON_MODEL_NAME = "Random Forest"
PRIMARY_MODEL_PATH = MODELS_DIR / "primary_logistic_regression.joblib"
COMPARISON_MODEL_PATH = MODELS_DIR / "comparison_random_forest.joblib"
SERVING_METADATA_PATH = MODELS_DIR / "serving_metadata.json"
REPORTS_DIR = ML_ROOT / "reports"
FIGURES_DIR = REPORTS_DIR / "figures"

RANDOM_STATE = 42
TEST_SIZE = 0.20

ASSIGNMENT_RAW_COLUMN = "Current_Semester_Assignment_Completion"
ASSIGNMENT_PERCENT_COLUMN = "Assignment_Completion_Percent"
TARGET_COLUMN = "Academic_Risk"

FEATURE_COLUMNS = [
    "CGPA",
    "Last_Semester_SGPA",
    "Backlogs",
    "Previous_Semester_Internal_Marks",
    "Previous_Semester_Attendance",
    "Previous_Semester_Assignment_Score",
    "Previous_Semester_Test_Score",
    "Current_Semester_Attendance",
    "Current_Semester_Test_Score",
    ASSIGNMENT_PERCENT_COLUMN,
]

EXPECTED_RISK_LABELS = ("Low", "Medium", "High")

# Inclusive academic/operational ranges used for quality checks.
FEATURE_RANGES = {
    "CGPA": (0.0, 10.0),
    "Last_Semester_SGPA": (0.0, 10.0),
    "Backlogs": (0, 20),
    "Previous_Semester_Internal_Marks": (0.0, 40.0),
    "Previous_Semester_Attendance": (0.0, 100.0),
    "Previous_Semester_Assignment_Score": (0.0, 100.0),
    "Previous_Semester_Test_Score": (0.0, 100.0),
    "Current_Semester_Attendance": (0.0, 100.0),
    "Current_Semester_Test_Score": (0.0, 100.0),
    ASSIGNMENT_PERCENT_COLUMN: (0.0, 100.0),
}
