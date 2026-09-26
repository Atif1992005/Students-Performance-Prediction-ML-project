import React from 'react';

export default function RiskBadge({
  risk,
  probability,
  probabilities,
  size = 'md',
  showIndicator = true,
}) {
  const normalized = (risk || '').toLowerCase();

  let label = 'NOT EVALUATED';
  let badgeClass = 'badge-unknown';

  if (normalized === 'low') {
    label = 'LOW';
    badgeClass = 'badge-low';
  } else if (normalized === 'medium') {
    label = 'MEDIUM';
    badgeClass = 'badge-medium';
  } else if (normalized === 'high') {
    label = 'HIGH';
    badgeClass = 'badge-high';
  }

  // Extract percentage corresponding to current predicted risk only (1 decimal place)
  let percentStr = '';
  let pct = null;
  let formattedPct = null;
  let probVal = probability;

  if (probVal === undefined && probabilities && risk) {
    const capKey = risk.charAt(0).toUpperCase() + risk.slice(1).toLowerCase();
    probVal =
      probabilities[capKey] ??
      probabilities[risk] ??
      probabilities[normalized] ??
      probabilities[risk.toUpperCase()];
  }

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
    percentStr = ` \u2014 ${formattedPct}%`;
  }

  const displayText =
    label === 'NOT EVALUATED'
      ? 'NOT EVALUATED'
      : percentStr
      ? `${label}${percentStr}`
      : `${label} RISK`;

  const badgeEl = (
    <span className={`academic-risk-badge ${badgeClass} badge-${size}`}>
      {displayText}
    </span>
  );

  if (!showIndicator || pct === null) {
    return badgeEl;
  }

  // Larger circular indicator dimensions based on size
  const radius = size === 'sm' ? 9 : size === 'lg' ? 16 : 12;
  const stroke = size === 'sm' ? 2.5 : size === 'lg' ? 3.5 : 3;
  const boxSize = Math.ceil((radius + stroke) * 2);
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - pct / 100);

  return (
    <span className={`risk-badge-group group-${size}`} title={`Model Prediction Confidence: ${formattedPct}%`}>
      {badgeEl}
      <span className="risk-mini-meter" aria-label={`Confidence ${formattedPct}%`}>
        {/* Circular Percentage Ring */}
        <svg
          width={boxSize}
          height={boxSize}
          className="risk-circle-svg"
          aria-hidden="true"
        >
          <circle
            cx={boxSize / 2}
            cy={boxSize / 2}
            r={radius}
            className="risk-circle-track"
            strokeWidth={stroke}
          />
          <circle
            cx={boxSize / 2}
            cy={boxSize / 2}
            r={radius}
            className={`risk-circle-fill stroke-${normalized}`}
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${boxSize / 2} ${boxSize / 2})`}
          />
          {size === 'lg' && (
            <text
              x={boxSize / 2}
              y={boxSize / 2}
              textAnchor="middle"
              dominantBaseline="central"
              className={`risk-circle-text text-${normalized}`}
            >
              {formattedPct}%
            </text>
          )}
        </svg>

        {/* Compact Progress Bar */}
        <span className="risk-bar-track">
          <span
            className={`risk-bar-fill fill-${normalized}`}
            style={{ width: `${pct}%` }}
          />
        </span>
      </span>
    </span>
  );
}
