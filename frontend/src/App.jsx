import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import StudentList from './components/StudentList';
import AddStudentForm from './components/AddStudentForm';
import StudentDetails from './components/StudentDetails';
import ThresholdSettingsModal from './components/ThresholdSettingsModal';
import { getStudents } from './api/studentApi';

export default function App() {
  const [activeTab, setActiveTab] = useState('list');
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [backendOnline, setBackendOnline] = useState(true);
  const [showThresholdModal, setShowThresholdModal] = useState(false);

  // Selected student for details view modal
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [selectedPrediction, setSelectedPrediction] = useState(null);

  // Cache predictions for students by ID { [id]: PredictionResponse }
  const [predictions, setPredictions] = useState({});

  useEffect(() => {
    const handleOpenSettings = () => {
      setShowThresholdModal(true);
    };
    window.addEventListener('open-threshold-settings', handleOpenSettings);
    return () => {
      window.removeEventListener('open-threshold-settings', handleOpenSettings);
    };
  }, []);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getStudents();
      setStudents(data || []);
      setBackendOnline(true);
    } catch (err) {
      console.error('Error loading students:', err);
      setError(err.message || 'Could not connect to Spring Boot backend on port 8080.');
      setBackendOnline(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const handleStudentCreated = (newStudent, initialPrediction) => {
    setStudents((prev) => [newStudent, ...prev]);
    if (initialPrediction) {
      setPredictions((prev) => ({
        ...prev,
        [newStudent.id]: initialPrediction,
      }));
    }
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

  return (
    <div className="btech-app-wrapper">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        studentCount={students.length}
        backendOnline={backendOnline}
        onOpenThresholdSettings={() => setShowThresholdModal(true)}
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
              onOpenAdd={() => setActiveTab('add')}
              predictions={predictions}
              onPredictionDone={handlePredictionDone}
            />
          )}

          {activeTab === 'add' && (
            <AddStudentForm
              onStudentCreated={handleStudentCreated}
              onCancel={() => setActiveTab('list')}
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
          onPredictionDone={handlePredictionDone}
        />
      )}

      {showThresholdModal && (
        <ThresholdSettingsModal
          onClose={() => setShowThresholdModal(false)}
        />
      )}

      <footer className="btech-footer">
        <div className="container footer-layout">
          <div className="footer-left">
            <strong>Student Academic Risk Prediction System</strong>
          </div>
          <div className="footer-right">
            Stack: React + Java Spring Boot + MySQL + Python FastAPI + Scikit-Learn
          </div>
        </div>
      </footer>
    </div>
  );
}
