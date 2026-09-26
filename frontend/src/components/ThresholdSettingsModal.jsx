import React, { useState } from 'react';
import { Sliders, Save, RotateCcw, X, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  DEFAULT_THRESHOLDS,
  loadThresholds,
  saveThresholds,
  resetThresholds,
} from '../utils/thresholdConfig';

export default function ThresholdSettingsModal({ onClose }) {
  const [values, setValues] = useState(() => loadThresholds());
  const [successMsg, setSuccessMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const handleChange = (key, val) => {
    setValues((prev) => ({
      ...prev,
      [key]: val === '' ? '' : Number(val),
    }));
    setSuccessMsg(null);
    setErrorMsg(null);
  };

  const handleSave = (e) => {
    e.preventDefault();

    // Validation
    const attDet = Number(values.ATTENDANCE_DETENTION_MIN);
    const attAdmin = Number(values.ADMIN_ATTENDANCE_MIN);
    const attSat = Number(values.ATTENDANCE_SATISFACTORY_MIN);
    const backlogsMax = Number(values.BACKLOGS_PROMOTION_MAX);
    const cgpaCrit = Number(values.CGPA_CRITICAL_MIN);
    const cgpaMaint = Number(values.CGPA_MAINTAIN_MAX);
    const assignCrit = Number(values.ASSIGNMENT_CRITICAL_MIN);

    if (isNaN(attDet) || attDet < 0 || attDet > 100) {
      setErrorMsg('Attendance detention cutoff must be between 0% and 100%.');
      return;
    }
    if (isNaN(attAdmin) || attAdmin < 0 || attAdmin > 100) {
      setErrorMsg('Institutional minimum attendance requirement must be between 0% and 100%.');
      return;
    }
    if (attDet >= attAdmin) {
      setErrorMsg('Detention warning cutoff must be lower than the institutional attendance requirement.');
      return;
    }
    if (isNaN(attSat) || attSat < attAdmin || attSat > 100) {
      setErrorMsg('Satisfactory attendance cutoff must be between institutional minimum and 100%.');
      return;
    }
    if (isNaN(backlogsMax) || backlogsMax < 0 || backlogsMax > 30) {
      setErrorMsg('Maximum promotion backlogs must be between 0 and 30 courses.');
      return;
    }
    if (isNaN(cgpaCrit) || cgpaCrit < 0 || cgpaCrit > 10) {
      setErrorMsg('Critical CGPA threshold must be between 0.0 and 10.0.');
      return;
    }
    if (isNaN(cgpaMaint) || cgpaMaint < cgpaCrit || cgpaMaint > 10) {
      setErrorMsg('Maintain CGPA upper threshold must be between critical CGPA and 10.0.');
      return;
    }
    if (isNaN(assignCrit) || assignCrit < 0 || assignCrit > 100) {
      setErrorMsg('Assignment critical completion threshold must be between 0% and 100%.');
      return;
    }

    const payload = {
      ATTENDANCE_DETENTION_MIN: attDet,
      ADMIN_ATTENDANCE_MIN: attAdmin,
      ATTENDANCE_SATISFACTORY_MIN: attSat,
      BACKLOGS_PROMOTION_MAX: backlogsMax,
      CGPA_CRITICAL_MIN: cgpaCrit,
      CGPA_MAINTAIN_MAX: cgpaMaint,
      ASSIGNMENT_CRITICAL_MIN: assignCrit,
    };

    saveThresholds(payload);
    setValues(payload);
    setSuccessMsg('Academic policy thresholds saved successfully! All prediction recommendations and warnings updated.');
    setTimeout(() => {
      setSuccessMsg(null);
    }, 4000);
  };

  const handleReset = () => {
    if (window.confirm('Reset all academic threshold values to university default benchmarks?')) {
      const def = resetThresholds();
      setValues(def);
      setSuccessMsg('Reset to default university academic thresholds.');
      setTimeout(() => {
        setSuccessMsg(null);
      }, 4000);
    }
  };

  return (
    <div className="standard-modal-overlay" onClick={onClose}>
      <div className="standard-modal-box threshold-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="standard-modal-header">
          <div className="modal-title-with-icon">
            <Sliders size={18} className="modal-header-icon" />
            <h3 className="modal-title">Academic Risk Policy &amp; Threshold Settings</h3>
          </div>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} className="standard-modal-body">
          <p className="threshold-intro-text">
            Configure department rules and benchmark cutoffs used for detention warnings, promotion alerts, and academic recommendations.
            Modifications apply across all student evaluations and what-if predictions immediately.
          </p>

          {successMsg && (
            <div className="standard-alert alert-success" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} />
              <span>{successMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="standard-alert alert-error" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <AlertCircle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="thresholds-form-grid">
            {/* Group 1: Attendance Policy */}
            <div className="threshold-group-card">
              <h4 className="threshold-group-title">1. Attendance Policy &amp; Detention Cutoffs</h4>

              <div className="threshold-input-row">
                <div className="threshold-label-wrap">
                  <label htmlFor="ATTENDANCE_DETENTION_MIN" className="threshold-input-label">
                    Detention Warning Cutoff (<code>attendance &lt; 40%</code>)
                  </label>
                  <span className="threshold-input-desc">
                    Attendance below this value triggers a critical Exam Detention Warning
                  </span>
                </div>
                <div className="threshold-field-box">
                  <input
                    id="ATTENDANCE_DETENTION_MIN"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    className="threshold-num-input"
                    value={values.ATTENDANCE_DETENTION_MIN}
                    onChange={(e) => handleChange('ATTENDANCE_DETENTION_MIN', e.target.value)}
                    required
                  />
                  <span className="unit-suffix">%</span>
                </div>
              </div>

              <div className="threshold-input-row">
                <div className="threshold-label-wrap">
                  <label htmlFor="ADMIN_ATTENDANCE_MIN" className="threshold-input-label">
                    Institutional Attendance Requirement (<code>ADMIN_ATTENDANCE_MIN</code>)
                  </label>
                  <span className="threshold-input-desc">
                    Default 60%. Attendance below this triggers "Improve / Maintain" alert
                  </span>
                </div>
                <div className="threshold-field-box">
                  <input
                    id="ADMIN_ATTENDANCE_MIN"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    className="threshold-num-input"
                    value={values.ADMIN_ATTENDANCE_MIN}
                    onChange={(e) => handleChange('ADMIN_ATTENDANCE_MIN', e.target.value)}
                    required
                  />
                  <span className="unit-suffix">%</span>
                </div>
              </div>

              <div className="threshold-input-row">
                <div className="threshold-label-wrap">
                  <label htmlFor="ATTENDANCE_SATISFACTORY_MIN" className="threshold-input-label">
                    Satisfactory Attendance Benchmark (<code>attendance &ge; 80%</code>)
                  </label>
                  <span className="threshold-input-desc">
                    Attendance at or above this triggers "No Issue" satisfactory status
                  </span>
                </div>
                <div className="threshold-field-box">
                  <input
                    id="ATTENDANCE_SATISFACTORY_MIN"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    className="threshold-num-input"
                    value={values.ATTENDANCE_SATISFACTORY_MIN}
                    onChange={(e) => handleChange('ATTENDANCE_SATISFACTORY_MIN', e.target.value)}
                    required
                  />
                  <span className="unit-suffix">%</span>
                </div>
              </div>
            </div>

            {/* Group 2: Backlogs & Promotion */}
            <div className="threshold-group-card">
              <h4 className="threshold-group-title">2. Backlogs &amp; Promotion Criteria</h4>

              <div className="threshold-input-row">
                <div className="threshold-label-wrap">
                  <label htmlFor="BACKLOGS_PROMOTION_MAX" className="threshold-input-label">
                    Promotion Warning Limit (<code>backlogs &gt; 5</code>)
                  </label>
                  <span className="threshold-input-desc">
                    Active backlogs exceeding this count trigger an immediate Promotion Warning
                  </span>
                </div>
                <div className="threshold-field-box">
                  <input
                    id="BACKLOGS_PROMOTION_MAX"
                    type="number"
                    min="0"
                    max="30"
                    step="1"
                    className="threshold-num-input"
                    value={values.BACKLOGS_PROMOTION_MAX}
                    onChange={(e) => handleChange('BACKLOGS_PROMOTION_MAX', e.target.value)}
                    required
                  />
                  <span className="unit-suffix">courses</span>
                </div>
              </div>
            </div>

            {/* Group 3: CGPA Standing */}
            <div className="threshold-group-card">
              <h4 className="threshold-group-title">3. CGPA Academic Standing</h4>

              <div className="threshold-input-row">
                <div className="threshold-label-wrap">
                  <label htmlFor="CGPA_CRITICAL_MIN" className="threshold-input-label">
                    Critical CGPA Benchmark (<code>CGPA &lt; 6.0</code>)
                  </label>
                  <span className="threshold-input-desc">
                    CGPA below this cutoff triggers "Increase CGPA" remediation alert
                  </span>
                </div>
                <div className="threshold-field-box">
                  <input
                    id="CGPA_CRITICAL_MIN"
                    type="number"
                    min="0"
                    max="10"
                    step="0.1"
                    className="threshold-num-input"
                    value={values.CGPA_CRITICAL_MIN}
                    onChange={(e) => handleChange('CGPA_CRITICAL_MIN', e.target.value)}
                    required
                  />
                  <span className="unit-suffix">/ 10</span>
                </div>
              </div>

              <div className="threshold-input-row">
                <div className="threshold-label-wrap">
                  <label htmlFor="CGPA_MAINTAIN_MAX" className="threshold-input-label">
                    Maintain CGPA Target Range (<code>6.0 &ndash; 7.0</code>)
                  </label>
                  <span className="threshold-input-desc">
                    CGPA between critical cutoff and this value triggers "Maintain CGPA"
                  </span>
                </div>
                <div className="threshold-field-box">
                  <input
                    id="CGPA_MAINTAIN_MAX"
                    type="number"
                    min="0"
                    max="10"
                    step="0.1"
                    className="threshold-num-input"
                    value={values.CGPA_MAINTAIN_MAX}
                    onChange={(e) => handleChange('CGPA_MAINTAIN_MAX', e.target.value)}
                    required
                  />
                  <span className="unit-suffix">/ 10</span>
                </div>
              </div>
            </div>

            {/* Group 4: Assignment Submissions */}
            <div className="threshold-group-card">
              <h4 className="threshold-group-title">4. Assignment Submissions</h4>

              <div className="threshold-input-row">
                <div className="threshold-label-wrap">
                  <label htmlFor="ASSIGNMENT_CRITICAL_MIN" className="threshold-input-label">
                    Critical Assignment Completion Rate (<code>assignments &lt; 40%</code>)
                  </label>
                  <span className="threshold-input-desc">
                    Submission rate below this triggers "Complete Pending Assignments" warning
                  </span>
                </div>
                <div className="threshold-field-box">
                  <input
                    id="ASSIGNMENT_CRITICAL_MIN"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    className="threshold-num-input"
                    value={values.ASSIGNMENT_CRITICAL_MIN}
                    onChange={(e) => handleChange('ASSIGNMENT_CRITICAL_MIN', e.target.value)}
                    required
                  />
                  <span className="unit-suffix">%</span>
                </div>
              </div>
            </div>
          </div>

          <div className="modal-form-actions threshold-actions">
            <button
              type="button"
              className="btn-std btn-secondary"
              onClick={handleReset}
              title="Reset all values to factory defaults"
            >
              <RotateCcw size={14} />
              <span>Reset to Defaults</span>
            </button>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn-std btn-secondary"
                onClick={onClose}
              >
                Close
              </button>
              <button
                type="submit"
                className="btn-std btn-primary"
              >
                <Save size={14} />
                <span>Save Policy Changes</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
