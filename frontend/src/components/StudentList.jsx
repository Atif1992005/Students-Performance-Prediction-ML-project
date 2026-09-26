import React, { useState } from 'react';
import { Search, RotateCw, UserPlus, Loader2 } from 'lucide-react';
import RiskBadge from './RiskBadge';
import { deleteStudent, predictStudent } from '../api/studentApi';

export default function StudentList({
  students,
  loading,
  error,
  onRefresh,
  onSelectStudent,
  onOpenAdd,
  predictions,
  onPredictionDone,
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [predictingId, setPredictingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [actionError, setActionError] = useState(null);

  const filteredStudents = students.filter((s) => {
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      String(s.id).includes(term) ||
      String(s.CGPA).includes(term) ||
      (predictions[s.id]?.Academic_Risk || '').toLowerCase().includes(term)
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
      setActionError(`Prediction error for Student #${student.id}: ${err.message}`);
    } finally {
      setPredictingId(null);
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete student record #${id}?`)) {
      return;
    }
    setDeletingId(id);
    setActionError(null);
    try {
      await deleteStudent(id);
      onRefresh();
    } catch (err) {
      setActionError(`Delete failed for student #${id}: ${err.message}`);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="panel-container">
      {/* Table Toolbar */}
      <div className="panel-header-toolbar">
        <div className="toolbar-title-area">
          <h2 className="panel-heading">Student Records Directory</h2>
          <span className="record-count-text">({students.length} student records in MySQL)</span>
        </div>

        <div className="toolbar-controls">
          <div className="table-search-input-group">
            <Search size={14} className="search-prefix-icon" />
            <input
              type="text"
              placeholder="Search by ID or CGPA..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="standard-text-input search-input"
              aria-label="Search students"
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
            {searchTerm ? 'No matching student record found for this search filter.' : 'No student records currently stored in MySQL.'}
          </p>
          {!searchTerm && (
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
                <th style={{ width: '70px' }}>ID</th>
                <th>CGPA</th>
                <th>Last SGPA</th>
                <th>Backlogs</th>
                <th>Attendance</th>
                <th>Assignments</th>
                <th>Evaluated Risk</th>
                <th style={{ textAlign: 'center', width: '220px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((student) => {
                const pred = predictions[student.id];
                const isPredicting = predictingId === student.id;
                const isDeleting = deletingId === student.id;

                return (
                  <tr
                    key={student.id}
                    onClick={() => onSelectStudent(student, pred)}
                    className="table-row-hover"
                  >
                    <td>
                      <strong>#{student.id}</strong>
                    </td>
                    <td>
                      <span className="mono-num">{student.CGPA?.toFixed(2)}</span>
                    </td>
                    <td>
                      <span className="mono-num">{student.Last_Semester_SGPA?.toFixed(2)}</span>
                    </td>
                    <td>
                      <span className={student.Backlogs > 0 ? 'text-flagged-danger' : 'text-flagged-normal'}>
                        {student.Backlogs}
                      </span>
                    </td>
                    <td>
                      <span className={student.Current_Semester_Attendance < 60 ? 'text-flagged-danger' : ''}>
                        {student.Current_Semester_Attendance}%
                      </span>
                    </td>
                    <td>{student.Assignment_Completion_Percent}%</td>
                    <td>
                      {pred ? (
                        <RiskBadge
                          risk={pred.Academic_Risk}
                          size="sm"
                          showIndicator={false}
                        />
                      ) : (
                        <span className="text-untested">Not Evaluated</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
                      <div className="table-action-buttons">
                        <button
                          type="button"
                          className="btn-std btn-primary btn-xs"
                          onClick={(e) => handlePredict(e, student)}
                          disabled={isPredicting}
                          title="Run ML Risk Prediction"
                        >
                          {isPredicting ? <Loader2 className="spin" size={12} /> : null}
                          <span>{isPredicting ? 'Evaluating...' : 'Predict'}</span>
                        </button>

                        <button
                          type="button"
                          className="btn-std btn-secondary btn-xs"
                          onClick={() => onSelectStudent(student, pred)}
                          title="View 10 Academic Parameters"
                        >
                          Details
                        </button>

                        <button
                          type="button"
                          className="btn-std btn-danger btn-xs"
                          onClick={(e) => handleDelete(e, student.id)}
                          disabled={isDeleting}
                          title="Delete from MySQL"
                        >
                          Delete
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
  );
}
