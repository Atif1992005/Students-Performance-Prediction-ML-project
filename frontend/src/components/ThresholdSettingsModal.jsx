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

  const validateAndBuildPayload = () => {
    const attCrit = Number(values.ATTENDANCE_DETENTION_MIN);
    const attLow = Number(values.ADMIN_ATTENDANCE_MIN);
    const backlogsLow = Number(values.BACKLOGS_LOW_MAX);
    const backlogsMed = Number(values.BACKLOGS_PROMOTION_MAX);
    const cgpaCrit = Number(values.CGPA_CRITICAL_MIN);
    const cgpaLow = Number(values.CGPA_MAINTAIN_MAX);
    const testCrit = Number(values.TEST_SCORE_CRITICAL_MIN);
    const testLow = Number(values.TEST_SCORE_BENCHMARK_MIN);
    const assignCrit = Number(values.ASSIGNMENT_CRITICAL_MIN);
    const assignLow = Number(values.ASSIGNMENT_BENCHMARK_MIN);

    if (isNaN(attCrit) || attCrit < 0 || attCrit > 100) {
      return { error: 'Attendance High Risk cutoff must be between 0% and 100%.' };
    }
    if (isNaN(attLow) || attLow < 0 || attLow > 100) {
      return { error: 'Attendance Low Risk benchmark must be between 0% and 100%.' };
    }
    if (attCrit >= attLow) {
      return { error: 'Attendance High Risk cutoff must be lower than the Low Risk benchmark.' };
    }

    if (isNaN(cgpaCrit) || cgpaCrit < 0 || cgpaCrit > 10) {
      return { error: 'CGPA High Risk cutoff must be between 0.0 and 10.0.' };
    }
    if (isNaN(cgpaLow) || cgpaLow < 0 || cgpaLow > 10) {
      return { error: 'CGPA Low Risk benchmark must be between 0.0 and 10.0.' };
    }
    if (cgpaCrit >= cgpaLow) {
      return { error: 'CGPA High Risk cutoff must be lower than the Low Risk benchmark.' };
    }

    if (isNaN(backlogsLow) || !Number.isInteger(backlogsLow) || backlogsLow < 0 || backlogsLow > 20) {
      return { error: 'Backlogs Low Risk maximum must be a whole number between 0 and 20.' };
    }
    if (isNaN(backlogsMed) || !Number.isInteger(backlogsMed) || backlogsMed < 1 || backlogsMed > 20) {
      return { error: 'Backlogs Medium Risk maximum must be a whole number between 1 and 20.' };
    }
    if (backlogsLow >= backlogsMed) {
      return { error: 'Backlogs Low Risk maximum must be strictly less than the Medium Risk maximum.' };
    }

    if (isNaN(testCrit) || testCrit < 0 || testCrit > 100) {
      return { error: 'Average Test Score High Risk cutoff must be between 0% and 100%.' };
    }
    if (isNaN(testLow) || testLow < 0 || testLow > 100) {
      return { error: 'Average Test Score Low Risk benchmark must be between 0% and 100%.' };
    }
    if (testCrit >= testLow) {
      return { error: 'Average Test Score High Risk cutoff must be lower than the Low Risk benchmark.' };
    }

    if (isNaN(assignCrit) || assignCrit < 0 || assignCrit > 100) {
      return { error: 'Assignment Completion High Risk cutoff must be between 0% and 100%.' };
    }
    if (isNaN(assignLow) || assignLow < 0 || assignLow > 100) {
      return { error: 'Assignment Completion Low Risk benchmark must be between 0% and 100%.' };
    }
    if (assignCrit >= assignLow) {
      return { error: 'Assignment Completion High Risk cutoff must be lower than the Low Risk benchmark.' };
    }

    return {
      payload: {
        ATTENDANCE_DETENTION_MIN: attCrit,
        ADMIN_ATTENDANCE_MIN: attLow,
        BACKLOGS_LOW_MAX: backlogsLow,
        BACKLOGS_PROMOTION_MAX: backlogsMed,
        CGPA_CRITICAL_MIN: cgpaCrit,
        CGPA_MAINTAIN_MAX: cgpaLow,
        TEST_SCORE_CRITICAL_MIN: testCrit,
        TEST_SCORE_BENCHMARK_MIN: testLow,
        ASSIGNMENT_CRITICAL_MIN: assignCrit,
        ASSIGNMENT_BENCHMARK_MIN: assignLow,
      },
    };
  };

  const handleSave = (e) => {
    e.preventDefault();
    const { error, payload } = validateAndBuildPayload();
    if (error) {
      setErrorMsg(error);
      return;
    }

    const saved = saveThresholds(payload);
    setValues(saved);
    setErrorMsg(null);
    setSuccessMsg('Criteria breakdown thresholds saved! Cohort statistics, filters, and recommendations updated.');
    setTimeout(() => {
      setSuccessMsg(null);
    }, 4000);
  };

  const handleReset = () => {
    const def = resetThresholds();
    setValues(def);
    setErrorMsg(null);
    setSuccessMsg('Criteria thresholds reset to default institutional benchmarks.');
    setTimeout(() => {
      setSuccessMsg(null);
    }, 4000);
  };

  const formatNum = (val, fallback) => (val === '' || val === null || val === undefined || isNaN(Number(val)) ? fallback : Number(val));

  const attCrit = formatNum(values.ATTENDANCE_DETENTION_MIN, DEFAULT_THRESHOLDS.ATTENDANCE_DETENTION_MIN);
  const attLow = formatNum(values.ADMIN_ATTENDANCE_MIN, DEFAULT_THRESHOLDS.ADMIN_ATTENDANCE_MIN);
  const cgpaCrit = formatNum(values.CGPA_CRITICAL_MIN, DEFAULT_THRESHOLDS.CGPA_CRITICAL_MIN);
  const cgpaLow = formatNum(values.CGPA_MAINTAIN_MAX, DEFAULT_THRESHOLDS.CGPA_MAINTAIN_MAX);
  const backlogsLow = formatNum(values.BACKLOGS_LOW_MAX, DEFAULT_THRESHOLDS.BACKLOGS_LOW_MAX);
  const backlogsMed = formatNum(values.BACKLOGS_PROMOTION_MAX, DEFAULT_THRESHOLDS.BACKLOGS_PROMOTION_MAX);
  const testCrit = formatNum(values.TEST_SCORE_CRITICAL_MIN, DEFAULT_THRESHOLDS.TEST_SCORE_CRITICAL_MIN);
  const testLow = formatNum(values.TEST_SCORE_BENCHMARK_MIN, DEFAULT_THRESHOLDS.TEST_SCORE_BENCHMARK_MIN);
  const assignCrit = formatNum(values.ASSIGNMENT_CRITICAL_MIN, DEFAULT_THRESHOLDS.ASSIGNMENT_CRITICAL_MIN);
  const assignLow = formatNum(values.ASSIGNMENT_BENCHMARK_MIN, DEFAULT_THRESHOLDS.ASSIGNMENT_BENCHMARK_MIN);

  const backlogLowLabel = backlogsLow === 0 ? '0' : `≤ ${backlogsLow}`;
  const backlogMedLabel = backlogsLow + 1 === backlogsMed
    ? `${backlogsMed}`
    : `${backlogsLow + 1} – ${backlogsMed}`;

  return (
    <div className="standard-modal-overlay" onClick={onClose}>
      <div className="standard-modal-box threshold-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="standard-modal-header">
          <div className="modal-title-with-icon">
            <Sliders size={18} className="modal-header-icon" />
            <h3 className="modal-title">Adjust Criteria Breakdown &amp; Risk Thresholds</h3>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSave} className="standard-modal-body">
          <p className="threshold-intro-text">
            Customize the Low, Medium, and High Risk cutoffs for each academic criterion.
            Changes immediately update the Criteria Breakdown distribution, cohort KPIs, student filters, and recommendations.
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
            {/* Group 1: Attendance */}
            <div className="threshold-group-card">
              <div className="threshold-group-header">
                <h4 className="threshold-group-title">1. Attendance Distribution (%)</h4>
                <div className="threshold-tier-preview">
                  <span className="tier-pill-low">Low: ≥ {attLow}%</span>
                  <span className="tier-pill-med">Med: {attCrit}% – {attLow}%</span>
                  <span className="tier-pill-high">High: &lt; {attCrit}%</span>
                </div>
              </div>

              <div className="threshold-input-row">
                <div className="threshold-label-wrap">
                  <label htmlFor="ADMIN_ATTENDANCE_MIN" className="threshold-input-label">
                    Low Risk Minimum Benchmark
                  </label>
                  <span className="threshold-input-desc">
                    Default {DEFAULT_THRESHOLDS.ADMIN_ATTENDANCE_MIN}%. Attendance at or above this is Low Risk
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
                  <label htmlFor="ATTENDANCE_DETENTION_MIN" className="threshold-input-label">
                    High Risk Cutoff (Below = High Risk)
                  </label>
                  <span className="threshold-input-desc">
                    Default {DEFAULT_THRESHOLDS.ATTENDANCE_DETENTION_MIN}%. Attendance below this is High Risk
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
            </div>

            {/* Group 2: CGPA */}
            <div className="threshold-group-card">
              <div className="threshold-group-header">
                <h4 className="threshold-group-title">2. Cumulative CGPA (/ 10.0)</h4>
                <div className="threshold-tier-preview">
                  <span className="tier-pill-low">Low: ≥ {cgpaLow.toFixed(1)}</span>
                  <span className="tier-pill-med">Med: {cgpaCrit.toFixed(1)} – {cgpaLow.toFixed(1)}</span>
                  <span className="tier-pill-high">High: &lt; {cgpaCrit.toFixed(1)}</span>
                </div>
              </div>

              <div className="threshold-input-row">
                <div className="threshold-label-wrap">
                  <label htmlFor="CGPA_MAINTAIN_MAX" className="threshold-input-label">
                    Low Risk Minimum CGPA
                  </label>
                  <span className="threshold-input-desc">
                    Default {DEFAULT_THRESHOLDS.CGPA_MAINTAIN_MAX.toFixed(1)}. CGPA at or above this (with clear backlogs) is Low Risk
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

              <div className="threshold-input-row">
                <div className="threshold-label-wrap">
                  <label htmlFor="CGPA_CRITICAL_MIN" className="threshold-input-label">
                    High Risk CGPA Cutoff (Below = High Risk)
                  </label>
                  <span className="threshold-input-desc">
                    Default {DEFAULT_THRESHOLDS.CGPA_CRITICAL_MIN.toFixed(1)}. CGPA below this is High Risk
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
            </div>

            {/* Group 3: Backlogs */}
            <div className="threshold-group-card">
              <div className="threshold-group-header">
                <h4 className="threshold-group-title">3. Active Backlogs (Courses)</h4>
                <div className="threshold-tier-preview">
                  <span className="tier-pill-low">Low: {backlogLowLabel}</span>
                  <span className="tier-pill-med">Med: {backlogMedLabel}</span>
                  <span className="tier-pill-high">High: ≥ {backlogsMed + 1}</span>
                </div>
              </div>

              <div className="threshold-input-row">
                <div className="threshold-label-wrap">
                  <label htmlFor="BACKLOGS_LOW_MAX" className="threshold-input-label">
                    Low Risk Maximum Backlogs
                  </label>
                  <span className="threshold-input-desc">
                    Default {DEFAULT_THRESHOLDS.BACKLOGS_LOW_MAX}. Backlogs up to this count remain Low Risk
                  </span>
                </div>
                <div className="threshold-field-box">
                  <input
                    id="BACKLOGS_LOW_MAX"
                    type="number"
                    min="0"
                    max="20"
                    step="1"
                    className="threshold-num-input"
                    value={values.BACKLOGS_LOW_MAX}
                    onChange={(e) => handleChange('BACKLOGS_LOW_MAX', e.target.value)}
                    required
                  />
                  <span className="unit-suffix">courses</span>
                </div>
              </div>

              <div className="threshold-input-row">
                <div className="threshold-label-wrap">
                  <label htmlFor="BACKLOGS_PROMOTION_MAX" className="threshold-input-label">
                    Medium Risk Maximum Backlogs (Above = High Risk)
                  </label>
                  <span className="threshold-input-desc">
                    Default {DEFAULT_THRESHOLDS.BACKLOGS_PROMOTION_MAX}. Exceeding this count triggers High Risk
                  </span>
                </div>
                <div className="threshold-field-box">
                  <input
                    id="BACKLOGS_PROMOTION_MAX"
                    type="number"
                    min="1"
                    max="20"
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

            {/* Group 4: Test Scores */}
            <div className="threshold-group-card">
              <div className="threshold-group-header">
                <h4 className="threshold-group-title">4. Examination &amp; Average Test Scores (%)</h4>
                <div className="threshold-tier-preview">
                  <span className="tier-pill-low">Low: ≥ {testLow}%</span>
                  <span className="tier-pill-med">Med: {testCrit}% – {testLow}%</span>
                  <span className="tier-pill-high">High: &lt; {testCrit}%</span>
                </div>
              </div>

              <div className="threshold-input-row">
                <div className="threshold-label-wrap">
                  <label htmlFor="TEST_SCORE_BENCHMARK_MIN" className="threshold-input-label">
                    Low Risk Minimum Test Score
                  </label>
                  <span className="threshold-input-desc">
                    Default {DEFAULT_THRESHOLDS.TEST_SCORE_BENCHMARK_MIN}%. Average test score at or above this is Low Risk
                  </span>
                </div>
                <div className="threshold-field-box">
                  <input
                    id="TEST_SCORE_BENCHMARK_MIN"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    className="threshold-num-input"
                    value={values.TEST_SCORE_BENCHMARK_MIN}
                    onChange={(e) => handleChange('TEST_SCORE_BENCHMARK_MIN', e.target.value)}
                    required
                  />
                  <span className="unit-suffix">%</span>
                </div>
              </div>

              <div className="threshold-input-row">
                <div className="threshold-label-wrap">
                  <label htmlFor="TEST_SCORE_CRITICAL_MIN" className="threshold-input-label">
                    High Risk Cutoff (Below = High Risk)
                  </label>
                  <span className="threshold-input-desc">
                    Default {DEFAULT_THRESHOLDS.TEST_SCORE_CRITICAL_MIN}%. Average test score below this is High Risk
                  </span>
                </div>
                <div className="threshold-field-box">
                  <input
                    id="TEST_SCORE_CRITICAL_MIN"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    className="threshold-num-input"
                    value={values.TEST_SCORE_CRITICAL_MIN}
                    onChange={(e) => handleChange('TEST_SCORE_CRITICAL_MIN', e.target.value)}
                    required
                  />
                  <span className="unit-suffix">%</span>
                </div>
              </div>
            </div>

            {/* Group 5: Assignment Completion */}
            <div className="threshold-group-card">
              <div className="threshold-group-header">
                <h4 className="threshold-group-title">5. Assignment Completion Rate (%)</h4>
                <div className="threshold-tier-preview">
                  <span className="tier-pill-low">Low: ≥ {assignLow}%</span>
                  <span className="tier-pill-med">Med: {assignCrit}% – {assignLow}%</span>
                  <span className="tier-pill-high">High: &lt; {assignCrit}%</span>
                </div>
              </div>

              <div className="threshold-input-row">
                <div className="threshold-label-wrap">
                  <label htmlFor="ASSIGNMENT_BENCHMARK_MIN" className="threshold-input-label">
                    Low Risk Minimum Completion Rate
                  </label>
                  <span className="threshold-input-desc">
                    Default {DEFAULT_THRESHOLDS.ASSIGNMENT_BENCHMARK_MIN}%. Assignment completion at or above this is Low Risk
                  </span>
                </div>
                <div className="threshold-field-box">
                  <input
                    id="ASSIGNMENT_BENCHMARK_MIN"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    className="threshold-num-input"
                    value={values.ASSIGNMENT_BENCHMARK_MIN}
                    onChange={(e) => handleChange('ASSIGNMENT_BENCHMARK_MIN', e.target.value)}
                    required
                  />
                  <span className="unit-suffix">%</span>
                </div>
              </div>

              <div className="threshold-input-row">
                <div className="threshold-label-wrap">
                  <label htmlFor="ASSIGNMENT_CRITICAL_MIN" className="threshold-input-label">
                    High Risk Cutoff (Below = High Risk)
                  </label>
                  <span className="threshold-input-desc">
                    Default {DEFAULT_THRESHOLDS.ASSIGNMENT_CRITICAL_MIN}%. Assignment completion below this is High Risk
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
              title="Reset all criteria values to institutional defaults"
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
                <span>Save Criteria</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
