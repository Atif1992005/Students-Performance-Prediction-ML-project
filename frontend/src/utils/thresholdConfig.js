// Academic Evaluation Thresholds Configuration
// Evaluates academic risk reasons and recommendations according to the active criteria.
// Default institutional criteria:
// - Attendance: Low >= 75%, Medium >= 60% and < 75%, High < 60%
// - CGPA: Low >= 7.5, Medium >= 6.0 and < 7.5, High < 6.0; missing/withheld = Medium
// - Backlogs: Low <= 0, Medium 1-2, High >= 3
// - Assignments: Low >= 60%, Medium >= 30% and < 60%, High < 30%
// - Average Test Score: Low >= 60%, Medium >= 40% and < 60%, High < 40%

export function getStudentAvgTestScore(student) {
  if (!student) return null;
  if (student.Average_Test_Score_Percent !== undefined && student.Average_Test_Score_Percent !== null) {
    return Number(student.Average_Test_Score_Percent);
  }
  if (student.averageTestScorePercent !== undefined && student.averageTestScorePercent !== null) {
    return Number(student.averageTestScorePercent);
  }
  const curr = student.Current_Semester_Test_Score ?? student.currentSemesterTestScore;
  if (curr != null) return Number(curr);
  return null;
}

export const DEFAULT_THRESHOLDS = {
  // Attendance thresholds (%)
  ATTENDANCE_DETENTION_MIN: 60,       // Attendance < 60% = High Risk
  ADMIN_ATTENDANCE_MIN: 75,           // Attendance >= 75% = Low Risk, 60-75% = Medium Risk

  // Backlog thresholds (count)
  BACKLOGS_LOW_MAX: 0,                // Backlogs <= 0 = Low Risk
  BACKLOGS_PROMOTION_MAX: 2,          // Backlogs 1-2 = Medium Risk, >= 3 = High Risk

  // CGPA thresholds (scale of 10.0)
  CGPA_CRITICAL_MIN: 6.0,             // CGPA < 6.0 = High Risk
  CGPA_MAINTAIN_MAX: 7.5,             // CGPA >= 7.5 = Low Risk, 6.0-7.5 = Medium Risk

  // Assignment completion thresholds (%)
  ASSIGNMENT_CRITICAL_MIN: 30,        // Assignments < 30% = High Risk
  ASSIGNMENT_BENCHMARK_MIN: 60,       // Assignments >= 60% = Low Risk, 30-60% = Medium Risk

  // Average test score thresholds (%)
  TEST_SCORE_CRITICAL_MIN: 40,        // Test Score < 40% = High Risk
  TEST_SCORE_BENCHMARK_MIN: 60,       // Test Score >= 60% = Low Risk, 40-60% = Medium Risk
};

const STORAGE_KEY = 'academic_risk_threshold_settings';

/**
 * Merges provided thresholds with DEFAULT_THRESHOLDS and coerces values to numbers.
 */
export function normalizeThresholds(thresholds = null) {
  const merged = { ...DEFAULT_THRESHOLDS, ...(thresholds || {}) };
  const normalized = {};
  for (const key of Object.keys(DEFAULT_THRESHOLDS)) {
    const num = Number(merged[key]);
    normalized[key] = Number.isFinite(num) ? num : DEFAULT_THRESHOLDS[key];
  }
  return normalized;
}

/**
 * Returns true if any threshold differs from DEFAULT_THRESHOLDS.
 */
export function hasCustomThresholds(thresholds = null) {
  const active = normalizeThresholds(thresholds || loadThresholds());
  return Object.keys(DEFAULT_THRESHOLDS).some((key) => active[key] !== DEFAULT_THRESHOLDS[key]);
}

/**
 * Loads current thresholds from localStorage, falling back to DEFAULT_THRESHOLDS.
 */
export function loadThresholds() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return normalizeThresholds(parsed);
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
    const updated = normalizeThresholds(newThresholds);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('academic-thresholds-updated', { detail: updated }));
    return updated;
  } catch (err) {
    console.error('Failed to save threshold settings to localStorage:', err);
    return { ...DEFAULT_THRESHOLDS };
  }
}

