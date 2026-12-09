import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import StudentList from './components/StudentList';
import AddStudentForm from './components/AddStudentForm';
import StudentDetails from './components/StudentDetails';
import StudentPortal from './components/StudentPortal';
import FacultyMessagesPanel from './components/FacultyMessagesPanel';
import Login from './components/Login';
import {
  getStudents,
  getCurrentUser,
  logout,
  getAllStudentPredictions,
  predictAllStudents,
  getCachedPredictions,
} from './api/studentApi';

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  const [activeTab, setActiveTab] = useState('list');
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [evaluatingAll, setEvaluatingAll] = useState(false);
  const [error, setError] = useState(null);
  const [backendOnline, setBackendOnline] = useState(true);

  // Selected student for details view modal
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedPrediction, setSelectedPrediction] = useState(null);

  // Student being edited (null when adding a new student)
  const [studentToEdit, setStudentToEdit] = useState(null);

  // Cache predictions for students by ID { [id]: PredictionResponse }
  const [predictions, setPredictions] = useState(() => getCachedPredictions());

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    try {
      window.history.pushState({ page: 'portal' }, '', window.location.pathname);
    } catch (e) {
      console.warn('History pushState error:', e);
    }
  };

  const handleLogout = useCallback((triggerHistoryBack = true) => {
    logout();
    setCurrentUser(null);
    setStudents([]);
    setSelectedStudent(null);
    setStudentToEdit(null);
    setActiveTab('list');

    if (triggerHistoryBack) {
      if (window.history.state?.page === 'portal') {
        window.history.back();
      } else {
        window.history.replaceState({ page: 'login' }, '', window.location.pathname);
      }
    } else {
      window.history.replaceState({ page: 'login' }, '', window.location.pathname);
    }
  }, []);

  // Synchronize initial browser history entry
  useEffect(() => {
    if (!currentUser) {
      if (window.history.state?.page !== 'login') {
        window.history.replaceState({ page: 'login' }, '', window.location.pathname);
      }
    } else {
      // If page opened or refreshed with an active session, ensure 'login' precedes 'portal'
      // so pressing browser Back takes the user to Login rather than quitting the tab
      if (window.history.state?.page !== 'portal') {
        window.history.replaceState({ page: 'login' }, '', window.location.pathname);
        window.history.pushState({ page: 'portal' }, '', window.location.pathname);
      }
    }
  }, []);

  // Listen for browser Back/Forward (popstate) actions
  useEffect(() => {
    const handlePopState = (event) => {
      if (currentUser) {
        // Browser back was pressed from portal: log out and navigate to login view
        handleLogout(false);
      } else if (event.state?.page === 'portal') {
        // Prevent navigating forward to portal without active login
        window.history.replaceState({ page: 'login' }, '', window.location.pathname);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [currentUser, handleLogout]);

  const loadStudents = useCallback(async () => {
    if (!currentUser || currentUser.role !== 'FACULTY') {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await getStudents();
      setStudents(data || []);
      setBackendOnline(true);

      // Auto-load student predictions for overall statistics in background
      try {
        const batch = await getAllStudentPredictions();
        if (batch) {
          setPredictions((prev) => ({ ...prev, ...batch }));
        }
      } catch (e) {
        console.warn('Batch predictions not loaded immediately:', e);
      }
    } catch (err) {
      console.error('Error loading students:', err);
      setError(err.message || 'Could not connect to Spring Boot backend on port 8080.');
      setBackendOnline(false);
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser?.role === 'FACULTY') {
      loadStudents();
    }
  }, [currentUser, loadStudents]);

  const handleEvaluateAll = async () => {
    setEvaluatingAll(true);
    try {
      const batch = await predictAllStudents();
      if (batch) {
        setPredictions((prev) => ({ ...prev, ...batch }));
      }
    } catch (err) {
      console.error('Cohort batch evaluation failed:', err);
    } finally {
      setEvaluatingAll(false);
    }
  };

  const handleOpenAdd = () => {
    setStudentToEdit(null);
    setActiveTab('add');
  };

  const handleEditStudent = (student) => {
    setStudentToEdit(student);
    setActiveTab('add');
  };

  const handleStudentSaved = (savedStudent, initialPrediction) => {
    setStudents((prev) => {
      const exists = prev.some((s) => s.id === savedStudent.id);
      if (exists) {
        return prev.map((s) => (s.id === savedStudent.id ? savedStudent : s));
      }
      return [savedStudent, ...prev];
    });
    if (initialPrediction) {
      setPredictions((prev) => ({
        ...prev,
        [savedStudent.id]: initialPrediction,
      }));
    }
    setStudentToEdit(null);
    setActiveTab('list');
  };

  const handleSelectStudent = (student, prediction) => {
    setSelectedStudent(student);
    setSelectedPrediction(prediction || predictions[student.id] || null);
  };

  const handlePredictionDone = (studentId, prediction) => {
    setPredictions((prev) => ({
      ...prev,
      [studentId]: prediction,
    }));
    setSelectedPrediction(prediction);
  };

  // 1. If not logged in, show institutional login portal
  if (!currentUser) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  // 2. If logged in as STUDENT, render the dedicated Student Portal
  if (currentUser.role === 'STUDENT') {
    return (
      <div className="btech-app-wrapper">
        <Navbar
          currentUser={currentUser}
          onLogout={handleLogout}
        />
        <main className="btech-main-container">
          <StudentPortal
            currentUser={currentUser}
            onLogout={handleLogout}
          />
        </main>
        <footer className="btech-footer">
          <div className="container footer-layout">
            <div className="footer-left">
              <strong>Student Academic Risk Prediction System</strong> &mdash; STUDENT DASHBOARD ;Supervised ML Model for Early Academic Risk Detection
            </div>
            <div className="footer-right">
              Roll No: {currentUser.username} &bull; Model: Supervised Logistic Regression
            </div>
          </div>
        </footer>
      </div>
    );
  }

  // 3. If logged in as FACULTY, render the full Departmental Management Portal
  return (
    <div className="btech-app-wrapper">
      <Navbar
        activeTab={activeTab}
        setActiveTab={(tab) => {
          if (tab === 'add') {
            setStudentToEdit(null);
          }
          setActiveTab(tab);
        }}
        studentCount={students.length}
        backendOnline={backendOnline}
        currentUser={currentUser}
        onLogout={handleLogout}
      />

      <main className="btech-main-container">
        <div className="container">
          {activeTab === 'list' && (
            <StudentList
              students={students}
              loading={loading}
              error={error}
              onRefresh={loadStudents}
              onSelectStudent={handleSelectStudent}
              onOpenAdd={handleOpenAdd}
              onEditStudent={handleEditStudent}
              predictions={predictions}
              onPredictionDone={handlePredictionDone}
              onEvaluateAll={handleEvaluateAll}
              evaluatingAll={evaluatingAll}
              onOpenMessages={() => setActiveTab('messages')}
            />
          )}

          {activeTab === 'add' && (
            <AddStudentForm
              studentToEdit={studentToEdit}
              onStudentCreated={handleStudentSaved}
              onStudentUpdated={handleStudentSaved}
              onCancel={() => {
                setStudentToEdit(null);
                setActiveTab('list');
              }}
            />
          )}

          {activeTab === 'messages' && (
            <FacultyMessagesPanel
              students={students}
              predictions={predictions}
              currentUser={currentUser}
              onBackToList={() => setActiveTab('list')}
            />
          )}
        </div>
      </main>

      {selectedStudent && (
        <StudentDetails
          student={selectedStudent}
          initialPrediction={selectedPrediction}
          onClose={() => {
            setSelectedStudent(null);
            setSelectedPrediction(null);
          }}
          onEditStudent={handleEditStudent}
          onPredictionDone={handlePredictionDone}
        />
      )}

      <footer className="btech-footer">
        <div className="container footer-layout">
          <div className="footer-left">
            <strong>Student Academic Risk Prediction System</strong> &mdash; FACULTY DASH BOARD ;Supervised ML Model for Early Academic Risk Detection
          </div>
          <div className="footer-right">
            Faculty ID: {currentUser.username} &bull; Stack: React + Spring Boot + MySQL + Python FastAPI
          </div>
        </div>
      </footer>
    </div>
  );
}
