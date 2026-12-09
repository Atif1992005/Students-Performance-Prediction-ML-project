import { evaluateAcademicReasons, loadThresholds } from './thresholdConfig';
import {
  categorizeAttendance,
  categorizeAssignments,
  categorizeAvgTestScore,
  categorizeBacklogs,
  categorizeCGPA,
  getStudentAvgTestScore,
  resolveStudentRisk,
} from './featureConfig';

/**
 * Generates an official, highly polished university grade dossier and risk assessment report.
 * Renders an isolated printable document formatted specifically for standard A4 paper.
 * 
 * @param {Object} student - Student academic record entity
 * @param {Object|null} prediction - ML prediction output (if available)
 */
export function downloadAcademicReportPdf(student, prediction = null) {
  if (!student) {
    console.warn('Cannot generate report: No student data provided.');
    return;
  }

  const reportHtml = generateReportHtml(student, prediction);

  // Use a hidden iframe for zero-popup, zero-flicker native PDF / Print generation
  let iframe = document.getElementById('academic-report-print-frame');
  if (!iframe) {
    iframe = document.createElement('iframe');
    iframe.id = 'academic-report-print-frame';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
  }

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(reportHtml);
  doc.close();

  // Allow styles and layout to stabilize, then trigger browser print preview (Save as PDF)
  setTimeout(() => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
  }, 350);
}

/**
 * Builds the complete standalone HTML string for the Academic Report.
 */