/**
 * Resets thresholds back to factory default.
 */
export function resetThresholds() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('academic-thresholds-updated', { detail: { ...DEFAULT_THRESHOLDS } }));
  } catch (err) {
    console.error('Failed to reset threshold settings:', err);
  }
  return { ...DEFAULT_THRESHOLDS };
}

/**
 * Evaluates student features against the active criteria thresholds.
 */
export function evaluateAcademicReasons(studentData, thresholds = null) {
  if (!studentData) return [];

  const t = normalizeThresholds(thresholds || loadThresholds());
  const results = [];

  const getNum = (key1, key2, fallback = null) => {
    if (studentData[key1] !== undefined && studentData[key1] !== null && studentData[key1] !== '') {
      return Number(studentData[key1]);
    }
    if (studentData[key2] !== undefined && studentData[key2] !== null && studentData[key2] !== '') {
      return Number(studentData[key2]);
    }
    return fallback;
  };

  const attendance = getNum('Current_Semester_Attendance', 'currentSemesterAttendance',
    getNum('Attendance_Percent', 'attendancePercent', 70.0)
  );

  const backlogs = getNum('Backlogs', 'backlogs', 0);

  const rawCgpa = getNum('CGPA', 'cgpa', null);
  const isCgpaWithheld = backlogs > 0;
  const cgpa = isCgpaWithheld ? null : rawCgpa;

  const assignments = getNum('Assignment_Completion_Percent', 'assignmentCompletionPercent',
    getNum('Assignments_Percent', 'assignmentsPercent', 50.0)
  );

  const avgTestScore = getStudentAvgTestScore(studentData);

  // 1. Attendance Evaluation
  const attLow = t.ADMIN_ATTENDANCE_MIN;
  const attCrit = t.ATTENDANCE_DETENTION_MIN;
  if (attendance >= attLow) {
    results.push({
      category: 'Attendance',
      metric: `Current Attendance: ${attendance.toFixed(1)}%`,
      status: 'good',
      riskTier: 'Low',
      statusLabel: 'Low Risk',
      reason: `Attendance is healthy at ${attendance.toFixed(1)}% (Criterion: Low Risk ≥ ${attLow}%).`,
      recommendation: `Your attendance is satisfactory. Continue attending lectures and practical sessions regularly to maintain it above the required ${attLow}% level.`,
    });
  } else if (attendance >= attCrit) {
    results.push({
      category: 'Attendance',
      metric: `Current Attendance: ${attendance.toFixed(1)}%`,
      status: 'warning',
      riskTier: 'Medium',
      statusLabel: 'Medium Risk',
      reason: `Attendance is moderate at ${attendance.toFixed(1)}% (Criterion: Medium Risk ≥ ${attCrit}% and < ${attLow}%).`,
      recommendation: `Your attendance is currently above the minimum ${attCrit}% cutoff. Maintain and improve your attendance toward ${attLow}% by attending lectures and practical sessions regularly.`,
    });
  } else {
    results.push({
      category: 'Attendance',
      metric: `Current Attendance: ${attendance.toFixed(1)}%`,
      status: 'critical',
      riskTier: 'High',
      statusLabel: 'High Risk',
      reason: `Attendance is critically deficient at ${attendance.toFixed(1)}% (Criterion: High Risk < ${attCrit}%).`,
      recommendation: `Your attendance is below the minimum required ${attCrit}% level. Improve your attendance immediately by avoiding unnecessary absences and attending all lectures and practical sessions.`,
    });
  }

  // 2. CGPA Evaluation
  const cgpaLow = t.CGPA_MAINTAIN_MAX;
  const cgpaCrit = t.CGPA_CRITICAL_MIN;
  if (isCgpaWithheld || cgpa === null || isNaN(cgpa)) {
    results.push({
      category: 'CGPA',
      metric: 'Cumulative CGPA: N/A (Withheld)',
      status: 'warning',
      riskTier: 'Medium',
      statusLabel: 'Medium Risk',
      reason: `Cumulative CGPA is withheld due to active backlogs (Criterion: Missing / Withheld CGPA = Medium Risk).`,
      recommendation: `Your CGPA is currently unavailable due to pending backlogs. Clear your backlogs to improve your academic record and placement eligibility.`,
    });
  } else if (cgpa >= cgpaLow) {
    results.push({
      category: 'CGPA',
      metric: `Cumulative CGPA: ${cgpa.toFixed(2)}`,
      status: 'good',
      riskTier: 'Low',
      statusLabel: 'Low Risk',
      reason: `Cumulative CGPA is strong at ${cgpa.toFixed(2)} (Criterion: Low Risk ≥ ${cgpaLow.toFixed(1)}).`,
      recommendation: `Your CGPA is good. Maintain it above ${cgpaLow.toFixed(1)}, as it meets preferred academic benchmarks during placement eligibility screening.`,
    });
  } else if (cgpa >= cgpaCrit) {
    results.push({
      category: 'CGPA',
      metric: `Cumulative CGPA: ${cgpa.toFixed(2)}`,
      status: 'warning',
      riskTier: 'Medium',
      statusLabel: 'Medium Risk',
      reason: `Cumulative CGPA is in moderate range at ${cgpa.toFixed(2)} (Criterion: Medium Risk ≥ ${cgpaCrit.toFixed(1)} and < ${cgpaLow.toFixed(1)}).`,
      recommendation: `Your CGPA needs improvement. Aim for ${cgpaLow.toFixed(1)} or above to reach the preferred academic benchmark.`,
    });
  } else {
    results.push({
      category: 'CGPA',
      metric: `Cumulative CGPA: ${cgpa.toFixed(2)}`,
      status: 'critical',
      riskTier: 'High',
      statusLabel: 'High Risk',
      reason: `Cumulative CGPA is low at ${cgpa.toFixed(2)} (Criterion: High Risk < ${cgpaCrit.toFixed(1)}).`,
      recommendation: `Your CGPA is below the ${cgpaCrit.toFixed(1)} benchmark. Focus on improving your academic performance and reach at least ${cgpaCrit.toFixed(1)} CGPA.`,
    });
  }

  // 3. Backlogs Evaluation
  const backlogsLowMax = t.BACKLOGS_LOW_MAX;
  const backlogsMedMax = t.BACKLOGS_PROMOTION_MAX;
  const lowBacklogText = backlogsLowMax === 0 ? '0' : `≤ ${backlogsLowMax}`;
  const medBacklogText = backlogsLowMax + 1 === backlogsMedMax
    ? `${backlogsMedMax}`
    : `${backlogsLowMax + 1}–${backlogsMedMax}`;

  if (backlogs <= backlogsLowMax) {
    results.push({
      category: 'Backlogs',
      metric: `Active Backlogs: ${backlogs}`,
      status: 'good',
      riskTier: 'Low',
      statusLabel: 'Low Risk',
      reason: `Active backlogs within target limit (Criterion: Low Risk = ${lowBacklogText} backlogs).`,
      recommendation: `Your backlog standing is within the safe threshold (${lowBacklogText}). Maintain this record to stay eligible for placements and progression.`,
    });
  } else if (backlogs <= backlogsMedMax) {
    results.push({
      category: 'Backlogs',
      metric: `Active Backlogs: ${backlogs}`,
      status: 'warning',
      riskTier: 'Medium',
      statusLabel: 'Medium Risk',
      reason: `Student has ${backlogs} active backlog(s) (Criterion: Medium Risk = ${medBacklogText} backlogs).`,
      recommendation: `You have active backlogs that may restrict your academic standing. Prioritize clearing these subjects before exceeding ${backlogsMedMax} backlogs.`,
    });
  } else {
    results.push({
      category: 'Backlogs',
      metric: `Active Backlogs: ${backlogs}`,
      status: 'critical',
      riskTier: 'High',
      statusLabel: 'High Risk',
      reason: `Student has ${backlogs} active backlogs (Criterion: High Risk ≥ ${backlogsMedMax + 1} backlogs).`,
      recommendation: `Your active backlog count exceeds the limit of ${backlogsMedMax}, which significantly affects progression and placement eligibility. Focus on clearing pending subjects immediately.`,
    });
  }

  // 4. Assignments Evaluation
  const assignLow = t.ASSIGNMENT_BENCHMARK_MIN;
  const assignCrit = t.ASSIGNMENT_CRITICAL_MIN;
  if (assignments >= assignLow) {
    results.push({
      category: 'Assignments',
      metric: `Assignment Completion: ${assignments.toFixed(1)}%`,
      status: 'good',
      riskTier: 'Low',
      statusLabel: 'Low Risk',
      reason: `Assignment submission rate is strong at ${assignments.toFixed(1)}% (Criterion: Low Risk ≥ ${assignLow}%).`,
      recommendation: `Your assignment completion is satisfactory. Continue submitting assignments and practical work on time to stay above ${assignLow}%.`,
    });
  } else if (assignments >= assignCrit) {
    results.push({
      category: 'Assignments',
      metric: `Assignment Completion: ${assignments.toFixed(1)}%`,
      status: 'warning',
      riskTier: 'Medium',
      statusLabel: 'Medium Risk',
      reason: `Assignment submission rate is moderate at ${assignments.toFixed(1)}% (Criterion: Medium Risk ≥ ${assignCrit}% and < ${assignLow}%).`,
      recommendation: `Some assignments are still pending. Complete and submit them regularly to reach the ${assignLow}% benchmark.`,
    });
  } else {
    results.push({
      category: 'Assignments',
      metric: `Assignment Completion: ${assignments.toFixed(1)}%`,
      status: 'critical',
      riskTier: 'High',
      statusLabel: 'High Risk',
      reason: `Assignment submission rate is critically low at ${assignments.toFixed(1)}% (Criterion: High Risk < ${assignCrit}%).`,
      recommendation: `A significant amount of coursework is pending (below ${assignCrit}%). Start completing your assignments and practical work immediately.`,
    });
  }

  // 5. Average Test Score Evaluation
  const testLow = t.TEST_SCORE_BENCHMARK_MIN;
  const testCrit = t.TEST_SCORE_CRITICAL_MIN;
  if (avgTestScore !== null && !isNaN(avgTestScore)) {
    if (avgTestScore >= testLow) {
      results.push({
        category: 'Average Test Score',
        metric: `Average Test Score: ${avgTestScore.toFixed(1)}%`,
        status: 'good',
        riskTier: 'Low',
        statusLabel: 'Low Risk',
        reason: `Average examination and test score is strong at ${avgTestScore.toFixed(1)}% (Criterion: Low Risk ≥ ${testLow}%).`,
        recommendation: `Your test performance is good. Maintain your preparation and continue revising regularly for upcoming examinations.`,
      });
    } else if (avgTestScore >= testCrit) {
      results.push({
        category: 'Average Test Score',
        metric: `Average Test Score: ${avgTestScore.toFixed(1)}%`,
        status: 'warning',
        riskTier: 'Medium',
        statusLabel: 'Medium Risk',
        reason: `Average examination score is moderate at ${avgTestScore.toFixed(1)}% (Criterion: Medium Risk ≥ ${testCrit}% and < ${testLow}%).`,
        recommendation: `Your test scores need improvement toward the ${testLow}% target. Practise important questions and focus on weaker subjects.`,
      });
    } else {
      results.push({
        category: 'Average Test Score',
        metric: `Average Test Score: ${avgTestScore.toFixed(1)}%`,
        status: 'critical',
        riskTier: 'High',
        statusLabel: 'High Risk',
        reason: `Average examination score is critically low at ${avgTestScore.toFixed(1)}% (Criterion: High Risk < ${testCrit}%).`,
        recommendation: `Your test performance is below the ${testCrit}% threshold. Give additional time to your studies, strengthen basic concepts, and seek faculty guidance.`,
      });
    }
  }

  return results;
}
