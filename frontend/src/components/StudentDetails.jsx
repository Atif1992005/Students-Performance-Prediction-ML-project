import React, { useState, useEffect } from 'react';
import { Loader2, Download, KeyRound } from 'lucide-react';
import PredictionCard from './PredictionCard';
import ResetPasswordModal from './ResetPasswordModal';
import { predictStudent } from '../api/studentApi';
import { downloadAcademicReportPdf } from '../utils/reportGenerator';
import { loadThresholds } from '../utils/thresholdConfig';
import {
  getStudentAvgTestScore,
} from '../utils/featureConfig';

export default function StudentDetails({ student, onClose, onPredictionDone, onEditStudent, initialPrediction }) {
  const [prediction, setPrediction] = useState(initialPrediction || null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [thresholds, setThresholds] = useState(() => loadThresholds());

  useEffect(() => {
    const handleThresholdsUpdated = (e) => {
      setThresholds(e.detail || loadThresholds());
    };
    window.addEventListener('academic-thresholds-updated', handleThresholdsUpdated);
    return () => {
      window.removeEventListener('academic-thresholds-updated', handleThresholdsUpdated);
    };
  }, []);

  useEffect(() => {
    setPrediction(initialPrediction || null);
    setError(null);
  }, [student, initialPrediction]);

  if (!student) return null;

  const avgScore = getStudentAvgTestScore(student);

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
          <h3 className="modal-title">
            Student Academic Profile &mdash; Roll No. {student.id}{student.name || student.Name ? ` (${student.name || student.Name})` : ''}
          </h3>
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
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-std btn-secondary btn-sm"
                onClick={() => downloadAcademicReportPdf(student, prediction)}
                title="Download Official Academic Standing & Risk Assessment Report (PDF)"
              >
                <Download size={13} />
                <span>Download Report (PDF)</span>
              </button>
              <button
                type="button"
                className="btn-std btn-primary btn-sm"
                onClick={handlePredict}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="spin" size={13} />
                    <span>Evaluating Model...</span>
                  </>
                ) : (
                  <span>Run Academic Risk Prediction</span>
                )}
              </button>
            </div>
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
                    <td>Student Name:</td>
                    <td>
                      <strong>{student.Name || student.name || '—'}</strong>
                    </td>
                  </tr>
                  <tr>
                    <td>Cumulative CGPA:</td>
                    <td>
                      {(student.Backlogs > 0 || student.backlogs > 0 || student.CGPA == null) ? (
                        <strong className="text-untested">N/A (Withheld)</strong>
                      ) : (
                        <strong>{(student.CGPA ?? student.cgpa).toFixed(2)} / 10.0</strong>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td>Active Backlogs:</td>
                    <td>
                      <strong className={(student.Backlogs ?? student.backlogs ?? 0) > 0 ? 'text-flagged-danger' : ''}>
                        {student.Backlogs ?? student.backlogs ?? 0}
                      </strong>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Box 2: Academic Indicators */}
            <div className="details-metric-box">
              <h4 className="metric-box-title">2. Academic Indicators</h4>
              <table className="mini-data-table">
                <tbody>
                  <tr>
                    <td>Attendance:</td>
                    <td>
                      <strong className={student.Current_Semester_Attendance < thresholds.ATTENDANCE_DETENTION_MIN ? 'text-flagged-danger' : ''}>
                        {student.Current_Semester_Attendance}%
                      </strong>
                    </td>
                  </tr>
                  <tr>
                    <td>Avg Test Score:</td>
                    <td>
                      <strong className={avgScore != null && avgScore < thresholds.TEST_SCORE_CRITICAL_MIN ? 'text-flagged-danger' : ''}>
                        {avgScore != null ? `${avgScore.toFixed(1)}%` : 'N/A'}
                      </strong>
                    </td>
                  </tr>
                  <tr>
                    <td>Assignment Completion:</td>
                    <td>
                      <strong>{student.Assignment_Completion_Percent}%</strong>
                    </td>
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
          <button
            type="button"
            className="btn-std btn-secondary"
            onClick={() => downloadAcademicReportPdf(student, prediction)}
            title="Download Official Academic Standing & Risk Assessment Report (PDF)"
          >
            <Download size={14} />
            <span>Download Report (PDF)</span>
          </button>
          <button
            type="button"
            className="btn-std btn-secondary"
            onClick={() => setShowResetPassword(true)}
            title="Create a new login password for this student"
          >
            <KeyRound size={14} />
            <span>Reset Password</span>
          </button>
          {onEditStudent && (
            <button
              type="button"
              className="btn-std btn-primary"
              onClick={() => {
                onClose();
                onEditStudent(student);
              }}
            >
              Edit Student Details
            </button>
          )}
          <button type="button" className="btn-std btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      {showResetPassword && (
        <ResetPasswordModal
          student={student}
          onClose={() => setShowResetPassword(false)}
        />
      )}
    </div>
  );
}
