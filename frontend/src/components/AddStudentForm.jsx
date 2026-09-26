import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { FEATURE_CONFIGS, CATEGORIES, SAMPLE_PROFILES } from '../utils/featureConfig';
import { createStudent, predictStudent } from '../api/studentApi';

export default function AddStudentForm({ onStudentCreated, onCancel }) {
  const getInitialForm = () => {
    const init = {};
    FEATURE_CONFIGS.forEach((f) => {
      init[f.key] = f.defaultValue;
    });
    return init;
  };

  const [formData, setFormData] = useState(getInitialForm());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const handleChange = (key, value) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value === '' ? '' : Number(value),
    }));
  };

  const loadProfile = (profileKey) => {
    const profile = SAMPLE_PROFILES[profileKey];
    if (profile) {
      setFormData({ ...profile.data });
      setError(null);
      setSuccessMessage(`Form filled with test preset: "${profile.name}".`);
      setTimeout(() => setSuccessMessage(null), 3000);
    }
  };

  const handleSubmit = async (andPredict = false) => {
    setError(null);
    setSuccessMessage(null);

    // Validate numbers against ranges
    for (const f of FEATURE_CONFIGS) {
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

    setLoading(true);
    try {
      const newStudent = await createStudent(formData);
      let prediction = null;
      if (andPredict) {
        try {
          prediction = await predictStudent(newStudent.id);
        } catch (predErr) {
          console.error('Initial prediction error:', predErr);
        }
      }
      setSuccessMessage(`Student record #${newStudent.id} successfully saved to MySQL.`);
      if (onStudentCreated) {
        onStudentCreated(newStudent, prediction);
      }
    } catch (err) {
      setError(err.message || 'Failed to save student record to backend');
    } finally {
      setLoading(false);
    }
  };

  const groupedFeatures = {
    standing: FEATURE_CONFIGS.filter((f) => f.category === 'standing'),
    previous: FEATURE_CONFIGS.filter((f) => f.category === 'previous'),
    current: FEATURE_CONFIGS.filter((f) => f.category === 'current'),
  };

  return (
    <div className="panel-container">
      <div className="form-panel-header">
        <div>
          <h2 className="panel-heading">Student Data Entry Form</h2>
          <p className="panel-subheading">
            Enter the 10 academic and attendance indicators required for MySQL persistence and ML model evaluation.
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
                  {features.map((f) => (
                    <div key={f.key} className="form-entry-group">
                      <label htmlFor={f.key} className="form-field-label">
                        <span>{f.label}</span>
                        <span className="field-range-note">
                          [Range: {f.min} – {f.max} {f.unit}]
                        </span>
                      </label>
                      <input
                        type="number"
                        id={f.key}
                        name={f.key}
                        min={f.min}
                        max={f.max}
                        step={f.step}
                        value={formData[f.key]}
                        onChange={(e) => handleChange(f.key, e.target.value)}
                        className="standard-text-input"
                        required
                      />
                      <span className="field-guidance-hint">{f.description}</span>
                    </div>
                  ))}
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
              <span>Save to MySQL Database</span>
            </button>

            <button
              type="button"
              className="btn-std btn-primary"
              onClick={() => handleSubmit(true)}
              disabled={loading}
            >
              {loading ? <Loader2 className="spin" size={14} /> : null}
              <span>Save &amp; Predict Academic Risk</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
