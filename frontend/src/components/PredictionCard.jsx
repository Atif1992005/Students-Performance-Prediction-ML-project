import React, { useState, useEffect } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle, Info, Sliders } from 'lucide-react';
import RiskBadge from './RiskBadge';
import { loadThresholds, evaluateAcademicReasons } from '../utils/thresholdConfig';

export default function PredictionCard({
  prediction,
  studentId,
  studentData,
  onOpenSettings,
}) {
  const [thresholds, setThresholds] = useState(() => loadThresholds());

  useEffect(() => {
    const handleThresholdsUpdated = (e) => {
      if (e.detail) {
        setThresholds(e.detail);
      } else {
        setThresholds(loadThresholds());
      }
    };
    window.addEventListener('academic-thresholds-updated', handleThresholdsUpdated);
    return () => {
      window.removeEventListener('academic-thresholds-updated', handleThresholdsUpdated);
    };
  }, []);

  if (!prediction) return null;

  const {
    Academic_Risk: primaryRisk,
    probabilities = {},
    model: primaryModel = 'Logistic Regression',
  } = prediction;

  const normalized = (primaryRisk || '').toLowerCase();

  const handleOpenConfig = () => {
    if (onOpenSettings) {
      onOpenSettings();
    } else {
      window.dispatchEvent(new CustomEvent('open-threshold-settings'));
    }
  };

  // Extract percentage corresponding to current predicted risk only (1 decimal place)
  let pct = null;
  let formattedPct = null;
  if (primaryRisk && probabilities) {
    const capKey = primaryRisk.charAt(0).toUpperCase() + primaryRisk.slice(1).toLowerCase();
    const probVal =
      probabilities[capKey] ??
      probabilities[primaryRisk] ??
      probabilities[normalized] ??
      probabilities[primaryRisk.toUpperCase()];
    if (probVal !== undefined && probVal !== null && !isNaN(probVal)) {
      const num = Number(probVal);
      const rawPct = num <= 1 ? num * 100 : num;
      const clamped = Math.min(Math.max(rawPct, 0), 100);
      pct = clamped;
      if (num < 1.0 && clamped >= 99.95) {
        formattedPct = '99.9';
      } else if (clamped >= 100) {
        formattedPct = '100.0';
      } else {
        formattedPct = clamped.toFixed(1);
      }
    }
  }

  // Circular gauge circumference: 2 * Math.PI * 27 = 169.65
  const circumference = 169.65;
  const strokeOffset = pct !== null ? circumference * (1 - pct / 100) : 0;

  // Evaluate reasons using configurable thresholds
  const evaluations = studentData ? evaluateAcademicReasons(studentData, thresholds) : [];
  const criticalCount = evaluations.filter((e) => e.status === 'critical').length;
  const warningCount = evaluations.filter((e) => e.status === 'warning').length;

  return (
    <div className={`academic-prediction-box prediction-border-${normalized}`}>
      {/* Box Header */}
      <div className="prediction-box-header">
        <div>
          <h3 className="prediction-box-title">
            Prediction Output: {studentId ? `Student #${studentId}` : 'Ad-hoc Evaluation'}
          </h3>
          <span className="model-name-tag">Classifier: {primaryModel}</span>
        </div>
        <div className="prediction-header-badge">
          <RiskBadge risk={primaryRisk} probabilities={probabilities} size="lg" showIndicator={false} />
        </div>
      </div>

      {/* Prominent Visual Prediction & Confidence Panel */}
      {pct !== null && (
        <div className={`prediction-visual-banner banner-${normalized}`}>
          <div className="visual-banner-left">
            <span className="visual-risk-label">PREDICTED ACADEMIC RISK</span>
            <div className="visual-risk-title-row">
              <strong className={`visual-risk-text text-${normalized}`}>
                {primaryRisk?.toUpperCase()} RISK
              </strong>
              <span className="visual-dash-sep">&mdash;</span>
              <span className={`visual-confidence-badge badge-fill-${normalized}`}>
                {formattedPct}% Confidence
              </span>
            </div>
            <p className="visual-risk-desc">
              {normalized === 'high'
                ? 'High probability of course failure or semester backlog accumulation.'
                : normalized === 'medium'
                ? 'Moderate academic risk identified in semester examinations or attendance.'
                : 'Good academic standing with healthy assessment scores and progression.'}
            </p>
          </div>

          <div className="visual-banner-right">
            {/* Large Circular Percentage Meter */}
            <div className="circular-meter-container" title={`Model Prediction Confidence: ${formattedPct}%`}>
              <svg width="68" height="68" viewBox="0 0 68 68" className="large-circle-svg" aria-hidden="true">
                <circle cx="34" cy="34" r="27" className="large-circle-track" strokeWidth="6" />
                <circle
                  cx="34"
                  cy="34"
                  r="27"
                  className={`large-circle-fill stroke-${normalized}`}
                  strokeWidth="6"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  transform="rotate(-90 34 34)"
                />
                <text
                  x="34"
                  y="34"
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={`large-circle-text text-${normalized}`}
                >
                  {formattedPct}%
                </text>
              </svg>
              <span className="circular-caption">Confidence</span>
            </div>

            {/* Prominent Wide Progress Bar */}
            <div className="wide-bar-container">
              <div className="wide-bar-meta">
                <span className="bar-meta-title">Confidence Scale</span>
                <strong className="bar-meta-value">{formattedPct}% / 100%</strong>
              </div>
              <div className="wide-bar-track">
                <div
                  className={`wide-bar-fill fill-${normalized}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="wide-bar-ticks">
                <span>0%</span>
                <span>50%</span>
                <span>100%</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Configurable Reasons & Recommendations Section */}
      {evaluations && evaluations.length > 0 && (
        <div className="reasons-recommendations-section">
          <div className="reasons-header-row">
            <div>
              <h4 className="reasons-section-title">
                Reasons &amp; Academic Recommendations
              </h4>
              <p className="reasons-section-subtitle">
                Based on active policy thresholds (Min Attendance: <strong>{thresholds.ADMIN_ATTENDANCE_MIN}%</strong>, Max Backlogs: <strong>{thresholds.BACKLOGS_PROMOTION_MAX}</strong>, Detention Cutoff: <strong>&lt;{thresholds.ATTENDANCE_DETENTION_MIN}%</strong>)
              </p>
            </div>
            <button
              type="button"
              className="btn-std btn-threshold-settings"
              onClick={handleOpenConfig}
              title="Configure institutional evaluation thresholds"
            >
              <Sliders size={13} />
              <span>Policy Config</span>
            </button>
          </div>

          {(criticalCount > 0 || warningCount > 0) && (
            <div className={`reasons-alert-banner ${criticalCount > 0 ? 'banner-critical' : 'banner-warning'}`}>
              <strong>Audit Flag: </strong>
              {criticalCount > 0
                ? `${criticalCount} critical alert(s) detected requiring immediate departmental intervention.`
                : `${warningCount} academic warning(s) detected that require student follow-up.`}
            </div>
          )}

          <div className="reasons-list">
            {evaluations.map((item, idx) => {
              const statusClass = `reason-status-${item.status}`;
              return (
                <div key={idx} className={`reason-item-box ${statusClass}`}>
                  <div className="reason-item-header">
                    <div className="reason-category-info">
                      <strong className="reason-category-name">{item.category}</strong>
                      <span className="reason-metric-badge">{item.metric}</span>
                    </div>
                    <span className={`reason-status-tag tag-${item.status}`}>
                      {item.status === 'critical' && <AlertCircle size={13} />}
                      {item.status === 'warning' && <AlertTriangle size={13} />}
                      {item.status === 'good' && <CheckCircle size={13} />}
                      {item.status === 'neutral' && <Info size={13} />}
                      <span>{item.statusLabel}</span>
                    </span>
                  </div>

                  <div className="reason-body-text">
                    <div className="reason-text-line">
                      <span className="reason-label">Key Reason:</span>{' '}
                      <span className="reason-content">{item.reason}</span>
                    </div>
                    <div className="recommendation-text-line">
                      <span className="recommendation-label">Recommendation:</span>{' '}
                      <span className="recommendation-content">{item.recommendation}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
