import React from 'react';

export default function RiskBadge({
  risk,
  size = 'md',
}) {
  const normalized = (risk || '').toLowerCase();

  let label = 'NOT EVALUATED';
  let badgeClass = 'badge-unknown';

  if (normalized === 'low') {
    label = 'LOW RISK';
    badgeClass = 'badge-low';
  } else if (normalized === 'medium') {
    label = 'MEDIUM RISK';
    badgeClass = 'badge-medium';
  } else if (normalized === 'high') {
    label = 'HIGH RISK';
    badgeClass = 'badge-high';
  }

  return (
    <span className={`academic-risk-badge ${badgeClass} badge-${size}`}>
      {label}
    </span>
  );
}
