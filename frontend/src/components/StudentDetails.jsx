import React, { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import PredictionCard from './PredictionCard';
import { predictStudent } from '../api/studentApi';

export default function StudentDetails({ student, onClose, onPredictionDone, initialPrediction }) {
  const [prediction, setPrediction] = useState(initialPrediction || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setPrediction(initialPrediction || null);
    setError(null);
  }, [student, initialPrediction]);

  if (!student) return null;

  const handlePredict = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await predictStudent(student.id);
      setPrediction(res);
      if (onPredictionDone) {
        onPredictionDone(student.id, res);
      }
    } catch (err) {
      setError(err.message || 'Failed to generate prediction');
    } finally {
      setLoading(false);
    }
  };

  const formattedDate = (iso) => {
    if (!iso) return 'N/A';
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  };

  return (
    <div className="standard-modal-overlay" onClick={onClose}>
      <div className="standard-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="standard-modal-header">
          <h3 className="modal-title">Student Academic Profile &mdash; Record #{student.id}</h3>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            &times;
          </button>
        </div>

        <div className="standard-modal-body">
          {/* Quick Prediction Action Box */}
          <div className="modal-eval-banner">
            <div>
              <strong>Academic Risk Evaluation</strong>
            </div>
            <button
              type="button"
              className="btn-std btn-primary"
              onClick={handlePredict}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="spin" size={14} />
                  <span>Evaluating Model...</span>
                </>
              ) : (
                <span>Run Academic Risk Prediction</span>
              )}
            </button>
          </div>

          {error && (
            <div className="standard-alert alert-error">
              <strong>Error: </strong> {error}
            </div>
          )}

          {/* Prediction Result Display */}
          {prediction && (
            <div style={{ marginBottom: '16px' }}>
              <PredictionCard
                prediction={prediction}
                studentId={student.id}
                studentData={student}
              />
            </div>
          )}

          {/* 3 Academic Metrics Category Boxes */}
          <div className="details-metrics-grid">
            {/* Box 1: Standing */}
            <div className="details-metric-box">
              <h4 className="metric-box-title">1. Academic Standing</h4>
              <table className="mini-data-table">
                <tbody>
                  <tr>
                    <td>Cumulative CGPA:</td>
                    <td><strong>{student.CGPA?.toFixed(2)}</strong> / 10.0</td>
                  </tr>
                  <tr>
                    <td>Last Semester SGPA:</td>
                    <td><strong>{student.Last_Semester_SGPA?.toFixed(2)}</strong> / 10.0</td>
                  </tr>
                  <tr>
                    <td>Active Backlogs:</td>
                    <td>
                      <strong className={student.Backlogs > 0 ? 'text-flagged-danger' : ''}>
                        {student.Backlogs}
                      </strong>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Box 2: Previous Semester */}
            <div className="details-metric-box">
              <h4 className="metric-box-title">2. Previous Semester</h4>
              <table className="mini-data-table">
                <tbody>
                  <tr>
                    <td>Internal Marks:</td>
                    <td><strong>{student.Previous_Semester_Internal_Marks}</strong> / 40</td>
                  </tr>
                  <tr>
                    <td>Attendance:</td>
                    <td><strong>{student.Previous_Semester_Attendance}%</strong></td>
                  </tr>
                  <tr>
                    <td>Assignment Score:</td>
                    <td><strong>{student.Previous_Semester_Assignment_Score}%</strong></td>
                  </tr>
                  <tr>
                    <td>Midterm Test Score:</td>
                    <td><strong>{student.Previous_Semester_Test_Score}%</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Box 3: Current Semester */}
            <div className="details-metric-box">
              <h4 className="metric-box-title">3. Current Semester Trajectory</h4>
              <table className="mini-data-table">
                <tbody>
                  <tr>
                    <td>Current Attendance:</td>
                    <td>
                      <strong className={student.Current_Semester_Attendance < 60 ? 'text-flagged-danger' : ''}>
                        {student.Current_Semester_Attendance}%
                      </strong>
                    </td>
                  </tr>
                  <tr>
                    <td>Current Test Score:</td>
                    <td><strong>{student.Current_Semester_Test_Score}%</strong></td>
                  </tr>
                  <tr>
                    <td>Assignment Completion:</td>
                    <td><strong>{student.Assignment_Completion_Percent}%</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="modal-footer-metadata">
            <span>Record Created: {formattedDate(student.createdAt)}</span>
            <span>Record Updated: {formattedDate(student.updatedAt)}</span>
          </div>
        </div>

        <div className="standard-modal-footer">
          <button type="button" className="btn-std btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
