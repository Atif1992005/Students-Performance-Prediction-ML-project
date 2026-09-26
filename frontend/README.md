# Student Academic Risk Prediction — React Frontend (Stage 6)

Modern React frontend built with Vite, JavaScript (JSX), and CSS for student academic risk monitoring and real-time ML inference.

## Prerequisites

- Spring Boot backend running on `http://localhost:8080`
- FastAPI ML service running on `http://127.0.0.1:8000`

## Development

```bash
cd frontend
npm install
npm run dev
```

App runs on: `http://localhost:5173`

Requests to `/api/*` are automatically proxied to Spring Boot at `http://localhost:8080`.

## Features

1. **Navigation & Real-time Status**:
   - Tabbed switching between Student Directory, Enrollment Form, and Instant Predictor.
   - Live backend connectivity health beacon.

2. **Student Directory**:
   - Tabular and card view of enrolled students.
   - Filter by student ID, CGPA, or evaluated risk level.
   - Quick "Predict Risk" action button on each row.
   - "Details" modal showing all 10 academic parameters grouped by category.
   - Student deletion with instant state sync.

3. **Student Enrollment (`Add Student`)**:
   - Clean, accessible inputs for all 10 features with bounds checking:
     - Academic Standing: CGPA, Last SGPA, Backlogs
     - Previous Semester: Internal Marks, Attendance, Assignment Score, Midterm Test Score
     - Current Semester: Attendance, Test Score, Assignment Completion %
   - **Quick Test Presets**: 1-click buttons to populate sample High Risk, Medium Risk, or Low Risk student profiles.
   - "Save to Directory" or "Save & Predict Academic Risk" actions.

4. **Prediction Visualization**:
   - Prominent Risk Badge: **Low Risk** (Green), **Medium Risk** (Amber), **High Risk** (Red).
   - Horizontal progress bars breaking down class probabilities (Low %, Medium %, High %).
   - Side-by-side comparison metrics with the Random Forest model.

5. **Instant Academic Risk Sandbox**:
   - Live sliders and numeric controls for interactive simulation of what-if scenarios without writing to MySQL.

## Production Build

```bash
npm run build
npm run preview
```
