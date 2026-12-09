import {
  DEFAULT_THRESHOLDS,
  loadThresholds,
  normalizeThresholds,
  hasCustomThresholds,
  getStudentAvgTestScore,
} from './thresholdConfig';

export const FEATURE_CONFIGS = [
  {
    key: 'CGPA',
    label: 'Overall CGPA',
    category: 'standing',
    min: 0.0,
    max: 10.0,
    step: 0.01,
    unit: '/ 10',
    description: '',
    defaultValue: null,
  },
  {
    key: 'Backlogs',
    label: 'Active Backlogs',
    category: 'standing',
    min: 0,
    max: 20,
    step: 1,
    unit: 'subjects',
    description: '',
    defaultValue: 2,
  },
  {
    key: 'Current_Semester_Attendance',
    label: 'Attendance (%)',
    category: 'current',
    min: 0.0,
    max: 100.0,
    step: 0.1,
    unit: '%',
    description: '',
    defaultValue: 75.0,
  },
  {
    key: 'Current_Semester_Test_Score',
    label: 'Average Test Score (%)',
    category: 'current',
    min: 0.0,
    max: 100.0,
    step: 0.1,
    unit: '%',
    description: '',
    defaultValue: 60.0,
  },
  {
    key: 'Assignment_Completion_Percent',
    label: 'Assignments (%)',
    category: 'current',
    min: 0.0,
    max: 100.0,
    step: 0.1,
    unit: '%',
    description: '',
    defaultValue: 60.0,
  },
];

/**
 * Feature Categorization Functions driven by active policy thresholds.
 */
export function categorizeAttendance(value, thresholds = null) {
  if (value === null || value === undefined || value === '') return 'Medium';
  const num = Number(value);
  if (isNaN(num)) return 'Medium';
  const t = normalizeThresholds(thresholds || loadThresholds());
  if (num >= t.ADMIN_ATTENDANCE_MIN) return 'Low';
  if (num >= t.ATTENDANCE_DETENTION_MIN) return 'Medium';
  return 'High';
}

export function categorizeCGPA(cgpa, backlogs = 0, thresholds = null) {
  if (Number(backlogs) > 0) return 'Medium';
  if (cgpa === null || cgpa === undefined || cgpa === '') return 'Medium';
  const num = Number(cgpa);
  if (isNaN(num)) return 'Medium';
  const t = normalizeThresholds(thresholds || loadThresholds());
  if (num >= t.CGPA_MAINTAIN_MAX) return 'Low';
  if (num >= t.CGPA_CRITICAL_MIN) return 'Medium';
  return 'High';
}

export function categorizeBacklogs(value, thresholds = null) {
  if (value === null || value === undefined || value === '') return 'Low';
  const num = Number(value);
  const t = normalizeThresholds(thresholds || loadThresholds());
  if (isNaN(num) || num <= t.BACKLOGS_LOW_MAX) return 'Low';
  if (num <= t.BACKLOGS_PROMOTION_MAX) return 'Medium';
  return 'High';
}

export function categorizeAssignments(value, thresholds = null) {
  if (value === null || value === undefined || value === '') return 'High';
  const num = Number(value);
  const t = normalizeThresholds(thresholds || loadThresholds());
  if (!isNaN(num)) {
    if (num >= t.ASSIGNMENT_BENCHMARK_MIN) return 'Low';
    if (num >= t.ASSIGNMENT_CRITICAL_MIN) return 'Medium';
    return 'High';
  }
  const str = String(value).trim();
  if (str === 'Low' || str === 'Medium' || str === 'High') return str;
  if (str.includes('30') && str.includes('60')) return 'Medium';
  if (str.includes('60')) return 'Low';
  if (str.includes('30') || str.includes('<')) return 'High';
  return 'High';
}

// Backward compatible alias
export function convertAssignmentPercentToCategory(value, thresholds = null) {
  return categorizeAssignments(value, thresholds);
}

export function categorizeAvgTestScore(value, thresholds = null) {
  if (value === null || value === undefined || value === '') return 'Medium';
  const num = Number(value);
  if (isNaN(num)) return 'Medium';
  const t = normalizeThresholds(thresholds || loadThresholds());
  if (num >= t.TEST_SCORE_BENCHMARK_MIN) return 'Low';
  if (num >= t.TEST_SCORE_CRITICAL_MIN) return 'Medium';
  return 'High';
}

export { getStudentAvgTestScore };

/**
 * Resolves the academic risk tier ('Low', 'Medium', 'High') for a student.
 * When default institutional thresholds are active and an ML prediction is provided,
 * respects the ML model's classification. When faculty adjusts criteria thresholds,
 * evaluates deterministically against the custom thresholds so cohort breakdown,
 * filters, and risk labels remain consistent.
 */