function generateReportHtml(student, prediction) {
  const studentId = student.id ?? student.studentId ?? 'N/A';
  const studentName = student.Name || student.name || `Student (Roll No. ${studentId})`;
  const now = new Date();
  const dateFormatted = now.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const timeFormatted = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const reportDocId = `SARPS-RPT-${studentId}-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;

  const thresholds = loadThresholds();
  // Evaluate risk level & reasons
  const riskTier = resolveStudentRisk(student, prediction, thresholds);
  const normalizedRisk = (riskTier || 'Medium').toLowerCase();
  const classifierModel = prediction?.model || 'Supervised Logistic Regression';

  const evaluations = evaluateAcademicReasons(student, thresholds);

  // Indicators
  const backlogs = Number(student.Backlogs ?? student.backlogs ?? 0);
  const hasBacklogs = backlogs > 0 || student.CGPA == null;
  const rawCgpa = student.CGPA ?? student.cgpa;
  const cgpaDisplay = hasBacklogs
    ? 'N/A (Withheld due to Backlogs)'
    : (rawCgpa != null ? Number(rawCgpa).toFixed(2) : 'N/A');

  const attendance = Number(
    student.Current_Semester_Attendance ?? student.currentSemesterAttendance ?? 0
  );
  const avgTestScore = getStudentAvgTestScore(student);
  const assignments = Number(
    student.Assignment_Completion_Percent ?? student.assignmentCompletionPercent ?? 0
  );

  const cgpaTier = categorizeCGPA(rawCgpa, backlogs, thresholds);
  const backlogsTier = categorizeBacklogs(backlogs, thresholds);
  const attendanceTier = categorizeAttendance(attendance, thresholds);
  const testTier = avgTestScore != null ? categorizeAvgTestScore(avgTestScore, thresholds) : 'High';
  const assignTier = categorizeAssignments(assignments, thresholds);

  const tierPillClass = (tier) => (
    tier === 'Low' ? 'status-low' : (tier === 'Medium' ? 'status-medium' : 'status-high')
  );

  // Risk-specific visual styles
  const riskColorMap = {
    high: {
      bg: '#fef2f2',
      border: '#f87171',
      badgeBg: '#dc2626',
      badgeText: '#ffffff',
      textColor: '#991b1b',
      label: 'HIGH RISK',
      desc: 'Your academic performance requires immediate attention. Focus on pending assignments, attendance, examination preparation, and backlogs. Seek guidance from your faculty to improve your academic progress.',
    },
    medium: {
      bg: '#fffbeb',
      border: '#fde047',
      badgeBg: '#d97706',
      badgeText: '#ffffff',
      textColor: '#92400e',
      label: 'MEDIUM RISK',
      desc: 'Your academic performance needs some improvement. Focus on the areas highlighted below and work consistently to improve your results.',
    },
    low: {
      bg: '#f0fdf4',
      border: '#86efac',
      badgeBg: '#16a34a',
      badgeText: '#ffffff',
      textColor: '#166534',
      label: 'LOW RISK',
      desc: 'Your overall academic performance is satisfactory. Maintain regular attendance, complete your coursework on time, and continue preparing well for examinations.',
    },
  };

  const riskStyle = riskColorMap[normalizedRisk] || riskColorMap.medium;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Academic_Report_Roll_${studentId}_${studentName.replace(/[^a-zA-Z0-9]/g, '_')}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 10mm 12mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 0;
      font-size: 11.5px;
      line-height: 1.4;
    }
    .report-wrapper {
      max-width: 800px;
      margin: 0 auto;
      padding: 6px 0;
    }
    /* Institutional Header */
    .inst-header {
      border-bottom: 2.5px solid #1e3a8a;
      padding-bottom: 8px;
      margin-bottom: 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .inst-branding {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .inst-crest {
      width: 44px;
      height: 44px;
      background: #1e3a8a;
      color: #ffffff;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 900;
      font-size: 22px;
      letter-spacing: -0.5px;
    }
    .inst-title-block h1 {
      margin: 0;
      font-size: 16px;
      font-weight: 800;
      color: #1e3a8a;
      letter-spacing: 0.2px;
      text-transform: uppercase;
    }
    .inst-title-block p {
      margin: 2px 0 0;
      font-size: 10.5px;
      font-weight: 600;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .inst-meta-box {
      text-align: right;
      font-size: 10px;
      color: #64748b;
      line-height: 1.35;
    }
    .inst-doc-id {
      font-family: Consolas, monospace;
      font-weight: 700;
      color: #1e3a8a;
      font-size: 10.5px;
    }

    /* Section Headings */
    .section-title {
      font-size: 12px;
      font-weight: 800;
      color: #1e293b;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-left: 3.5px solid #2563eb;
      padding-left: 8px;
      margin: 12px 0 6px 0;
    }

    /* Student Demographics Grid */
    .demo-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 10px;
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 6px;
      overflow: hidden;
    }
    .demo-table td {
      padding: 6px 10px;
      border: 1px solid #e2e8f0;
      font-size: 11px;
    }
    .demo-label {
      font-weight: 700;
      color: #475569;
      width: 22%;
      background: #f1f5f9;
    }
    .demo-val {
      color: #0f172a;
      font-weight: 600;
      width: 28%;
    }

    /* Primary Academic Indicators Table */
    .kpi-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 12px;
      font-size: 11px;
    }
    .kpi-table th {
      background: #1e3a8a;
      color: #ffffff;
      padding: 6px 8px;
      text-align: left;
      font-weight: 700;
      font-size: 10.5px;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      border: 1px solid #1e3a8a;
    }
    .kpi-table td {
      padding: 5px 8px;
      border: 1px solid #cbd5e1;
    }
    .kpi-table tr:nth-child(even) {
      background: #f8fafc;
    }
    .status-pill {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 4px;
      font-weight: 700;
      font-size: 10px;
      text-transform: uppercase;
    }
    .status-low {
      background: #dcfce7;
      color: #15803d;
      border: 1px solid #bbf7d0;
    }
    .status-medium {
      background: #fef3c7;
      color: #b45309;
      border: 1px solid #fde68a;
    }
    .status-high {
      background: #fee2e2;
      color: #b91c1c;
      border: 1px solid #fecaca;
    }

    /* ML Evaluation Box */
    .ml-eval-card {
      background: ${riskStyle.bg};
      border: 1.5px solid ${riskStyle.border};
      border-radius: 6px;
      padding: 10px 14px;
      margin-bottom: 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
    }
    .ml-eval-left {
      flex: 1;
    }
    .ml-eval-label {
      font-size: 9.5px;
      font-weight: 800;
      color: #64748b;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      margin-bottom: 2px;
    }
    .ml-eval-tier {
      font-size: 17px;
      font-weight: 900;
      color: ${riskStyle.textColor};
      margin: 0 0 3px 0;
      letter-spacing: 0.2px;
    }
    .ml-eval-desc {
      margin: 0;
      font-size: 11px;
      color: #334155;
      line-height: 1.35;
    }
    .ml-eval-badge-box {
      text-align: center;
      min-width: 140px;
      background: #ffffff;
      padding: 8px 10px;
      border-radius: 6px;
      border: 1px solid ${riskStyle.border};
    }
    .ml-badge-pill {
      background: ${riskStyle.badgeBg};
      color: ${riskStyle.badgeText};
      font-size: 12px;
      font-weight: 800;
      padding: 3px 10px;
      border-radius: 12px;
      display: inline-block;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .ml-model-name {
      display: block;
      margin-top: 4px;
      font-size: 9.5px;
      font-weight: 700;
      color: #475569;
    }
    .ml-model-acc {
      display: block;
      font-size: 9px;
      color: #059669;
      font-weight: 700;
    }

    /* Recommendations Section */
    .rec-grid {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 12px;
    }
    .rec-item {
      border: 1px solid #e2e8f0;
      border-left: 3.5px solid #2563eb;
      background: #fdfdfd;
      border-radius: 4px;
      padding: 6px 10px;
      page-break-inside: avoid;
    }
    .rec-item-critical {
      border-left-color: #ef4444;
      background: #fffafa;
    }
    .rec-item-warning {
      border-left-color: #f59e0b;
      background: #fffdf5;
    }
    .rec-item-good {
      border-left-color: #10b981;
      background: #f8fdf9;
    }
    .rec-header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 2px;
    }
    .rec-cat-title {
      font-size: 11px;
      font-weight: 800;
      color: #1e293b;
    }
    .rec-metric-text {
      font-size: 10px;
      font-weight: 600;
      color: #64748b;
      margin-left: 8px;
    }
    .rec-body {
      font-size: 10.5px;
      color: #334155;
      line-height: 1.35;
      margin: 0;
    }

    /* Sign-off & Verification Footer */
    .signoff-section {
      margin-top: 14px;
      border-top: 1px dashed #94a3b8;
      padding-top: 10px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      page-break-inside: avoid;
    }
    .signature-box {
      width: 44%;
      text-align: center;
    }
    .signature-line {
      border-bottom: 1px solid #334155;
      height: 32px;
      margin-bottom: 4px;
    }
    .signature-label {
      font-size: 10px;
      font-weight: 700;
      color: #1e293b;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    .signature-sub {
      font-size: 9px;
      color: #64748b;
    }
    .seal-box {
      width: 10%;
      text-align: center;
      font-size: 9px;
      color: #94a3b8;
      border: 1px dashed #cbd5e1;
      border-radius: 50%;
      height: 48px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      text-transform: uppercase;
    }

    /* Official Disclaimer */
    .report-footer-disclaimer {
      margin-top: 10px;
      padding-top: 6px;
      border-top: 1px solid #e2e8f0;
      font-size: 8.5px;
      color: #64748b;
      text-align: center;
      line-height: 1.3;
    }
  </style>
</head>
<body>
  <div class="report-wrapper">
    <!-- Header Block -->
    <header class="inst-header">
      <div class="inst-branding">
        <div class="inst-crest">&#127891;</div>
        <div class="inst-title-block">
          <h1>Student Academic Risk Prediction System</h1>
          <p>Official Academic Standing &amp; Risk Assessment Report</p>
        </div>
      </div>
      <div class="inst-meta-box">
        <div><strong>Document ID:</strong> <span class="inst-doc-id">${reportDocId}</span></div>
        <div><strong>Issuance Date:</strong> ${dateFormatted}</div>
        <div><strong>Generation Time:</strong> ${timeFormatted}</div>
      </div>
    </header>

    <!-- Student Profile Information -->
    <div class="section-title">1. Student Profile &amp; Demographics</div>
    <table class="demo-table">
      <tbody>
        <tr>
          <td class="demo-label">Student Name:</td>
          <td class="demo-val"><strong>${studentName}</strong></td>
          <td class="demo-label">Roll Number (ID):</td>
          <td class="demo-val"><strong style="font-family: Consolas, monospace;">${studentId}</strong></td>
        </tr>
        <tr>
          <td class="demo-label">Academic Program:</td>
          <td class="demo-val">B.Tech (Computer Engineering)</td>
          <td class="demo-label">Current Academic Standing:</td>
          <td class="demo-val">
            <span class="status-pill ${hasBacklogs ? 'status-high' : 'status-low'}">
              ${hasBacklogs ? 'Backlogs Active' : 'Regular / Progression Clear'}
            </span>
          </td>
        </tr>
      </tbody>
    </table>

    <!-- Core Academic Indicators Summary -->
    <div class="section-title">2. Core Academic Indicators &amp; Performance Metrics</div>
    <table class="kpi-table">
      <thead>
        <tr>
          <th style="width: 6%;">#</th>
          <th style="width: 48%;">Academic Indicator</th>
          <th style="width: 28%;">Recorded Value</th>
          <th style="width: 18%; text-align: center;">Risk Status</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>1</td>
          <td><strong>Cumulative Grade Point Average (CGPA)</strong></td>
          <td>
            <strong>${cgpaDisplay}</strong> ${!hasBacklogs && rawCgpa != null ? '<span style="color:#64748b;">/ 10.0</span>' : ''}
          </td>
          <td style="text-align: center;">
            <span class="status-pill ${hasBacklogs ? 'status-high' : tierPillClass(cgpaTier)}">
              ${hasBacklogs ? 'Withheld' : `${cgpaTier} Risk`}
            </span>
          </td>
        </tr>
        <tr>
          <td>2</td>
          <td><strong>Active Uncleared Backlogs</strong></td>
          <td>
            <strong>${backlogs} courses</strong>
          </td>
          <td style="text-align: center;">
            <span class="status-pill ${tierPillClass(backlogsTier)}">
              ${backlogsTier} Risk
            </span>
          </td>
        </tr>
        <tr>
          <td>3</td>
          <td><strong>Current Semester Attendance</strong></td>
          <td>
            <strong>${attendance.toFixed(1)}%</strong>
          </td>
          <td style="text-align: center;">
            <span class="status-pill ${tierPillClass(attendanceTier)}">
              ${attendanceTier} Risk
            </span>
          </td>
        </tr>
        <tr>
          <td>4</td>
          <td><strong>Internal &amp; Midterm Test Average</strong></td>
          <td>
            <strong>${avgTestScore != null ? `${avgTestScore.toFixed(1)}%` : 'N/A'}</strong>
          </td>
          <td style="text-align: center;">
            <span class="status-pill ${tierPillClass(testTier)}">
              ${testTier} Risk
            </span>
          </td>
        </tr>
        <tr>
          <td>5</td>
          <td><strong>Coursework Assignment Completion</strong></td>
          <td>
            <strong>${assignments.toFixed(1)}%</strong>
          </td>
          <td style="text-align: center;">
            <span class="status-pill ${tierPillClass(assignTier)}">
              ${assignTier} Risk
            </span>
          </td>
        </tr>
      </tbody>
    </table>

    <!-- Supervised ML Predictive Risk Assessment Panel -->
    <div class="section-title">3. Supervised Machine Learning Risk Assessment</div>
    <div class="ml-eval-card">
      <div class="ml-eval-left">
        <div class="ml-eval-label">Evaluated Academic Standing Risk Tier</div>
        <h3 class="ml-eval-tier">${riskStyle.label}</h3>
        <p class="ml-eval-desc">${riskStyle.desc}</p>
      </div>
      <div class="ml-eval-badge-box">
        <span class="ml-badge-pill">${riskStyle.label}</span>
        <span class="ml-model-name">${classifierModel}</span>
        <span class="ml-model-acc">Production Model &bull; 96% Baseline Accuracy</span>
      </div>
    </div>

    <!-- Category-wise Academic Recommendations -->
    <div class="section-title">4. Category-Wise Academic Guidance &amp; Placement Recommendations</div>
    <div class="rec-grid">
      ${evaluations.map((item, idx) => {
        const itemClass = item.status === 'critical' ? 'rec-item-critical' : (item.status === 'warning' ? 'rec-item-warning' : 'rec-item-good');
        const badgeClass = item.status === 'critical' ? 'status-high' : (item.status === 'warning' ? 'status-medium' : 'status-low');
        return `
          <div class="rec-item ${itemClass}">
            <div class="rec-header-row">
              <div>
                <span class="rec-cat-title">${idx + 1}. ${item.category} Recommendation</span>
                <span class="rec-metric-text">(${item.metric})</span>
              </div>
              <span class="status-pill ${badgeClass}">${item.statusLabel || (item.riskTier + ' Risk')}</span>
            </div>
            <p class="rec-body">${item.recommendation}</p>
          </div>
        `;
      }).join('')}
    </div>

    <!-- Official Sign-off Block -->
    <div class="signoff-section">
      <div class="signature-box">
        <div class="signature-line"></div>
        <div class="signature-label">Academic Proctor / Faculty Advisor</div>
        <div class="signature-sub">Department of Computer Engineering</div>
      </div>
      <div class="seal-box">
        Official<br>Seal
      </div>
      <div class="signature-box">
        <div class="signature-line"></div>
        <div class="signature-label">Head of Department / Dean of Academics</div>
        <div class="signature-sub">Academic Monitoring &amp; Student Welfare Cell</div>
      </div>
    </div>

    <!-- Report Verification Footer -->
    <footer class="report-footer-disclaimer">
      This academic standing report is automatically compiled by the Institutional Student Academic Risk Prediction System powered by Supervised Machine Learning. Valid for academic counseling, attendance tracking, and internal institutional mentoring. &bull; Generated on ${dateFormatted} at ${timeFormatted}.
    </footer>
  </div>
</body>
</html>`;
}
