import React, { useState, useEffect } from 'react';
import {
  Users,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Award,
  FileText,
  BarChart2,
  Sparkles,
  RotateCw,
  RotateCcw,
  Sliders,
  GraduationCap,
  ChevronDown,
  ChevronUp,
  MessageSquare,
} from 'lucide-react';
import {
  categorizeAttendance,
  categorizeCGPA,
  categorizeBacklogs,
  categorizeAssignments,
  categorizeAvgTestScore,
  getStudentAvgTestScore,
  resolveStudentRisk,
} from '../utils/featureConfig';
import {
  loadThresholds,
  resetThresholds,
  hasCustomThresholds,
} from '../utils/thresholdConfig';
import ThresholdSettingsModal from './ThresholdSettingsModal';

export default function FacultyStatistics({
  students = [],
  predictions = {},
  activeFilter = 'ALL',
  onSelectFilter,
  onEvaluateAll,
  evaluatingAll = false,
  onOpenMessages,
}) {
  const [showDetailedBreakdown, setShowDetailedBreakdown] = useState(false);
  const [showCriteriaModal, setShowCriteriaModal] = useState(false);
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

  const totalStudents = students.length;

  if (totalStudents === 0) {
    return null;
  }

  const customActive = hasCustomThresholds(thresholds);

  const attCrit = thresholds.ATTENDANCE_DETENTION_MIN;
  const attLow = thresholds.ADMIN_ATTENDANCE_MIN;
  const cgpaCrit = thresholds.CGPA_CRITICAL_MIN;
  const cgpaLow = thresholds.CGPA_MAINTAIN_MAX;
  const backlogsLowMax = thresholds.BACKLOGS_LOW_MAX;
  const backlogsMedMax = thresholds.BACKLOGS_PROMOTION_MAX;
  const testCrit = thresholds.TEST_SCORE_CRITICAL_MIN;
  const testLow = thresholds.TEST_SCORE_BENCHMARK_MIN;
  const assignCrit = thresholds.ASSIGNMENT_CRITICAL_MIN;
  const assignLow = thresholds.ASSIGNMENT_BENCHMARK_MIN;

  const backlogLowLabel = backlogsLowMax === 0 ? '0' : `≤ ${backlogsLowMax}`;
  const backlogMedLabel = backlogsLowMax + 1 === backlogsMedMax
    ? `${backlogsMedMax}`
    : `${backlogsLowMax + 1}–${backlogsMedMax}`;

  // --- 1. Risk Evaluation Statistics ---
  let highRiskCount = 0;
  let mediumRiskCount = 0;
  let lowRiskCount = 0;
  let evaluatedCount = 0;

  students.forEach((s) => {
    const pred = predictions[s.id] || predictions[String(s.id)];
    const risk = resolveStudentRisk(s, pred, thresholds);
    evaluatedCount += 1;
    if (risk === 'High') highRiskCount += 1;
    else if (risk === 'Medium') mediumRiskCount += 1;
    else if (risk === 'Low') lowRiskCount += 1;
  });

  const pct = (count) => (totalStudents > 0 ? ((count / totalStudents) * 100).toFixed(1) : '0.0');

  // --- 2. Cohort Averages & Category Distributions ---
  let totalAttendance = 0;
  let attendanceHighRisk = 0;
  let attendanceMedRisk = 0;
  let attendanceLowRisk = 0;

  let totalBacklogs = 0;
  let studentsWithBacklogs = 0;
  let backlogsClean = 0;
  let backlogsModerate = 0;
  let backlogsCritical = 0;

  let validCgpaSum = 0;
  let validCgpaCount = 0;
  let cgpaWithheldCount = 0;
  let cgpaLowRisk = 0;
  let cgpaMedRisk = 0;
  let cgpaHighRisk = 0;

  let totalAvgTestScore = 0;
  let validTestScoreCount = 0;
  let testHighRisk = 0;
  let testMedRisk = 0;
  let testLowRisk = 0;

  let totalAssignments = 0;
  let assignHighRisk = 0;
  let assignMedRisk = 0;
  let assignLowRisk = 0;

  students.forEach((s) => {
    // Attendance
    const att = Number(s.Current_Semester_Attendance ?? 0);
    totalAttendance += att;
    const attCat = categorizeAttendance(att, thresholds);
    if (attCat === 'High') attendanceHighRisk += 1;
    else if (attCat === 'Medium') attendanceMedRisk += 1;
    else attendanceLowRisk += 1;

    // Backlogs & CGPA
    const b = Number(s.Backlogs ?? s.backlogs ?? 0);
    totalBacklogs += b;
    if (b > 0) studentsWithBacklogs += 1;
    const bCat = categorizeBacklogs(b, thresholds);
    if (bCat === 'High') backlogsCritical += 1;
    else if (bCat === 'Medium') backlogsModerate += 1;
    else backlogsClean += 1;

    const rawCgpa = s.CGPA ?? s.cgpa;
    const cgpaCat = categorizeCGPA(rawCgpa, b, thresholds);
    if (cgpaCat === 'High') cgpaHighRisk += 1;
    else if (cgpaCat === 'Medium') cgpaMedRisk += 1;
    else cgpaLowRisk += 1;

    if (b > 0 || rawCgpa == null) {
      cgpaWithheldCount += 1;
    } else {
      validCgpaSum += Number(rawCgpa);
      validCgpaCount += 1;
    }

    // Avg Test Score
    const testScore = getStudentAvgTestScore(s);
    if (testScore != null && !isNaN(testScore)) {
      totalAvgTestScore += testScore;
      validTestScoreCount += 1;
      const testCat = categorizeAvgTestScore(testScore, thresholds);
      if (testCat === 'High') testHighRisk += 1;
      else if (testCat === 'Medium') testMedRisk += 1;
      else testLowRisk += 1;
    }

    // Assignments
    const assign = Number(s.Assignment_Completion_Percent ?? 0);
    totalAssignments += assign;
    const assignCat = categorizeAssignments(assign, thresholds);
    if (assignCat === 'High') assignHighRisk += 1;
    else if (assignCat === 'Medium') assignMedRisk += 1;
    else assignLowRisk += 1;
  });

  const avgAttendance = (totalAttendance / totalStudents).toFixed(1);
  const avgTestScore = validTestScoreCount > 0 ? (totalAvgTestScore / validTestScoreCount).toFixed(1) : 'N/A';
  const avgCgpa = validCgpaCount > 0 ? (validCgpaSum / validCgpaCount).toFixed(2) : 'N/A';

  const isMidActive = activeFilter === 'MEDIUM_RISK' || activeFilter === 'MID_RISK';

  return (
    <div className="faculty-stats-container">
      {/* Statistics Header Toolbar */}
      <div className="faculty-stats-header">
        <div className="faculty-stats-titles">
          <div className="faculty-stats-title-row">
            <BarChart2 size={20} className="stats-header-icon" />
            <span className="faculty-dashboard-pill">FACULTY DASH BOARD</span>
            <h3 className="faculty-stats-title">FACULTY DASH BOARD &mdash; Overall Student Cohort Statistics</h3>
            <span className="stats-cohort-pill">{totalStudents} Total Records</span>
          </div>
        </div>

        <div className="faculty-stats-actions">
          {onEvaluateAll && (
            <button
              type="button"
              className="btn-std btn-primary btn-sm stats-action-btn"
              onClick={onEvaluateAll}
              disabled={evaluatingAll}
              title="Run Supervised ML risk classification model for all students"
            >
              {evaluatingAll ? (
                <>
                  <RotateCw size={13} className="spin" />
                  <span>Evaluating Cohort...</span>
                </>
              ) : (
                <>
                  <Sparkles size={13} />
                  <span>Re-evaluate All Risk</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            className={`btn-std btn-secondary btn-sm stats-action-btn ${customActive ? 'btn-criteria-custom' : ''}`}
            onClick={() => setShowCriteriaModal(true)}
            title="Adjust Low, Medium, and High Risk threshold cutoffs for Criteria Breakdown"
          >
            <Sliders size={13} />
            <span>Adjust Criteria</span>
            {customActive && <span className="criteria-custom-dot" title="Custom criteria active">Custom</span>}
          </button>

          <button
            type="button"
            className="btn-std btn-secondary btn-sm stats-action-btn"
            onClick={() => setShowDetailedBreakdown((prev) => !prev)}
            title="Toggle detailed distribution criteria breakdown"
          >
            {showDetailedBreakdown ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            <span>{showDetailedBreakdown ? 'Hide Breakdown' : 'Criteria Breakdown'}</span>
          </button>

          {onOpenMessages && (
            <button
              type="button"
              className="btn-std btn-secondary btn-sm stats-action-btn"
              onClick={onOpenMessages}
              title="Send targeted notices to specific risk or criteria groups"
            >
              <MessageSquare size={13} />
              <span>Message Group</span>
            </button>
          )}
        </div>
      </div>

      {/* Top Key Performance Indicators Grid */}
      <div className="faculty-kpi-grid">
        {/* KPI 1: Total Enrolled */}
        <div
          className={`faculty-kpi-card ${activeFilter === 'ALL' ? 'kpi-card-active' : ''}`}
          onClick={() => onSelectFilter && onSelectFilter('ALL')}
          title="Click to view all enrolled students"
        >
          <div className="faculty-kpi-top">
            <span className="faculty-kpi-label">Total Enrolled</span>
            <Users size={16} className="kpi-icon-blue" />
          </div>
          <div className="faculty-kpi-value-row">
            <strong className="faculty-kpi-value">{totalStudents}</strong>
            <span className="faculty-kpi-sub">students</span>
          </div>
          <div className="faculty-kpi-footer">
            <span className="kpi-filter-hint">
              {activeFilter === 'ALL' ? '● Active Filter' : 'Click to show all'}
            </span>
          </div>
        </div>

        {/* KPI 2: High Risk Alert */}
        <div
          className={`faculty-kpi-card kpi-card-danger ${activeFilter === 'HIGH_RISK' ? 'kpi-card-active' : ''}`}
          onClick={() => onSelectFilter && onSelectFilter('HIGH_RISK')}
          title="Click to filter High Risk students"
        >
          <div className="faculty-kpi-top">
            <span className="faculty-kpi-label text-danger">High Risk</span>
            <AlertCircle size={16} className="kpi-icon-danger" />
          </div>
          <div className="faculty-kpi-value-row">
            <strong className="faculty-kpi-value text-danger">{highRiskCount}</strong>
            <span className="faculty-kpi-badge badge-high">{pct(highRiskCount)}%</span>
          </div>
          <div className="faculty-kpi-footer">
            <span className="faculty-kpi-note text-danger">
              {highRiskCount > 0 ? `${highRiskCount} critical records` : 'No high risk records'}
            </span>
          </div>
        </div>

        {/* KPI 3: Medium / Mid Risk Warning */}
        <div
          className={`faculty-kpi-card kpi-card-warning ${isMidActive ? 'kpi-card-active' : ''}`}
          onClick={() => onSelectFilter && onSelectFilter('MEDIUM_RISK')}
          title="Click to filter Medium Risk students"
        >
          <div className="faculty-kpi-top">
            <span className="faculty-kpi-label text-warning">Medium Risk</span>
            <AlertTriangle size={16} className="kpi-icon-warning" />
          </div>
          <div className="faculty-kpi-value-row">
            <strong className="faculty-kpi-value text-warning">{mediumRiskCount}</strong>
            <span className="faculty-kpi-badge badge-medium">{pct(mediumRiskCount)}%</span>
          </div>
          <div className="faculty-kpi-footer">
            <span className="faculty-kpi-note text-warning">
              {mediumRiskCount > 0 ? `${mediumRiskCount} moderate records` : 'No medium risk records'}
            </span>
          </div>
        </div>

        {/* KPI 4: Low Risk Safe */}
        <div
          className={`faculty-kpi-card kpi-card-success ${activeFilter === 'LOW_RISK' ? 'kpi-card-active' : ''}`}
          onClick={() => onSelectFilter && onSelectFilter('LOW_RISK')}
          title="Click to filter Low Risk students"
        >
          <div className="faculty-kpi-top">
            <span className="faculty-kpi-label text-success">Low Risk</span>
            <CheckCircle2 size={16} className="kpi-icon-success" />
          </div>
          <div className="faculty-kpi-value-row">
            <strong className="faculty-kpi-value text-success">{lowRiskCount}</strong>
            <span className="faculty-kpi-badge badge-low">{pct(lowRiskCount)}%</span>
          </div>
          <div className="faculty-kpi-footer">
            <span className="faculty-kpi-note text-success">
              {lowRiskCount > 0 ? `${lowRiskCount} safe progression` : 'No low risk records'}
            </span>
          </div>
        </div>

        {/* KPI 5: Cohort Avg Attendance */}
        <div
          className={`faculty-kpi-card ${activeFilter === 'ATTENDANCE_DEFICIT' ? 'kpi-card-active' : ''}`}
          onClick={() => onSelectFilter && onSelectFilter('ATTENDANCE_DEFICIT')}
          title={`Click to filter students with Attendance < ${attCrit}%`}
        >
          <div className="faculty-kpi-top">
            <span className="faculty-kpi-label">Avg Attendance</span>
            <Calendar size={16} className={Number(avgAttendance) < attLow ? 'kpi-icon-warning' : 'kpi-icon-blue'} />
          </div>
          <div className="faculty-kpi-value-row">
            <strong className={`faculty-kpi-value ${Number(avgAttendance) < attCrit ? 'text-danger' : ''}`}>
              {avgAttendance}%
            </strong>
          </div>
          <div className="faculty-kpi-footer">
            <span className={attendanceHighRisk > 0 ? 'faculty-kpi-note text-danger' : 'faculty-kpi-note'}>
              {attendanceHighRisk > 0 ? `${attendanceHighRisk} students < ${attCrit}%` : `All ≥ ${attCrit}%`}
            </span>
          </div>
        </div>

        {/* KPI 6: Active Backlogs Burden */}
        <div
          className={`faculty-kpi-card ${activeFilter === 'BACKLOGS' ? 'kpi-card-active' : ''}`}
          onClick={() => onSelectFilter && onSelectFilter('BACKLOGS')}
          title="Click to filter students with active backlogs"
        >
          <div className="faculty-kpi-top">
            <span className="faculty-kpi-label">Active Backlogs</span>
            <FileText size={16} className={studentsWithBacklogs > 0 ? 'kpi-icon-warning' : 'kpi-icon-blue'} />
          </div>
          <div className="faculty-kpi-value-row">
            <strong className={`faculty-kpi-value ${studentsWithBacklogs > 0 ? 'text-warning' : ''}`}>
              {studentsWithBacklogs}
            </strong>
            <span className="faculty-kpi-sub">students ({totalBacklogs} total)</span>
          </div>
          <div className="faculty-kpi-footer">
            <span className={backlogsCritical > 0 ? 'faculty-kpi-note text-danger' : 'faculty-kpi-note'}>
              {backlogsCritical > 0 ? `${backlogsCritical} students with ≥${backlogsMedMax + 1} backlogs` : 'No critical backlog count'}
            </span>
          </div>
        </div>

        {/* KPI 7: Cohort Avg Test Score */}
        <div
          className={`faculty-kpi-card ${activeFilter === 'TEST_DEFICIT' ? 'kpi-card-active' : ''}`}
          onClick={() => onSelectFilter && onSelectFilter('TEST_DEFICIT')}
          title={`Click to filter students with Test Score < ${testCrit}%`}
        >
          <div className="faculty-kpi-top">
            <span className="faculty-kpi-label">Avg Test Score</span>
            <Award size={16} className="kpi-icon-blue" />
          </div>
          <div className="faculty-kpi-value-row">
            <strong className="faculty-kpi-value">{avgTestScore}%</strong>
          </div>
          <div className="faculty-kpi-footer">
            <span className={testHighRisk > 0 ? 'faculty-kpi-note text-danger' : 'faculty-kpi-note'}>
              {testHighRisk > 0 ? `${testHighRisk} students < ${testCrit}%` : `All ≥ ${testCrit}%`}
            </span>
          </div>
        </div>

        {/* KPI 8: Cohort Avg CGPA */}
        <div className="faculty-kpi-card">
          <div className="faculty-kpi-top">
            <span className="faculty-kpi-label">Avg CGPA</span>
            <Award size={16} className="kpi-icon-blue" />
          </div>
          <div className="faculty-kpi-value-row">
            <strong className="faculty-kpi-value">{avgCgpa}</strong>
            <span className="faculty-kpi-sub">/ 10.0</span>
          </div>
          <div className="faculty-kpi-footer">
            <span className="faculty-kpi-note">
              {cgpaWithheldCount > 0 ? `${cgpaWithheldCount} withheld due to backlogs` : 'All CGPAs cleared'}
            </span>
          </div>
        </div>
      </div>

      {/* Visual Risk Distribution Bar */}
      <div className="stats-progress-card">
        <div className="stats-progress-header">
          <span className="stats-progress-title">
            Cohort Academic Risk Distribution Breakdown
            {customActive && <span className="criteria-inline-badge">Custom Criteria</span>}
          </span>
          <span className="stats-progress-sub">
            Evaluated: {evaluatedCount} / {totalStudents} students ({pct(evaluatedCount)}%)
          </span>
        </div>

        <div className="stats-stacked-bar">
          {highRiskCount > 0 && (
            <div
              className="stacked-bar-segment segment-high"
              style={{ width: `${(highRiskCount / totalStudents) * 100}%` }}
              title={`High Risk: ${highRiskCount} students (${pct(highRiskCount)}%)`}
            />
          )}
          {mediumRiskCount > 0 && (
            <div
              className="stacked-bar-segment segment-medium"
              style={{ width: `${(mediumRiskCount / totalStudents) * 100}%` }}
              title={`Medium Risk: ${mediumRiskCount} students (${pct(mediumRiskCount)}%)`}
            />
          )}
          {lowRiskCount > 0 && (
            <div
              className="stacked-bar-segment segment-low"
              style={{ width: `${(lowRiskCount / totalStudents) * 100}%` }}
              title={`Low Risk: ${lowRiskCount} students (${pct(lowRiskCount)}%)`}
            />
          )}
        </div>

        <div className="stats-bar-legend">
          <div
            className={`legend-item ${activeFilter === 'HIGH_RISK' ? 'legend-item-active' : ''}`}
            onClick={() => onSelectFilter && onSelectFilter('HIGH_RISK')}
          >
            <span className="legend-dot dot-high" />
            <span className="legend-text">
              High Risk: <strong>{highRiskCount}</strong> ({pct(highRiskCount)}%)
            </span>
          </div>

          <div
            className={`legend-item ${isMidActive ? 'legend-item-active' : ''}`}
            onClick={() => onSelectFilter && onSelectFilter('MEDIUM_RISK')}
          >
            <span className="legend-dot dot-medium" />
            <span className="legend-text">
              Medium Risk: <strong>{mediumRiskCount}</strong> ({pct(mediumRiskCount)}%)
            </span>
          </div>

          <div
            className={`legend-item ${activeFilter === 'LOW_RISK' ? 'legend-item-active' : ''}`}
            onClick={() => onSelectFilter && onSelectFilter('LOW_RISK')}
          >
            <span className="legend-dot dot-low" />
            <span className="legend-text">
              Low Risk: <strong>{lowRiskCount}</strong> ({pct(lowRiskCount)}%)
            </span>
          </div>
        </div>
      </div>

      {/* Expandable Criteria Distribution Breakdown */}
      {showDetailedBreakdown && (
        <div className="stats-breakdown-panel">
          <div className="stats-breakdown-header-row">
            <div className="stats-breakdown-title-wrap">
              <h4 className="stats-breakdown-heading">Institutional Policy Criteria Breakdown</h4>
              <span className={`criteria-status-pill ${customActive ? 'status-pill-custom' : 'status-pill-default'}`}>
                {customActive ? 'Custom Criteria Active' : 'Default Policy'}
              </span>
            </div>
            <div className="stats-breakdown-actions">
              {customActive && (
                <button
                  type="button"
                  className="btn-std btn-secondary btn-xs"
                  onClick={() => resetThresholds()}
                  title="Reset criteria thresholds back to default values"
                >
                  <RotateCcw size={12} />
                  <span>Reset Defaults</span>
                </button>
              )}
              <button
                type="button"
                className="btn-std btn-primary btn-xs"
                onClick={() => setShowCriteriaModal(true)}
                title="Adjust threshold cutoffs for all breakdown criteria"
              >
                <Sliders size={12} />
                <span>Adjust Criteria</span>
              </button>
            </div>
          </div>

          <div className="stats-breakdown-grid">
            {/* Box 1: Attendance Distribution */}
            <div className="stats-breakdown-box">
              <div className="breakdown-box-header">
                <Calendar size={15} />
                <strong>1. Attendance Distribution</strong>
              </div>
              <ul className="breakdown-list">
                <li>
                  <span className="breakdown-tier tier-low">Low Risk (≥ {attLow}%):</span>
                  <strong>{attendanceLowRisk} students</strong>
                  <span className="breakdown-pct">({pct(attendanceLowRisk)}%)</span>
                </li>
                <li>
                  <span className="breakdown-tier tier-med">Medium Risk ({attCrit}% – {attLow}%):</span>
                  <strong>{attendanceMedRisk} students</strong>
                  <span className="breakdown-pct">({pct(attendanceMedRisk)}%)</span>
                </li>
                <li>
                  <span className="breakdown-tier tier-high">High Risk (&lt; {attCrit}%):</span>
                  <strong className={attendanceHighRisk > 0 ? 'text-danger' : ''}>{attendanceHighRisk} students</strong>
                  <span className="breakdown-pct">({pct(attendanceHighRisk)}%)</span>
                </li>
              </ul>
            </div>

            {/* Box 2: Cumulative CGPA */}
            <div className="stats-breakdown-box">
              <div className="breakdown-box-header">
                <GraduationCap size={15} />
                <strong>2. Cumulative CGPA</strong>
              </div>
              <ul className="breakdown-list">
                <li>
                  <span className="breakdown-tier tier-low">Low Risk (≥ {cgpaLow.toFixed(1)}):</span>
                  <strong>{cgpaLowRisk} students</strong>
                  <span className="breakdown-pct">({pct(cgpaLowRisk)}%)</span>
                </li>
                <li>
                  <span className="breakdown-tier tier-med">Medium ({cgpaCrit.toFixed(1)}–{cgpaLow.toFixed(1)} / Withheld):</span>
                  <strong>{cgpaMedRisk} students</strong>
                  <span className="breakdown-pct">({pct(cgpaMedRisk)}%)</span>
                </li>
                <li>
                  <span className="breakdown-tier tier-high">High Risk (&lt; {cgpaCrit.toFixed(1)}):</span>
                  <strong className={cgpaHighRisk > 0 ? 'text-danger' : ''}>{cgpaHighRisk} students</strong>
                  <span className="breakdown-pct">({pct(cgpaHighRisk)}%)</span>
                </li>
              </ul>
            </div>

            {/* Box 3: Backlogs & Standing */}
            <div className="stats-breakdown-box">
              <div className="breakdown-box-header">
                <Award size={15} />
                <strong>3. Academic Standing &amp; Backlogs</strong>
              </div>
              <ul className="breakdown-list">
                <li>
                  <span className="breakdown-tier tier-low">Low Risk ({backlogLowLabel} Backlogs):</span>
                  <strong>{backlogsClean} students</strong>
                  <span className="breakdown-pct">({pct(backlogsClean)}%)</span>
                </li>
                <li>
                  <span className="breakdown-tier tier-med">Medium Risk ({backlogMedLabel} Backlogs):</span>
                  <strong>{backlogsModerate} students</strong>
                  <span className="breakdown-pct">({pct(backlogsModerate)}%)</span>
                </li>
                <li>
                  <span className="breakdown-tier tier-high">High Risk (≥ {backlogsMedMax + 1} Backlogs):</span>
                  <strong className={backlogsCritical > 0 ? 'text-danger' : ''}>{backlogsCritical} students</strong>
                  <span className="breakdown-pct">({pct(backlogsCritical)}%)</span>
                </li>
              </ul>
            </div>

            {/* Box 4: Test Scores */}
            <div className="stats-breakdown-box">
              <div className="breakdown-box-header">
                <BarChart2 size={15} />
                <strong>4. Examination &amp; Test Scores</strong>
              </div>
              <ul className="breakdown-list">
                <li>
                  <span className="breakdown-tier tier-low">Low Risk (≥ {testLow}%):</span>
                  <strong>{testLowRisk} students</strong>
                  <span className="breakdown-pct">({pct(testLowRisk)}%)</span>
                </li>
                <li>
                  <span className="breakdown-tier tier-med">Medium Risk ({testCrit}% – {testLow}%):</span>
                  <strong>{testMedRisk} students</strong>
                  <span className="breakdown-pct">({pct(testMedRisk)}%)</span>
                </li>
                <li>
                  <span className="breakdown-tier tier-high">High Risk (&lt; {testCrit}%):</span>
                  <strong className={testHighRisk > 0 ? 'text-danger' : ''}>{testHighRisk} students</strong>
                  <span className="breakdown-pct">({pct(testHighRisk)}%)</span>
                </li>
              </ul>
            </div>

            {/* Box 5: Assignments Completion */}
            <div className="stats-breakdown-box">
              <div className="breakdown-box-header">
                <FileText size={15} />
                <strong>5. Assignment Completion Rate</strong>
              </div>
              <ul className="breakdown-list">
                <li>
                  <span className="breakdown-tier tier-low">Low Risk (≥ {assignLow}%):</span>
                  <strong>{assignLowRisk} students</strong>
                  <span className="breakdown-pct">({pct(assignLowRisk)}%)</span>
                </li>
                <li>
                  <span className="breakdown-tier tier-med">Medium Risk ({assignCrit}% – {assignLow}%):</span>
                  <strong>{assignMedRisk} students</strong>
                  <span className="breakdown-pct">({pct(assignMedRisk)}%)</span>
                </li>
                <li>
                  <span className="breakdown-tier tier-high">High Risk (&lt; {assignCrit}%):</span>
                  <strong className={assignHighRisk > 0 ? 'text-danger' : ''}>{assignHighRisk} students</strong>
                  <span className="breakdown-pct">({pct(assignHighRisk)}%)</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {showCriteriaModal && (
        <ThresholdSettingsModal onClose={() => setShowCriteriaModal(false)} />
      )}
    </div>
  );
}
