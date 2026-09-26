// ==========================================================================
// Academic Evaluation Thresholds Configuration
// Configurable criteria for academic risk reasons and recommendations.
// All values are variables so Admin/Teacher settings can modify them dynamically.
// ==========================================================================

export const DEFAULT_THRESHOLDS = {
  // Attendance thresholds (%)
  ATTENDANCE_DETENTION_MIN: 40,       // Attendance < 40% = Very low / detention warning
  ADMIN_ATTENDANCE_MIN: 60,           // Attendance < ADMIN_ATTENDANCE_MIN = Improve / maintain (default 60%)
  ATTENDANCE_SATISFACTORY_MIN: 80,   // Attendance >= 80% = No issue / satisfactory

  // Backlog thresholds (count)
  BACKLOGS_PROMOTION_MAX: 5,          // Backlogs > 5 = Promotion warning

  // CGPA thresholds (scale of 10.0)
  CGPA_CRITICAL_MIN: 6.0,             // CGPA < 6.0 = Increase CGPA
  CGPA_MAINTAIN_MAX: 7.0,             // CGPA between 6.0 and 7.0 = Maintain CGPA

  // Assignment completion thresholds (%)
  ASSIGNMENT_CRITICAL_MIN: 40,        // Assignments < 40% = Complete pending assignments
};

const STORAGE_KEY = 'academic_risk_threshold_settings';

/**
 * Loads current thresholds from localStorage, falling back to DEFAULT_THRESHOLDS.
 */
export function loadThresholds() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...DEFAULT_THRESHOLDS, ...parsed };
    }
  } catch (err) {
    console.error('Failed to load threshold settings from localStorage:', err);
  }
  return { ...DEFAULT_THRESHOLDS };
}

/**
 * Persists updated thresholds to localStorage and dispatches a change event.
 */
export function saveThresholds(newThresholds) {
  try {
    const updated = { ...DEFAULT_THRESHOLDS, ...newThresholds };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('academic-thresholds-updated', { detail: updated }));
    return updated;
  } catch (err) {
    console.error('Failed to save threshold settings to localStorage:', err);
    return DEFAULT_THRESHOLDS;
  }
}

/**
 * Resets thresholds back to factory default.
 */
export function resetThresholds() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('academic-thresholds-updated', { detail: DEFAULT_THRESHOLDS }));
  } catch (err) {
    console.error('Failed to reset threshold settings:', err);
  }
  return { ...DEFAULT_THRESHOLDS };
}

/**
 * Evaluates student features against current configurable thresholds
 * and produces a list of diagnostic reasons and actionable recommendations.
 */