export function resolveStudentRisk(student, prediction = null, thresholds = null) {
  if (!student) return 'Medium';

  const t = normalizeThresholds(thresholds || loadThresholds());
  const customActive = hasCustomThresholds(t);

  const b = Number(student.Backlogs ?? student.backlogs ?? 0);
  const rawAtt = student.Current_Semester_Attendance ?? student.currentSemesterAttendance ?? student.Attendance_Percent ?? 75;
  const att = Number(rawAtt);
  const rawTest = getStudentAvgTestScore(student) ?? 60;
  const test = Number(rawTest);
  const rawAssign = student.Assignment_Completion_Percent ?? student.assignmentCompletionPercent ?? student.Assignments_Percent ?? 60;
  const assign = Number(rawAssign);
  const rawCgpa = student.CGPA ?? student.cgpa;
  const cgpa = b > 0 ? null : (rawCgpa != null ? Number(rawCgpa) : null);

  const bCat = categorizeBacklogs(b, t);
  const attCat = categorizeAttendance(att, t);
  const testCat = categorizeAvgTestScore(test, t);
  const assignCat = categorizeAssignments(assign, t);
  const cgpaCat = categorizeCGPA(cgpa, b, t);

  const categories = [bCat, attCat, testCat, assignCat, cgpaCat];
  const hasHigh = categories.includes('High');
  const isAllLow = categories.every((c) => c === 'Low');

  if (!customActive && prediction) {
    const raw = prediction.Academic_Risk || prediction.academicRisk || prediction.risk;
    if (raw) {
      const norm = String(raw).trim().toLowerCase();
      if (norm === 'high') return 'High';
      if (norm === 'medium' || norm === 'mid') return 'Medium';
      if (norm === 'low') return 'Low';
    }
  }

  if (hasHigh) return 'High';
  if (isAllLow) return 'Low';
  return 'Medium';
}

export const CATEGORIES = {
  standing: {
    title: 'Academic Standing',
    icon: 'GraduationCap',
    description: 'Core cumulative academic standing (CGPA, active backlogs)',
  },
  current: {
    title: 'Academic Indicators',
    icon: 'TrendingUp',
    description: 'Attendance, test scores, and assignment submissions',
  },
};

export function getFeatureCategorizationRules(thresholds = null) {
  const t = normalizeThresholds(thresholds || loadThresholds());
  const backlogsLowText = t.BACKLOGS_LOW_MAX === 0 ? '0' : `≤ ${t.BACKLOGS_LOW_MAX}`;
  const backlogsMedText = t.BACKLOGS_LOW_MAX + 1 === t.BACKLOGS_PROMOTION_MAX
    ? `${t.BACKLOGS_PROMOTION_MAX}`
    : `${t.BACKLOGS_LOW_MAX + 1} – ${t.BACKLOGS_PROMOTION_MAX}`;

  return [
    {
      feature: 'Attendance',
      low: `≥ ${t.ADMIN_ATTENDANCE_MIN}%`,
      medium: `${t.ATTENDANCE_DETENTION_MIN}% – < ${t.ADMIN_ATTENDANCE_MIN}%`,
      high: `< ${t.ATTENDANCE_DETENTION_MIN}%`,
    },
    {
      feature: 'CGPA',
      low: `≥ ${t.CGPA_MAINTAIN_MAX}`,
      medium: `${t.CGPA_CRITICAL_MIN} – < ${t.CGPA_MAINTAIN_MAX} (or Missing/Withheld)`,
      high: `< ${t.CGPA_CRITICAL_MIN}`,
    },
    {
      feature: 'Backlogs',
      low: backlogsLowText,
      medium: backlogsMedText,
      high: `≥ ${t.BACKLOGS_PROMOTION_MAX + 1}`,
    },
    {
      feature: 'Assignments',
      low: `≥ ${t.ASSIGNMENT_BENCHMARK_MIN}%`,
      medium: `${t.ASSIGNMENT_CRITICAL_MIN}% – < ${t.ASSIGNMENT_BENCHMARK_MIN}%`,
      high: `< ${t.ASSIGNMENT_CRITICAL_MIN}%`,
    },
    {
      feature: 'Average Test Score',
      low: `≥ ${t.TEST_SCORE_BENCHMARK_MIN}%`,
      medium: `${t.TEST_SCORE_CRITICAL_MIN}% – < ${t.TEST_SCORE_BENCHMARK_MIN}%`,
      high: `< ${t.TEST_SCORE_CRITICAL_MIN}%`,
    },
  ];
}

export const FEATURE_CATEGORIZATION_RULES = getFeatureCategorizationRules();

export const SAMPLE_PROFILES = {
  highRisk: {
    name: 'High Academic Risk Profile',
    data: {
      CGPA: '',
      Backlogs: 4,
      Current_Semester_Attendance: 48.0,
      Current_Semester_Test_Score: 32.0,
      Assignment_Completion_Percent: 25.0,
    },
  },
  mediumRisk: {
    name: 'Medium Academic Risk Profile',
    data: {
      CGPA: 6.8,
      Backlogs: 1,
      Current_Semester_Attendance: 68.0,
      Current_Semester_Test_Score: 52.0,
      Assignment_Completion_Percent: 45.0,
    },
  },
  lowRisk: {
    name: 'Low Academic Risk Profile',
    data: {
      CGPA: 8.9,
      Backlogs: 0,
      Current_Semester_Attendance: 91.0,
      Current_Semester_Test_Score: 84.0,
      Assignment_Completion_Percent: 95.0,
    },
  },
};
