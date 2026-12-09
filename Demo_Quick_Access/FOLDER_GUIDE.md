# Demo Quick Access — Project Folder Guide

This folder gives you **1-click shortcuts** to the major code folders so you don't have to click through deep Maven/React directories during your demo.

*(Note: `backend/src/app/` keeps the Java package structure compact while staying 100% compatible with Maven and Spring Boot.)*

---

## Root Folders Explained

| Folder | What It Contains |
|---|---|
| `frontend/` | React + Vite user interface (Faculty Dashboard, Student Portal, Login, Criteria modal, PDF report generator) |
| `backend/` | Spring Boot (Java 21) REST API, MySQL database entities, login/password reset, targeted messages, ML client |
| `ml/` | Python FastAPI service (`api.py`), trained `.joblib` models, preprocessing & training pipeline (`student_risk/`) |
| `datasets/` | Student CSV/Excel datasets (`class_a_student_academic_risk_66_updated.csv`, 20k dataset) & model comparison charts |
| `docs/` | Research paper, poster PPTX, source code PDF, Point 4 demo summary PDF, and Docker guide |
| `docker/` | MySQL seed dump (`docker/mysql/init.sql`) |

---

## Which File to Open When Explaining Each Feature in Demo

- **Login & Forgot Password:** `frontend/src/components/Login.jsx` & `backend/src/app/service/AuthService.java`
- **Faculty Dashboard & Criteria Breakdown:** `frontend/src/components/FacultyStatistics.jsx` & `frontend/src/components/ThresholdSettingsModal.jsx`
- **Student List & Reset Password:** `frontend/src/components/StudentList.jsx` & `frontend/src/components/ResetPasswordModal.jsx`
- **Faculty Targeted Messages:** `frontend/src/components/FacultyMessagesPanel.jsx` & `backend/src/app/controller/FacultyMessageController.java`
- **Student Dashboard & Inbox:** `frontend/src/components/StudentPortal.jsx`
- **PDF Report Generator:** `frontend/src/utils/reportGenerator.js`
- **ML Prediction API & Models:** `ml/api.py`, `ml/student_risk/prepare.py`, `ml/student_risk/train.py`, `ml/student_risk/serve.py`