export function evaluateAcademicReasons(studentData, thresholds = DEFAULT_THRESHOLDS) {
  if (!studentData) return [];

  const results = [];

  // Helper to extract feature regardless of PascalCase or camelCase
  const getVal = (key1, key2, fallback = 0) => {
    if (studentData[key1] !== undefined && studentData[key1] !== null && studentData[key1] !== '') {
      return Number(studentData[key1]);
    }
    if (studentData[key2] !== undefined && studentData[key2] !== null && studentData[key2] !== '') {
      return Number(studentData[key2]);
    }
    return fallback;
  };

  const attendance = getVal('Current_Semester_Attendance', 'currentSemesterAttendance', 100);
  const backlogs = getVal('Backlogs', 'backlogs', 0);
  const cgpa = getVal('CGPA', 'cgpa', 10);
  const assignments = getVal('Assignment_Completion_Percent', 'assignmentCompletionPercent', 100);

  // 1. Attendance Evaluation
  if (attendance < thresholds.ATTENDANCE_DETENTION_MIN) {
    results.push({
      category: 'Attendance',
      metric: `Current Attendance: ${attendance}%`,
      status: 'critical',
      statusLabel: 'Detention Warning',
      reason: `Attendance is critically low (${attendance}% < ${thresholds.ATTENDANCE_DETENTION_MIN}% detention limit).`,
      recommendation: `Very low attendance / Detention Warning: Student attendance is below university detention limit. Immediate attendance recovery is required to prevent semester detention.`,
    });
  } else if (attendance < thresholds.ADMIN_ATTENDANCE_MIN) {
    results.push({
      category: 'Attendance',
      metric: `Current Attendance: ${attendance}%`,
      status: 'warning',
      statusLabel: 'Improve / Maintain Attendance',
      reason: `Attendance is below institutional benchmark (${attendance}% < ${thresholds.ADMIN_ATTENDANCE_MIN}%).`,
      recommendation: `Improve / Maintain: Attendance is below the required ${thresholds.ADMIN_ATTENDANCE_MIN}% threshold. Student must attend upcoming lectures regularly to avoid detention.`,
    });
  } else if (attendance >= thresholds.ATTENDANCE_SATISFACTORY_MIN) {
    results.push({
      category: 'Attendance',
      metric: `Current Attendance: ${attendance}%`,
      status: 'good',
      statusLabel: 'No Issue',
      reason: `Attendance is satisfactory (${attendance}% \u2265 ${thresholds.ATTENDANCE_SATISFACTORY_MIN}%).`,
      recommendation: `No issue: Attendance satisfies university guidelines (\u2265 ${thresholds.ATTENDANCE_SATISFACTORY_MIN}%).`,
    });
  } else {
    results.push({
      category: 'Attendance',
      metric: `Current Attendance: ${attendance}%`,
      status: 'neutral',
      statusLabel: 'Acceptable Attendance',
      reason: `Attendance is in the acceptable range (${attendance}%).`,
      recommendation: `Maintain regular class attendance to stay comfortably above the ${thresholds.ADMIN_ATTENDANCE_MIN}% institutional cutoff.`,
    });
  }

  // 2. Backlogs Evaluation
  if (backlogs > thresholds.BACKLOGS_PROMOTION_MAX) {
    results.push({
      category: 'Backlogs',
      metric: `Active Backlogs: ${backlogs}`,
      status: 'critical',
      statusLabel: 'Promotion Warning',
      reason: `Active backlogs exceed permissible limit (${backlogs} > ${thresholds.BACKLOGS_PROMOTION_MAX} courses).`,
      recommendation: `Promotion Warning: Backlog count exceeds promotion regulation (${thresholds.BACKLOGS_PROMOTION_MAX} max). Prioritize clearing outstanding courses in supplementary examinations.`,
    });
  } else if (backlogs > 0) {
    results.push({
      category: 'Backlogs',
      metric: `Active Backlogs: ${backlogs}`,
      status: 'warning',
      statusLabel: 'Pending Backlogs',
      reason: `Student has ${backlogs} uncleared subject(s).`,
      recommendation: `Target clearing all pending backlogs in the upcoming examination cycle to prevent backlog accumulation.`,
    });
  } else {
    results.push({
      category: 'Backlogs',
      metric: `Active Backlogs: 0`,
      status: 'good',
      statusLabel: 'No Backlogs',
      reason: `Zero uncleared backlogs.`,
      recommendation: `No issue: Course progression is on track with all credits cleared.`,
    });
  }

  // 3. CGPA Evaluation
  if (cgpa < thresholds.CGPA_CRITICAL_MIN) {
    results.push({
      category: 'CGPA',
      metric: `Cumulative CGPA: ${cgpa.toFixed(2)}`,
      status: 'critical',
      statusLabel: 'Increase CGPA',
      reason: `Cumulative CGPA is below baseline benchmark (${cgpa.toFixed(2)} < ${thresholds.CGPA_CRITICAL_MIN.toFixed(1)}).`,
      recommendation: `Increase CGPA: Student performance is low. Remedial academic coaching and targeted preparation for internals and final exams recommended.`,
    });
  } else if (cgpa <= thresholds.CGPA_MAINTAIN_MAX) {
    results.push({
      category: 'CGPA',
      metric: `Cumulative CGPA: ${cgpa.toFixed(2)}`,
      status: 'warning',
      statusLabel: 'Maintain CGPA',
      reason: `CGPA is in moderate range (${cgpa.toFixed(2)} between ${thresholds.CGPA_CRITICAL_MIN.toFixed(1)} \u2013 ${thresholds.CGPA_MAINTAIN_MAX.toFixed(1)}).`,
      recommendation: `Maintain CGPA: Aim to push cumulative score above ${thresholds.CGPA_MAINTAIN_MAX.toFixed(1)} to meet placement and graduation eligibility.`,
    });
  } else {
    results.push({
      category: 'CGPA',
      metric: `Cumulative CGPA: ${cgpa.toFixed(2)}`,
      status: 'good',
      statusLabel: 'Good Standing',
      reason: `CGPA is solid (${cgpa.toFixed(2)} > ${thresholds.CGPA_MAINTAIN_MAX.toFixed(1)}).`,
      recommendation: `No issue: Academic standing is strong; maintain current study and preparation habits.`,
    });
  }

  // 4. Assignment Completion Evaluation
  if (assignments < thresholds.ASSIGNMENT_CRITICAL_MIN) {
    results.push({
      category: 'Assignments',
      metric: `Assignment Completion: ${assignments}%`,
      status: 'critical',
      statusLabel: 'Complete Pending Assignments',
      reason: `Assignment submission rate is critically low (${assignments}% < ${thresholds.ASSIGNMENT_CRITICAL_MIN}%).`,
      recommendation: `Complete pending assignments: Submit pending coursework and lab assignments immediately to recover internal marks and prevent score penalties.`,
    });
  } else if (assignments < 70) {
    results.push({
      category: 'Assignments',
      metric: `Assignment Completion: ${assignments}%`,
      status: 'warning',
      statusLabel: 'Moderate Submissions',
      reason: `Assignment completion is moderate (${assignments}%).`,
      recommendation: `Ensure all remaining lab submissions and homework assignments are completed on time.`,
    });
  } else {
    results.push({
      category: 'Assignments',
      metric: `Assignment Completion: ${assignments}%`,
      status: 'good',
      statusLabel: 'Assignments Up to Date',
      reason: `Assignment completion is healthy (${assignments}%).`,
      recommendation: `No issue: Coursework and assignment submissions are up to date.`,
    });
  }

  return results;
}
