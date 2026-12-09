import {
  categorizeAttendance,
  categorizeCGPA,
  categorizeBacklogs,
  categorizeAvgTestScore,
  categorizeAssignments,
  getStudentAvgTestScore,
  resolveStudentRisk,
} from './featureConfig';
import { loadThresholds, normalizeThresholds } from './thresholdConfig';

export const TARGET_CATEGORIES = [
  { value: 'OVERALL_RISK', label: 'Overall Academic Risk' },
  { value: 'ATTENDANCE', label: 'Attendance (%)' },
  { value: 'CGPA', label: 'Cumulative CGPA' },
  { value: 'BACKLOGS', label: 'Active Backlogs' },
  { value: 'TEST_SCORE', label: 'Average Test Score (%)' },
  { value: 'ASSIGNMENTS', label: 'Assignment Completion (%)' },
  { value: 'ALL', label: 'All Enrolled Students' },
];

export const TARGET_RISK_LEVELS = [
  { value: 'HIGH', label: 'High Risk' },
  { value: 'MEDIUM', label: 'Medium Risk' },
  { value: 'LOW', label: 'Low Risk' },
];

/**
 * Computes the risk tier ('HIGH', 'MEDIUM', 'LOW') for a student on a specific criterion.
 */
export function getStudentCriterionTier(student, category, predictions = {}, thresholds = null) {
  const t = normalizeThresholds(thresholds || loadThresholds());
  const b = Number(student.Backlogs ?? student.backlogs ?? 0);
  const att = Number(student.Current_Semester_Attendance ?? student.currentSemesterAttendance ?? 0);
  const rawCgpa = student.CGPA ?? student.cgpa;
  const avgTest = getStudentAvgTestScore(student);
  const assign = Number(student.Assignment_Completion_Percent ?? student.assignmentCompletionPercent ?? 0);

  let tier = 'Medium';
  if (category === 'OVERALL_RISK') {
    const pred = predictions[student.id] || predictions[String(student.id)];
    tier = resolveStudentRisk(student, pred, t);
  } else if (category === 'ATTENDANCE') {
    tier = categorizeAttendance(att, t);
  } else if (category === 'CGPA') {
    tier = categorizeCGPA(rawCgpa, b, t);
  } else if (category === 'BACKLOGS') {
    tier = categorizeBacklogs(b, t);
  } else if (category === 'TEST_SCORE') {
    tier = avgTest != null ? categorizeAvgTestScore(avgTest, t) : 'Medium';
  } else if (category === 'ASSIGNMENTS') {
    tier = categorizeAssignments(assign, t);
  }

  return String(tier).toUpperCase();
}

/**
 * Returns all students matching the selected target category and risk tier.
 */
export function getMatchingStudents(students, predictions, thresholds, targetCategory, targetRiskLevel) {
  if (!Array.isArray(students)) return [];
  if (targetCategory === 'ALL') return students;
  const normLevel = String(targetRiskLevel || 'HIGH').toUpperCase();
  return students.filter((s) => getStudentCriterionTier(s, targetCategory, predictions, thresholds) === normLevel);
}

/**
 * Formats a human-readable target group label reflecting the active thresholds.
 */
export function formatTargetSummary(targetCategory, targetRiskLevel, thresholds = null) {
  if (targetCategory === 'ALL') {
    return 'All Enrolled Students';
  }
  const t = normalizeThresholds(thresholds || loadThresholds());
  const catObj = TARGET_CATEGORIES.find((c) => c.value === targetCategory);
  const levelObj = TARGET_RISK_LEVELS.find((l) => l.value === targetRiskLevel);
  const catLabel = catObj ? catObj.label : targetCategory;
  const levelLabel = levelObj ? levelObj.label : targetRiskLevel;

  let ruleHint = '';
  if (targetCategory === 'ATTENDANCE') {
    if (targetRiskLevel === 'HIGH') ruleHint = ` (< ${t.ATTENDANCE_DETENTION_MIN}%)`;
    else if (targetRiskLevel === 'MEDIUM') ruleHint = ` (${t.ATTENDANCE_DETENTION_MIN}% – ${t.ADMIN_ATTENDANCE_MIN}%)`;
    else ruleHint = ` (≥ ${t.ADMIN_ATTENDANCE_MIN}%)`;
  } else if (targetCategory === 'CGPA') {
    if (targetRiskLevel === 'HIGH') ruleHint = ` (< ${t.CGPA_CRITICAL_MIN.toFixed(1)})`;
    else if (targetRiskLevel === 'MEDIUM') ruleHint = ` (${t.CGPA_CRITICAL_MIN.toFixed(1)} – ${t.CGPA_MAINTAIN_MAX.toFixed(1)} / Withheld)`;
    else ruleHint = ` (≥ ${t.CGPA_MAINTAIN_MAX.toFixed(1)})`;
  } else if (targetCategory === 'BACKLOGS') {
    if (targetRiskLevel === 'LOW') ruleHint = t.BACKLOGS_LOW_MAX === 0 ? ' (0)' : ` (≤ ${t.BACKLOGS_LOW_MAX})`;
    else if (targetRiskLevel === 'MEDIUM') {
      ruleHint = t.BACKLOGS_LOW_MAX + 1 === t.BACKLOGS_PROMOTION_MAX
        ? ` (${t.BACKLOGS_PROMOTION_MAX})`
        : ` (${t.BACKLOGS_LOW_MAX + 1}–${t.BACKLOGS_PROMOTION_MAX})`;
    } else ruleHint = ` (≥ ${t.BACKLOGS_PROMOTION_MAX + 1})`;
  } else if (targetCategory === 'TEST_SCORE') {
    if (targetRiskLevel === 'HIGH') ruleHint = ` (< ${t.TEST_SCORE_CRITICAL_MIN}%)`;
    else if (targetRiskLevel === 'MEDIUM') ruleHint = ` (${t.TEST_SCORE_CRITICAL_MIN}% – ${t.TEST_SCORE_BENCHMARK_MIN}%)`;
    else ruleHint = ` (≥ ${t.TEST_SCORE_BENCHMARK_MIN}%)`;
  } else if (targetCategory === 'ASSIGNMENTS') {
    if (targetRiskLevel === 'HIGH') ruleHint = ` (< ${t.ASSIGNMENT_CRITICAL_MIN}%)`;
    else if (targetRiskLevel === 'MEDIUM') ruleHint = ` (${t.ASSIGNMENT_CRITICAL_MIN}% – ${t.ASSIGNMENT_BENCHMARK_MIN}%)`;
    else ruleHint = ` (≥ ${t.ASSIGNMENT_BENCHMARK_MIN}%)`;
  }

  return `${catLabel} — ${levelLabel}${ruleHint}`;
}
