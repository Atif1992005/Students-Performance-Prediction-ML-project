import React, { useState, useEffect } from 'react';
import { Search, RotateCw, UserPlus, Loader2, KeyRound } from 'lucide-react';
import RiskBadge from './RiskBadge';
import FacultyStatistics from './FacultyStatistics';
import ResetPasswordModal from './ResetPasswordModal';
import { deleteStudent, predictStudent } from '../api/studentApi';
import { getStudentAvgTestScore, resolveStudentRisk } from '../utils/featureConfig';
import { loadThresholds } from '../utils/thresholdConfig';

export default function StudentList({
  students,
  loading,
  error,
  onRefresh,
  onSelectStudent,
  onOpenAdd,
  onEditStudent,
  predictions = {},
  onPredictionDone,
  onEvaluateAll,
  evaluatingAll = false,
  onOpenMessages,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [predictingId, setPredictingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [passwordResetStudent, setPasswordResetStudent] = useState(null);
  const [actionError, setActionError] = useState(null);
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

  const filteredStudents = students.filter((s) => {
    const pred = predictions[s.id] || predictions[String(s.id)];
    const studentRisk = resolveStudentRisk(s, pred, thresholds);

    // 1. Statistical KPI Filter
    if (filter === 'HIGH_RISK') {
      if (studentRisk !== 'High') return false;
    } else if (filter === 'MEDIUM_RISK' || filter === 'MID_RISK') {
      if (studentRisk !== 'Medium') return false;
    } else if (filter === 'LOW_RISK') {
      if (studentRisk !== 'Low') return false;
    } else if (filter === 'BACKLOGS') {
      const b = Number(s.Backlogs ?? s.backlogs ?? 0);
      if (b <= 0) return false;
    } else if (filter === 'ATTENDANCE_DEFICIT') {
      const att = Number(s.Current_Semester_Attendance ?? 0);
      if (att >= thresholds.ATTENDANCE_DETENTION_MIN) return false;
    } else if (filter === 'TEST_DEFICIT') {
      const score = getStudentAvgTestScore(s);
      if (score == null || score >= thresholds.TEST_SCORE_CRITICAL_MIN) return false;
    }

    // 2. Search Term Filter
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    const isCgpaNa = (s.Backlogs > 0 || s.backlogs > 0 || s.CGPA == null);
    const studentName = (s.name || s.Name || '').toLowerCase();
    return (
      String(s.id).includes(term) ||
      studentName.includes(term) ||
      (!isCgpaNa && String(s.CGPA ?? s.cgpa).includes(term)) ||
      (isCgpaNa && term === 'n/a') ||
      studentRisk.toLowerCase().includes(term)
    );
  });

  const handlePredict = async (e, student) => {
    e.stopPropagation();
    setPredictingId(student.id);
    setActionError(null);
    try {
      const res = await predictStudent(student.id);
      if (onPredictionDone) {
        onPredictionDone(student.id, res);
      }
      onSelectStudent(student, res);
    } catch (err) {
      setActionError(`Prediction error for Roll No. ${student.id}: ${err.message}`);
    } finally {
      setPredictingId(null);
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete student record for Roll No. ${id}?`)) {
      return;
    }
    setDeletingId(id);
    setActionError(null);
    try {
      await deleteStudent(id);
      onRefresh();
    } catch (err) {
      setActionError(`Delete failed for Roll No. ${id}: ${err.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="faculty-view-wrapper">
      {/* Overall Student Statistics Component */}
      <FacultyStatistics
        students={students}
        predictions={predictions}
        activeFilter={filter}
        onSelectFilter={setFilter}
        onEvaluateAll={onEvaluateAll}
        evaluatingAll={evaluatingAll}
        onOpenMessages={onOpenMessages}
      />

      <div className="panel-container">
        {/* Table Toolbar */}
        <div className="panel-header-toolbar">
          <div className="toolbar-title-area">
            <h2 className="panel-heading">Student Records Directory</h2>
            <span className="record-count-text">
              ({filteredStudents.length} of {students.length} student records)
            </span>
          </div>

          <div className="toolbar-controls">
            <div className="table-search-input-group">
              <Search size={14} className="search-prefix-icon" />
              <input
                type="text"
                placeholder="Search by Roll No., Name, or CGPA..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="standard-text-input search-input"
                aria-label="Search students by Roll No. or Name"
              />
            </div>

            <button
              type="button"
              className="btn-std btn-secondary"
              onClick={onRefresh}
              title="Reload from MySQL database"
              disabled={loading}
            >
              <RotateCw size={13} className={loading ? 'spin' : ''} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              className="btn-std btn-primary"
              onClick={onOpenAdd}
            >
              <UserPlus size={14} />
              <span>+ Add Student</span>
            </button>
          </div>
        </div>

        {actionError && (
          <div className="standard-alert alert-error">
            <strong>Error: </strong> {actionError}
          </div>
        )}

        {loading && students.length === 0 ? (
          <div className="table-state-box">
            <Loader2 className="spin" size={24} />
            <p>Querying student records from Spring Boot backend...</p>
          </div>
        ) : error ? (
          <div className="standard-alert alert-error">
            <p><strong>Database Connection Error:</strong> {error}</p>
            <button className="btn-std btn-secondary btn-sm" onClick={onRefresh} style={{ marginTop: '8px' }}>
              Retry Connection
            </button>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="table-state-box">
            <p className="no-records-text">
              {searchTerm || filter !== 'ALL'
                ? 'No student records match the active search or statistics filter.'
                : 'No student records currently stored in MySQL.'}
            </p>
            {filter !== 'ALL' && (
              <button
                className="btn-std btn-secondary btn-sm"
                onClick={() => setFilter('ALL')}
                style={{ marginTop: '10px' }}
              >
                Clear Statistics Filter
              </button>
            )}
            {!searchTerm && filter === 'ALL' && (
              <button className="btn-std btn-primary btn-sm" onClick={onOpenAdd} style={{ marginTop: '10px' }}>
                + Add First Student Record
              </button>
            )}
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="btech-data-table">
              <thead>
                <tr>
                  <th style={{ width: '85px' }}>Roll No.</th>
                  <th>Name</th>
                  <th>CGPA</th>
                  <th>Backlogs</th>
                  <th>Attendance</th>
                  <th>Assignments</th>
                  <th>Avg Test Score</th>
                  <th>Evaluated Risk</th>
                  <th style={{ textAlign: 'center', width: '240px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((student) => {
                  const pred = predictions[student.id] || predictions[String(student.id)];
                  const isPredicting = predictingId === student.id;
                  const isDeleting = deletingId === student.id;
                  const avgScore = getStudentAvgTestScore(student);
                  const effectiveRisk = resolveStudentRisk(student, pred, thresholds);

                  return (
                    <tr
                      key={student.id}
                      onClick={() => onSelectStudent(student, pred)}
                      className="table-row-hover"
                    >
                      <td>
                        <strong className="mono-num">{student.id}</strong>
                      </td>
                      <td>
                        <span className="student-name-text">{student.name ?? student.Name ?? '—'}</span>
                      </td>
                      <td>
                        <span className="mono-num">
                          {(student.Backlogs > 0 || student.backlogs > 0 || student.CGPA == null) ? (
                            <span className="text-untested">N/A</span>
                          ) : (
                            (student.CGPA ?? student.cgpa).toFixed(2)
                          )}
                        </span>
                      </td>
                      <td>
                        <span className={(student.Backlogs ?? student.backlogs ?? 0) > thresholds.BACKLOGS_LOW_MAX ? 'text-flagged-danger' : 'text-flagged-normal'}>
                          {student.Backlogs ?? student.backlogs ?? 0}
                        </span>
                      </td>
                      <td>
                        <span className={student.Current_Semester_Attendance < thresholds.ATTENDANCE_DETENTION_MIN ? 'text-flagged-danger' : ''}>
                          {student.Current_Semester_Attendance}%
                        </span>
                      </td>
                      <td>
                        <strong>{student.Assignment_Completion_Percent}%</strong>
                      </td>
                      <td>
                        <span className={(avgScore != null && avgScore < thresholds.TEST_SCORE_CRITICAL_MIN) ? 'text-flagged-danger' : ''}>
                          <strong>{avgScore != null ? `${avgScore.toFixed(1)}%` : 'N/A'}</strong>
                        </span>
                      </td>
                      <td>
                        <RiskBadge
                          risk={effectiveRisk}
                          size="sm"
                          showIndicator={false}
                        />
                      </td>
                      <td style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                        <div className="table-action-buttons">
                          <button
                            type="button"
                            className="btn-std btn-primary btn-xs"
                            onClick={(e) => handlePredict(e, student)}
                            disabled={isPredicting}
                            title="Evaluate student risk using supervised ML model"
                          >
                            {isPredicting ? (
                              <Loader2 size={12} className="spin" />
                            ) : (
                              'Evaluate Risk'
                            )}
                          </button>
                          <button
                            type="button"
                            className="btn-std btn-secondary btn-xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEditStudent(student);
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn-std btn-secondary btn-xs"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPasswordResetStudent(student);
                            }}
                            title="Reset Password"
                            aria-label={`Reset Password for Roll No. ${student.id}`}
                          >
                            <KeyRound size={12} />
                          </button>
                          <button
                            type="button"
                            className="btn-std btn-danger btn-xs"
                            onClick={(e) => handleDelete(e, student.id)}
                            disabled={isDeleting}
                          >
                            {isDeleting ? <Loader2 size={12} className="spin" /> : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {passwordResetStudent && (
        <ResetPasswordModal
          student={passwordResetStudent}
          onClose={() => setPasswordResetStudent(null)}
        />
      )}
    </div>
  );
}
