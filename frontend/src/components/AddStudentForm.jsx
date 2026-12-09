import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { FEATURE_CONFIGS, CATEGORIES, SAMPLE_PROFILES } from '../utils/featureConfig';
import { createStudent, updateStudent, predictStudent } from '../api/studentApi';

export default function AddStudentForm({ onStudentCreated, onStudentUpdated, onCancel, studentToEdit = null }) {
  const getInitialForm = () => {
    const init = {
      Name: studentToEdit ? (studentToEdit.Name ?? studentToEdit.name ?? '') : '',
    };
    FEATURE_CONFIGS.forEach((f) => {
      if (studentToEdit && studentToEdit[f.key] !== undefined && studentToEdit[f.key] !== null) {
        init[f.key] = studentToEdit[f.key];
      } else {
        init[f.key] = f.defaultValue;
      }
    });
    if (studentToEdit) {
      if (Number(studentToEdit.Backlogs ?? studentToEdit.backlogs ?? 0) > 0) {
        init.CGPA = '';
      }
    }
    return init;
  };

  const [formData, setFormData] = useState(getInitialForm());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const handleChange = (key, value) => {
    setFormData((prev) => {
      const updated = {
        ...prev,
        [key]: value === '' ? '' : Number(value),
      };
      // If Backlogs > 0, CGPA is N/A / null
      if (key === 'Backlogs' && Number(value) > 0) {
        updated.CGPA = '';
      }
      return updated;
    });
  };

  const loadProfile = (profileKey) => {
    const profile = SAMPLE_PROFILES[profileKey];
    if (profile) {
      setFormData((prev) => ({ ...profile.data, Name: prev.Name || '' }));
      setError(null);
      setSuccessMessage(`Form filled with test preset: "${profile.name}".`);
      setTimeout(() => setSuccessMessage(null), 3000);
    }
  };

  const handleSubmit = async (andPredict = false) => {
    setError(null);
    setSuccessMessage(null);

    const activeBacklogs = Number(formData.Backlogs ?? 0);
    const hasBacklogs = activeBacklogs > 0;

    // Validate numbers against ranges
    for (const f of FEATURE_CONFIGS) {
      if (f.key === 'CGPA' && hasBacklogs) {
        continue;
      }
      const val = formData[f.key];
      if (val === '' || val === null || isNaN(val)) {
        setError(`Please enter a valid numeric value for "${f.label}".`);
        return;
      }
      if (val < f.min || val > f.max) {
        setError(`"${f.label}" value (${val}) is outside permissible range [${f.min} – ${f.max}].`);
        return;
      }
    }

    const payload = { ...formData };
    if (hasBacklogs) {
      payload.CGPA = null;
    }
    if (payload.Name !== undefined) {
      payload.Name = payload.Name && payload.Name.trim() !== '' ? payload.Name.trim() : null;
    }

    setLoading(true);
    try {
      let savedStudent;
      if (studentToEdit && studentToEdit.id) {
        savedStudent = await updateStudent(studentToEdit.id, payload);
        setSuccessMessage(`Student record (Roll No. ${savedStudent.id}) successfully updated in MySQL.`);
      } else {
        savedStudent = await createStudent(payload);
        setSuccessMessage(`Student record (Roll No. ${savedStudent.id}) successfully saved to MySQL.`);
      }

      let prediction = null;
      if (andPredict) {
        try {
          prediction = await predictStudent(savedStudent.id);
        } catch (predErr) {
          console.error('Initial prediction error:', predErr);
        }
      }
      if (studentToEdit && onStudentUpdated) {
        onStudentUpdated(savedStudent, prediction);
      } else if (onStudentCreated) {
        onStudentCreated(savedStudent, prediction);
      }
    } catch (err) {
      setError(err.message || 'Failed to save student record to backend');
    } finally {
      setLoading(false);
    }
  };

  const groupedFeatures = {
    standing: FEATURE_CONFIGS.filter((f) => f.category === 'standing'),
    current: FEATURE_CONFIGS.filter((f) => f.category === 'current'),
  };

  return (
    <div className="panel-container">
      <div className="form-panel-header">
        <div>
          <h2 className="panel-heading">
            {studentToEdit ? `Edit Academic Record — Roll No. ${studentToEdit.id}` : 'Student Data Entry Form'}
          </h2>
          <p className="panel-subheading">
            {studentToEdit
              ? 'Update student academic and attendance indicators. Backlog rules (CGPA withholding) apply automatically.'
              : 'Enter the academic and attendance indicators required for MySQL persistence and ML model evaluation.'}
          </p>
        </div>

        {/* Quick Testing Presets */}
        <div className="sample-presets-toolbar">
          <span className="presets-label">Testing Presets:</span>
          <button
            type="button"
            className="btn-std btn-sample btn-sample-high"
            onClick={() => loadProfile('highRisk')}
            title="Load High-Risk sample values"
          >
            High Risk Sample
          </button>
          <button
            type="button"
            className="btn-std btn-sample btn-sample-med"
            onClick={() => loadProfile('mediumRisk')}
            title="Load Medium-Risk sample values"
          >
            Medium Risk Sample
          </button>
          <button
            type="button"
            className="btn-std btn-sample btn-sample-low"
            onClick={() => loadProfile('lowRisk')}
            title="Load Low-Risk sample values"
          >
            Low Risk Sample
          </button>
          <button
            type="button"
            className="btn-std btn-secondary btn-sm"
            onClick={() => setFormData(getInitialForm())}
            title="Reset to default values"
          >
            Reset
          </button>
        </div>
      </div>

      {error && (
        <div className="standard-alert alert-error">
          <strong>Validation Error: </strong> {error}
        </div>
      )}

      {successMessage && (
        <div className="standard-alert alert-success">
          <strong>Success: </strong> {successMessage}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSubmit(false);
        }}
        noValidate
      >
        <div className="form-fieldset-grid">
          {Object.entries(groupedFeatures).map(([catKey, features]) => {
            const catInfo = CATEGORIES[catKey];
            return (
              <fieldset key={catKey} className="academic-fieldset">
                <legend className="academic-legend">{catInfo.title}</legend>
                <div className="form-fields-column">
                  {catKey === 'standing' && (
                    <div className="form-entry-group">
                      <label htmlFor="studentName" className="form-field-label">
                        <span>Student Name</span>
                        <span className="field-range-note">[Optional]</span>
                      </label>
                      <input
                        type="text"
                        id="studentName"
                        name="Name"
                        placeholder="e.g. Rahul Sharma (leave blank if unknown)"
                        value={formData.Name ?? ''}
                        onChange={(e) => setFormData((prev) => ({ ...prev, Name: e.target.value }))}
                        className="standard-text-input"
                      />
                      <span className="field-guidance-hint">Full name of the student for official records.</span>
                    </div>
                  )}
                  {features.map((f) => {
                    const isCgpaWithBacklogs = f.key === 'CGPA' && Number(formData.Backlogs) > 0;
                    const isWithheld = isCgpaWithBacklogs;
                    const withheldText = 'N/A (Uncleared Backlogs > 0)';
                    const withheldNote = '[N/A: Withheld due to backlogs]';

                    return (
                      <div key={f.key} className="form-entry-group">
                        <label htmlFor={f.key} className="form-field-label">
                          <span>{f.label}</span>
                          <span className="field-range-note">
                            {isWithheld ? withheldNote : `[Range: ${f.min} – ${f.max} ${f.unit}]`}
                          </span>
                        </label>
                        {isWithheld ? (
                          <input
                            type="text"
                            id={f.key}
                            name={f.key}
                            value={withheldText}
                            disabled
                            className="standard-text-input disabled-input"
                            style={{ background: '#f3f4f6', color: '#6b7280', cursor: 'not-allowed' }}
                          />
                        ) : (
                          <input
                            type="number"
                            id={f.key}
                            name={f.key}
                            min={f.min}
                            max={f.max}
                            step={f.step}
                            value={formData[f.key] ?? ''}
                            onChange={(e) => handleChange(f.key, e.target.value)}
                            className="standard-text-input"
                            required={!isWithheld}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}
        </div>

        <div className="form-action-strip">
          {onCancel && (
            <button
              type="button"
              className="btn-std btn-secondary"
              onClick={onCancel}
              disabled={loading}
            >
              Cancel
            </button>
          )}

          <div className="submit-buttons-cluster">
            <button
              type="submit"
              className="btn-std btn-secondary"
              disabled={loading}
            >
              {loading ? <Loader2 className="spin" size={14} /> : null}
              <span>{studentToEdit ? 'Update in MySQL Database' : 'Save to MySQL Database'}</span>
            </button>

            <button
              type="button"
              className="btn-std btn-primary"
              onClick={() => handleSubmit(true)}
              disabled={loading}
            >
              {loading ? <Loader2 className="spin" size={14} /> : null}
              <span>{studentToEdit ? 'Update & Predict Academic Risk' : 'Save & Predict Academic Risk'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
