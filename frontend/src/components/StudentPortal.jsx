import React, { useState, useEffect, useCallback } from 'react';
import { User, AlertTriangle, RotateCw, Loader2, Award, Calendar, ArrowLeft, Download, MessageSquare } from 'lucide-react';
import PredictionCard from './PredictionCard';
import { getStudentById, predictStudent, getCachedPredictions, getStudentMessages } from '../api/studentApi';
import { downloadAcademicReportPdf } from '../utils/reportGenerator';
import { loadThresholds } from '../utils/thresholdConfig';
import {
  getStudentAvgTestScore,
  resolveStudentRisk,
} from '../utils/featureConfig';

export default function StudentPortal({ currentUser, onLogout }) {
  const studentId = currentUser?.studentId;

  const [student, setStudent] = useState(null);
  const [prediction, setPrediction] = useState(() => {
    if (!studentId) return null;
    const cached = getCachedPredictions();
    return cached[studentId] || cached[String(studentId)] || null;
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [facultyMessages, setFacultyMessages] = useState([]);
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

  const loadStudentData = useCallback(async () => {
    if (!studentId) {
      setError(`No student academic record associated with Roll No. "${currentUser?.username}".`);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const studentData = await getStudentById(studentId);
      setStudent(studentData);

      let resolvedPred = null;
      try {
        resolvedPred = await predictStudent(studentId);
      } catch (predErr) {
        console.warn('Could not auto-generate prediction from API, checking cache/fallback:', predErr);
        const cached = getCachedPredictions();
        resolvedPred = cached[studentId] || cached[String(studentId)] || null;
      }

      if (!resolvedPred && studentData) {
        const fallbackRisk = resolveStudentRisk(studentData, null, thresholds);
        resolvedPred = {
          Academic_Risk: fallbackRisk,
          model: 'Logistic Regression',
          risk: fallbackRisk,
        };
      }

      if (resolvedPred) {
        setPrediction(resolvedPred);
      }

      try {
        const msgs = await getStudentMessages(studentId);
        setFacultyMessages(Array.isArray(msgs) ? msgs : []);
      } catch (msgErr) {
        console.warn('Could not load faculty messages:', msgErr);
      }
    } catch (err) {
      console.error('Failed to load student profile:', err);
      setError(err.message || 'Could not load your academic profile from the database.');
    } finally {
      setLoading(false);
    }
  }, [studentId, currentUser?.username]);

  useEffect(() => {
    loadStudentData();
  }, [loadStudentData]);

  const hasBacklogs = student && (Number(student.Backlogs ?? student.backlogs ?? 0) > 0 || student.CGPA == null);
  const avgScore = getStudentAvgTestScore(student);

  return (
    <div className="container student-portal-container">
      {/* Student Welcome Banner */}
      <div className="student-profile-hero">
        <div className="hero-left">
          <div className="student-avatar-badge">
            <User size={30} />
          </div>
          <div>
            <div className="hero-tag-row">
              <span className="student-portal-pill">STUDENT DASHBOARD</span>
              <span className="student-roll-pill">Roll No: {currentUser?.username}</span>
            </div>
            <h2 className="student-hero-name">
              STUDENT DASHBOARD &mdash; <span style={{ fontWeight: 600, color: '#334155' }}>{student?.Name || student?.name || currentUser?.fullName || `Roll No. ${currentUser?.username}`}</span>
            </h2>
            <p className="student-hero-desc">
              Academic Standing, Performance Trajectory &amp; AI-Driven Risk Assessment
            </p>
          </div>
        </div>

        <div className="hero-actions">
          <button
            type="button"
            className="btn-std btn-primary"
            onClick={() => downloadAcademicReportPdf(student, prediction)}
            disabled={!student || loading}
            title="Download Official Academic Standing & Risk Assessment Report (PDF)"
          >
            <Download size={14} />
            <span>Download Academic Report (PDF)</span>
          </button>
          <button
            type="button"
            className="btn-std btn-secondary"
            onClick={loadStudentData}
            disabled={loading}
            title="Refresh academic indicators"
          >
            <RotateCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh Profile</span>
          </button>
          {onLogout && (
            <button
              type="button"
              className="btn-std btn-secondary"
              onClick={onLogout}
              title="Return to Login Page"
            >
              <ArrowLeft size={14} />
              <span>Back to Login</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="standard-alert alert-error" style={{ marginBottom: '20px' }}>
          <strong>Error: </strong> {error}
        </div>
      )}

      {loading && !student ? (
        <div className="table-state-box" style={{ padding: '60px 20px' }}>
          <Loader2 size={32} className="spin" />
          <p style={{ marginTop: '14px', fontSize: '15px' }}>
            Retrieving academic profile for Roll No. {studentId} from academic database...
          </p>
        </div>
      ) : student ? (
        <>
          {/* Key Metric Highlights Grid */}
          <div className="student-kpi-grid">
            {/* CGPA Card */}
            <div className="student-kpi-card">
              <div className="kpi-header">
                <span className="kpi-label">Cumulative CGPA</span>
                <Award size={18} className="kpi-icon" />
              </div>
              <div className="kpi-value-row">
                {hasBacklogs ? (
                  <span className="kpi-value-na">N/A</span>
                ) : (
                  <span className="kpi-value-num">
                    {(student.CGPA ?? student.cgpa)?.toFixed(2)}
                    <span className="kpi-unit"> / 10.0</span>
                  </span>
                )}
              </div>
              <span className="kpi-footer-note">
                {hasBacklogs ? 'Withheld' : 'Cumulative CGPA'}
              </span>
            </div>

            {/* Total Backlogs */}
            <div className="student-kpi-card">
              <div className="kpi-header">
                <span className="kpi-label">Active Backlogs</span>
                <AlertTriangle size={18} className={(student.Backlogs ?? student.backlogs ?? 0) > 0 ? 'text-flagged-danger' : ''} />
              </div>
              <div className="kpi-value-row">
                <span className={`kpi-value-num ${(student.Backlogs ?? student.backlogs ?? 0) > 0 ? 'text-flagged-danger' : ''}`}>
                  {student.Backlogs ?? student.backlogs ?? 0}
                </span>
                <span className="kpi-unit"> courses</span>
              </div>
              <span className="kpi-footer-note">
                Pending Uncleared Courses
              </span>
            </div>

            {/* Current Attendance */}
            <div className="student-kpi-card">
              <div className="kpi-header">
                <span className="kpi-label">Current Attendance</span>
                <Calendar size={18} className={student.Current_Semester_Attendance < thresholds.ADMIN_ATTENDANCE_MIN ? 'text-flagged-danger' : ''} />
              </div>
              <div className="kpi-value-row">
                <span className={`kpi-value-num ${student.Current_Semester_Attendance < thresholds.ADMIN_ATTENDANCE_MIN ? 'text-flagged-danger' : ''}`}>
                  {student.Current_Semester_Attendance}%
                </span>
              </div>
              <span className="kpi-footer-note">
                Current Semester
              </span>
            </div>
          </div>

          {/* AI Risk Prediction & Advisory Recommendations */}
          {(prediction || student) && (
            <div style={{ marginTop: '24px' }}>
              <PredictionCard
                prediction={
                  prediction || {
                    Academic_Risk: resolveStudentRisk(student, null, thresholds),
                    model: 'Logistic Regression',
                  }
                }
                studentId={student.id}
                studentData={student}
              />
            </div>
          )}

          {/* Faculty Targeted Messages & Advisories */}
          <div className="panel-container student-messages-panel" style={{ marginTop: '24px' }}>
            <div className="student-messages-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <MessageSquare size={18} style={{ color: 'var(--primary-color)' }} />
                <h3 className="panel-heading" style={{ margin: 0 }}>Faculty Messages &amp; Advisories</h3>
              </div>
              <span className="student-msg-count-pill">
                {facultyMessages.length} {facultyMessages.length === 1 ? 'Message' : 'Messages'}
              </span>
            </div>

            {facultyMessages.length === 0 ? (
              <p className="student-msg-empty">
                No targeted notices from faculty for your academic group right now.
              </p>
            ) : (
              <div className="student-messages-list">
                {facultyMessages.map((msg) => {
                  const level = String(msg.targetRiskLevel || '').toUpperCase();
                  const pillClass = level === 'HIGH'
                    ? 'msg-pill-high'
                    : level === 'MEDIUM'
                    ? 'msg-pill-med'
                    : level === 'LOW'
                    ? 'msg-pill-low'
                    : 'msg-pill-all';
                  return (
                    <div key={msg.id} className={`student-message-card ${pillClass}-border`}>
                      <div className="student-message-top">
                        <div className="student-message-title-group">
                          <strong className="student-message-title">{msg.title}</strong>
                          <span className={`msg-target-pill ${pillClass}`}>
                            {msg.targetSummary || `${msg.targetCategory} — ${msg.targetRiskLevel}`}
                          </span>
                        </div>
                        <span className="student-message-time">
                          {msg.createdAt ? new Date(msg.createdAt).toLocaleString() : ''}
                        </span>
                      </div>
                      <p className="student-message-body">{msg.content}</p>
                      <div className="student-message-sender">
                        From: <strong>{msg.senderName || msg.senderUsername || 'Faculty Advisor'}</strong>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Academic Indicators Breakdown Table */}
          <div className="panel-container" style={{ marginTop: '24px' }}>
            <h3 className="panel-heading" style={{ marginBottom: '16px' }}>Detailed Academic Breakdown</h3>
            <div className="details-metrics-grid">
              {/* Box 1: Academic Standing */}
              <div className="details-metric-box">
                <h4 className="metric-box-title">Academic Standing</h4>
                <table className="mini-data-table">
                  <tbody>
                    <tr>
                      <td>Cumulative CGPA:</td>
                      <td>
                        {hasBacklogs ? (
                          <strong className="text-untested">N/A (Withheld due to Backlogs)</strong>
                        ) : (
                          <strong>{(student.CGPA ?? student.cgpa)?.toFixed(2)} / 10.0</strong>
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

              {/* Box 2: Current Semester Progress */}
              <div className="details-metric-box">
                <h4 className="metric-box-title">Current Academic Progress</h4>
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
                        <strong className={(avgScore != null && avgScore < thresholds.TEST_SCORE_CRITICAL_MIN) ? 'text-flagged-danger' : ''}>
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
          </div>
        </>
      ) : null}
    </div>
  );
}
