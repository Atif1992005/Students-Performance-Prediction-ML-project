import React, { useState, useEffect } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import RiskBadge from './RiskBadge';
import { loadThresholds, evaluateAcademicReasons, hasCustomThresholds } from '../utils/thresholdConfig';
import { resolveStudentRisk } from '../utils/featureConfig';

export default function PredictionCard({
  prediction,
  studentId,
  studentData,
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
    Academic_Risk: modelRisk,
    model: primaryModel = 'Logistic Regression',
  } = prediction;

  const customActive = hasCustomThresholds(thresholds);
  const primaryRisk = (studentData && customActive)
    ? resolveStudentRisk(studentData, prediction, thresholds)
    : modelRisk;
  const normalized = (primaryRisk || '').toLowerCase();

  // Evaluate reasons using active policy thresholds
  const evaluations = studentData ? evaluateAcademicReasons(studentData, thresholds) : [];
  const criticalCount = evaluations.filter((e) => e.status === 'critical').length;
  const warningCount = evaluations.filter((e) => e.status === 'warning').length;

  return (
    <div className={`academic-prediction-box prediction-border-${normalized}`}>
      {/* Box Header */}
      <div className="prediction-box-header">
        <div>
          <h3 className="prediction-box-title">
            Prediction Output: {studentId ? `Roll No. ${studentId}` : 'Ad-hoc Evaluation'}
          </h3>
          <span className="model-name-tag">
            Classifier: {primaryModel}{customActive ? ' (Custom Criteria Applied)' : ''}
          </span>
        </div>
        <div className="prediction-header-badge">
          <RiskBadge risk={primaryRisk} size="lg" />
        </div>
      </div>

      {/* Prominent Visual Prediction Panel */}
      {primaryRisk && (
        <div className={`prediction-visual-banner banner-${normalized}`}>
          <div className="visual-banner-left">
            <span className="visual-risk-label">PREDICTED ACADEMIC RISK</span>
            <div className="visual-risk-title-row">
              <strong className={`visual-risk-text text-${normalized}`}>
                {primaryRisk?.toUpperCase()} RISK
              </strong>
            </div>
            <p className="visual-risk-desc">
              {normalized === 'high'
                ? 'Your academic performance requires immediate attention. Focus on pending assignments, attendance, examination preparation, and backlogs. Seek guidance from your faculty to improve your academic progress.'
                : normalized === 'medium'
                ? 'Your academic performance needs some improvement. Focus on the areas highlighted below and work consistently to improve your results.'
                : 'Your overall academic performance is satisfactory. Maintain regular attendance, complete your coursework on time, and continue preparing well for examinations.'}
            </p>
          </div>
        </div>
      )}

      {/* Academic Recommendations Section */}
      {evaluations && evaluations.length > 0 && (
        <div className="reasons-recommendations-section">
          <div className="reasons-header-row">
            <div>
              <h4 className="reasons-section-title">
                Academic Recommendations
              </h4>
            </div>
          </div>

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
                      {item.status === 'critical' && <AlertCircle size={14} />}
                      {item.status === 'warning' && <AlertTriangle size={14} />}
                      {item.status === 'good' && <CheckCircle size={14} />}
                      {item.status === 'neutral' && <Info size={14} />}
                      <span>{item.statusLabel}</span>
                    </span>
                  </div>

                  <div className="reason-body-text">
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
