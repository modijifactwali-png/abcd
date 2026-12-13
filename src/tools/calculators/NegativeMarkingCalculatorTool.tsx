import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BarChart3,
  Calculator,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  FolderOpen,
  Instagram,
  MessageCircle,
  RotateCcw,
  Send,
  Share2,
  XCircle,
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { downloadBlob, sanitizeBaseName } from '../../lib/fileUtils';
import { useToast } from '../../lib/toast';

export type ExamFolderId = 'ssc' | 'upsc' | 'banking' | 'railway' | 'engmed' | 'state';

export interface NegativeMarkingCalculatorToolProps {
  initialFolder?: ExamFolderId;
  initialPresetId?: string;
  shareUrlOverride?: string;
}

interface ExamPreset {
  id: string;
  folder: ExamFolderId;
  label: string;
  badge: string;
  totalQuestions: number;
  maxMarks: number;
  ratioValue: string;
  passingPct: number;
}

const EXAM_FOLDERS: Array<{ id: ExamFolderId; name: string; countLabel: string }> = [
  { id: 'ssc', name: 'SSC Exams', countLabel: '10' },
  { id: 'upsc', name: 'UPSC & Defence', countLabel: '7' },
  { id: 'banking', name: 'Banking & Insurance', countLabel: '6' },
  { id: 'railway', name: 'Railway (RRB)', countLabel: '6' },
  { id: 'engmed', name: 'JEE / NEET / GATE', countLabel: '4' },
  { id: 'state', name: 'Police / Teaching / State', countLabel: '8' },
];

const EXAM_PRESETS: ExamPreset[] = [
  // SSC Exams (Complete Suite)
  { id: 'ssc-cgl-t1', folder: 'ssc', label: 'SSC CGL Tier-1', badge: '100 Q · 200 M · -1/4', totalQuestions: 100, maxMarks: 200, ratioValue: '0.25', passingPct: 35 },
  { id: 'ssc-cgl-t2', folder: 'ssc', label: 'SSC CGL Tier-2 (Paper-1)', badge: '130 Q · 390 M · -1/3', totalQuestions: 130, maxMarks: 390, ratioValue: '0.3333333333', passingPct: 35 },
  { id: 'ssc-chsl-t1', folder: 'ssc', label: 'SSC CHSL Tier-1', badge: '100 Q · 200 M · -1/4', totalQuestions: 100, maxMarks: 200, ratioValue: '0.25', passingPct: 35 },
  { id: 'ssc-chsl-t2', folder: 'ssc', label: 'SSC CHSL Tier-2', badge: '120 Q · 360 M · -1/3', totalQuestions: 120, maxMarks: 360, ratioValue: '0.3333333333', passingPct: 35 },
  { id: 'ssc-mts', folder: 'ssc', label: 'SSC MTS (Session-2)', badge: '50 Q · 150 M · -1/3', totalQuestions: 50, maxMarks: 150, ratioValue: '0.3333333333', passingPct: 33 },
  { id: 'ssc-gd', folder: 'ssc', label: 'SSC GD Constable', badge: '80 Q · 160 M · -0.25 (1/8)', totalQuestions: 80, maxMarks: 160, ratioValue: '0.125', passingPct: 35 },
  { id: 'ssc-cpo', folder: 'ssc', label: 'SSC CPO Paper-1', badge: '200 Q · 200 M · -1/4', totalQuestions: 200, maxMarks: 200, ratioValue: '0.25', passingPct: 35 },
  { id: 'ssc-steno', folder: 'ssc', label: 'SSC Stenographer', badge: '200 Q · 200 M · -1/4', totalQuestions: 200, maxMarks: 200, ratioValue: '0.25', passingPct: 35 },
  { id: 'ssc-je', folder: 'ssc', label: 'SSC JE Paper-1', badge: '200 Q · 200 M · -1/4', totalQuestions: 200, maxMarks: 200, ratioValue: '0.25', passingPct: 35 },
  { id: 'ssc-sel', folder: 'ssc', label: 'SSC Selection Post', badge: '100 Q · 200 M · -1/4', totalQuestions: 100, maxMarks: 200, ratioValue: '0.25', passingPct: 35 },

  // UPSC & Defence
  { id: 'upsc-gs', folder: 'upsc', label: 'UPSC CSE Prelims (GS-1)', badge: '100 Q · 200 M · -1/3', totalQuestions: 100, maxMarks: 200, ratioValue: '0.3333333333', passingPct: 45 },
  { id: 'upsc-csat', folder: 'upsc', label: 'UPSC CSAT (GS-2)', badge: '80 Q · 200 M · -1/3', totalQuestions: 80, maxMarks: 200, ratioValue: '0.3333333333', passingPct: 33 },
  { id: 'nda-math', folder: 'upsc', label: 'UPSC NDA (Maths)', badge: '120 Q · 300 M · -1/3', totalQuestions: 120, maxMarks: 300, ratioValue: '0.3333333333', passingPct: 25 },
  { id: 'nda-gat', folder: 'upsc', label: 'UPSC NDA (GAT)', badge: '150 Q · 600 M · -1/3', totalQuestions: 150, maxMarks: 600, ratioValue: '0.3333333333', passingPct: 25 },
  { id: 'cds', folder: 'upsc', label: 'UPSC CDS (GK / Eng)', badge: '120 Q · 100 M · -1/3', totalQuestions: 120, maxMarks: 100, ratioValue: '0.3333333333', passingPct: 20 },
  { id: 'afcat', folder: 'upsc', label: 'AFCAT', badge: '100 Q · 300 M · -1/3', totalQuestions: 100, maxMarks: 300, ratioValue: '0.3333333333', passingPct: 50 },
  { id: 'capf', folder: 'upsc', label: 'UPSC CAPF AC (Paper-1)', badge: '125 Q · 250 M · -1/3', totalQuestions: 125, maxMarks: 250, ratioValue: '0.3333333333', passingPct: 45 },

  // Banking & Insurance
  { id: 'ibps-po', folder: 'banking', label: 'IBPS PO Prelims', badge: '100 Q · 100 M · -1/4', totalQuestions: 100, maxMarks: 100, ratioValue: '0.25', passingPct: 40 },
  { id: 'sbi-po', folder: 'banking', label: 'SBI PO Prelims', badge: '100 Q · 100 M · -1/4', totalQuestions: 100, maxMarks: 100, ratioValue: '0.25', passingPct: 40 },
  { id: 'ibps-clerk', folder: 'banking', label: 'IBPS / SBI Clerk', badge: '100 Q · 100 M · -1/4', totalQuestions: 100, maxMarks: 100, ratioValue: '0.25', passingPct: 40 },
  { id: 'ibps-rrb', folder: 'banking', label: 'IBPS RRB PO / Clerk', badge: '80 Q · 80 M · -1/4', totalQuestions: 80, maxMarks: 80, ratioValue: '0.25', passingPct: 40 },
  { id: 'rbi-b', folder: 'banking', label: 'RBI Grade B Phase-1', badge: '200 Q · 200 M · -1/4', totalQuestions: 200, maxMarks: 200, ratioValue: '0.25', passingPct: 40 },
  { id: 'lic-aao', folder: 'banking', label: 'LIC AAO Prelims', badge: '70 Q · 70 M · No Neg', totalQuestions: 70, maxMarks: 70, ratioValue: '0', passingPct: 45 },

  // Railway (RRB)
  { id: 'rrb-ntpc-1', folder: 'railway', label: 'RRB NTPC CBT-1', badge: '100 Q · 100 M · -1/3', totalQuestions: 100, maxMarks: 100, ratioValue: '0.3333333333', passingPct: 40 },
  { id: 'rrb-ntpc-2', folder: 'railway', label: 'RRB NTPC CBT-2', badge: '120 Q · 120 M · -1/3', totalQuestions: 120, maxMarks: 120, ratioValue: '0.3333333333', passingPct: 40 },
  { id: 'rrb-groupd', folder: 'railway', label: 'RRB Group D', badge: '100 Q · 100 M · -1/3', totalQuestions: 100, maxMarks: 100, ratioValue: '0.3333333333', passingPct: 40 },
  { id: 'rrb-alp', folder: 'railway', label: 'RRB ALP CBT-1', badge: '75 Q · 75 M · -1/3', totalQuestions: 75, maxMarks: 75, ratioValue: '0.3333333333', passingPct: 40 },
  { id: 'rrb-je', folder: 'railway', label: 'RRB JE CBT-1', badge: '100 Q · 100 M · -1/3', totalQuestions: 100, maxMarks: 100, ratioValue: '0.3333333333', passingPct: 40 },
  { id: 'rpf', folder: 'railway', label: 'RPF SI / Constable', badge: '120 Q · 120 M · -1/3', totalQuestions: 120, maxMarks: 120, ratioValue: '0.3333333333', passingPct: 35 },

  // Engineering & Medical
  { id: 'jee-main', folder: 'engmed', label: 'JEE Main', badge: '75 Q · 300 M · -1/4', totalQuestions: 75, maxMarks: 300, ratioValue: '0.25', passingPct: 33 },
  { id: 'neet-ug', folder: 'engmed', label: 'NEET UG', badge: '180 Q · 720 M · -1/4', totalQuestions: 180, maxMarks: 720, ratioValue: '0.25', passingPct: 40 },
  { id: 'gate', folder: 'engmed', label: 'GATE', badge: '65 Q · 100 M · -1/3', totalQuestions: 65, maxMarks: 100, ratioValue: '0.3333333333', passingPct: 33 },
  { id: 'cuet-ug', folder: 'engmed', label: 'CUET UG', badge: '50 Q · 250 M · -1/5', totalQuestions: 50, maxMarks: 250, ratioValue: '0.2', passingPct: 33 },

  // Teaching, Law, Police & State PCS
  { id: 'up-police', folder: 'state', label: 'UP Police Constable', badge: '150 Q · 300 M · -1/4', totalQuestions: 150, maxMarks: 300, ratioValue: '0.25', passingPct: 35 },
  { id: 'delhi-police', folder: 'state', label: 'Delhi Police Constable', badge: '100 Q · 100 M · -1/4', totalQuestions: 100, maxMarks: 100, ratioValue: '0.25', passingPct: 35 },
  { id: 'uppsc', folder: 'state', label: 'UPPSC PCS Prelims', badge: '150 Q · 200 M · -1/3', totalQuestions: 150, maxMarks: 200, ratioValue: '0.3333333333', passingPct: 40 },
  { id: 'bpsc', folder: 'state', label: 'BPSC Prelims', badge: '150 Q · 150 M · -1/3', totalQuestions: 150, maxMarks: 150, ratioValue: '0.3333333333', passingPct: 40 },
  { id: 'ctet', folder: 'state', label: 'CTET', badge: '150 Q · 150 M · No Neg', totalQuestions: 150, maxMarks: 150, ratioValue: '0', passingPct: 60 },
  { id: 'ugc-net', folder: 'state', label: 'UGC NET', badge: '150 Q · 300 M · No Neg', totalQuestions: 150, maxMarks: 300, ratioValue: '0', passingPct: 40 },
  { id: 'clat', folder: 'state', label: 'CLAT UG', badge: '120 Q · 120 M · -1/4', totalQuestions: 120, maxMarks: 120, ratioValue: '0.25', passingPct: 40 },
  { id: 'cat', folder: 'state', label: 'CAT (MBA)', badge: '66 Q · 198 M · -1/3', totalQuestions: 66, maxMarks: 198, ratioValue: '0.3333333333', passingPct: 40 },
];

const RATIO_OPTIONS: Array<{ value: string; label: string; fractionText: string }> = [
  { value: '0', label: 'No Negative Marking (0)', fractionText: '0' },
  { value: '0.125', label: '1/8 (0.125 — SSC GD)', fractionText: '1/8' },
  { value: '0.2', label: '1/5 (0.20 — CUET)', fractionText: '1/5' },
  { value: '0.25', label: '1/4 (0.25 — SSC/JEE/NEET/Bank)', fractionText: '1/4' },
  { value: '0.3333333333', label: '1/3 (0.33 — UPSC/RRB/CGL T2)', fractionText: '1/3' },
  { value: '0.5', label: '1/2 (0.50 per mark)', fractionText: '1/2' },
  { value: '0.1666666667', label: '1/6 (0.17 per mark)', fractionText: '1/6' },
  { value: '0.6666666667', label: '2/3 (0.67 per mark)', fractionText: '2/3' },
  { value: '1', label: '1/1 (Full deduction)', fractionText: '1/1' },
  { value: 'custom', label: 'Custom Deduction (marks/wrong)', fractionText: 'Custom' },
];

function fmtNum(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '0';
  const rounded = Math.round(n * Math.pow(10, decimals)) / Math.pow(10, decimals);
  return Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(decimals).replace(/0+$/, '').replace(/\.$/, '');
}

interface ValidCalc {
  valid: true;
  totalQuestions: number;
  maxMarks: number;
  attempted: number;
  correct: number;
  wrong: number;
  unattempted: number;
  marksPerQuestion: number;
  penaltyPerWrong: number;
  positiveMarks: number;
  negativeMarks: number;
  finalScore: number;
  percentage: number;
  accuracyPct: number;
  passThreshold: number;
  passed: boolean;
  ratioLabel: string;
}

/**
 * Renders a crisp high-resolution 1200×1560 Score Sheet PNG containing:
 * Header, Exam & Student Name, Final Score + Percentage + Pass/Fail Stamp,
 * Full Pie / Donut Chart, Marks Bar Graph, Complete Breakdown Table, and Formula!
 */
async function renderScoreSheetBlob(
  calc: ValidCalc,
  examTitle: string,
  studentName: string
): Promise<Blob> {
  const W = 1200;
  const H = 1560;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable');

  const roundRect = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  // Clean crisp light sheet background
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, W, H);

  // Top Accent Header Card
  roundRect(48, 44, W - 96, 172, 24);
  const grad = ctx.createLinearGradient(48, 44, W - 48, 216);
  grad.addColorStop(0, '#0F172A');
  grad.addColorStop(1, '#1E3A8A');
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.fillStyle = '#93C5FD';
  ctx.font = '700 18px sans-serif';
  ctx.fillText('TOOLIXOO · EXAM NEGATIVE MARKING SCORE SHEET', 88, 92);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 38px sans-serif';
  ctx.fillText(examTitle || 'Competitive Exam Score Report', 88, 146);

  const metaLine = [
    studentName.trim() ? `Student: ${studentName.trim()}` : null,
    `Date: ${new Date().toLocaleDateString()}`,
    `Negative Ratio: ${calc.ratioLabel}`,
  ]
    .filter(Boolean)
    .join('   ·   ');
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 20px sans-serif';
  ctx.fillText(metaLine, 88, 188);

  // Pass / Fail Badge on right of header
  const badgeColor = calc.passed ? '#16A34A' : '#DC2626';
  roundRect(W - 250, 86, 162, 68, 16);
  ctx.fillStyle = badgeColor;
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(calc.passed ? 'PASS' : 'FAIL', W - 169, 130);
  ctx.textAlign = 'left';

  // HERO KPI ROW (Final Score | Percentage | Accuracy)
  const kpis = [
    {
      label: 'FINAL SCORE',
      value: `${fmtNum(calc.finalScore)} / ${fmtNum(calc.maxMarks)}`,
      sub: `+${fmtNum(calc.positiveMarks)} earned · -${fmtNum(calc.negativeMarks)} penalty`,
      color: '#0F172A',
    },
    {
      label: 'PERCENTAGE',
      value: `${fmtNum(calc.percentage)}%`,
      sub: `Passing cutoff: ${fmtNum(calc.passThreshold)}%`,
      color: '#2563EB',
    },
    {
      label: 'ACCURACY RATE',
      value: `${fmtNum(calc.accuracyPct, 1)}%`,
      sub: `${calc.correct} correct out of ${calc.attempted} attempted`,
      color: '#16A34A',
    },
  ];

  const cardW = (W - 96 - 40) / 3;
  kpis.forEach((k, idx) => {
    const cx = 48 + idx * (cardW + 20);
    roundRect(cx, 244, cardW, 148, 20);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '700 16px sans-serif';
    ctx.fillText(k.label, cx + 26, 282);

    ctx.fillStyle = k.color;
    ctx.font = '800 36px sans-serif';
    ctx.fillText(k.value, cx + 26, 332);

    ctx.fillStyle = '#64748B';
    ctx.font = '500 16px sans-serif';
    ctx.fillText(k.sub, cx + 26, 368);
  });

  // MIDDLE SECTION: PIE / DONUT CHART (LEFT) + MARKS BAR GRAPH (RIGHT)
  const midY = 420;
  const midH = 470;
  const halfW = (W - 96 - 24) / 2;

  // Left Card: Pie / Donut Chart
  roundRect(48, midY, halfW, midH, 20);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 24px sans-serif';
  ctx.fillText('Question Breakdown (Pie Chart)', 76, midY + 48);

  const pieCx = 48 + halfW / 2;
  const pieCy = midY + 215;
  const pieR = 112;
  const totalQ = Math.max(1, calc.totalQuestions);
  const slices = [
    { label: 'Correct', val: calc.correct, color: '#16A34A' },
    { label: 'Wrong', val: calc.wrong, color: '#EF4444' },
    { label: 'Unattempted', val: calc.unattempted, color: '#94A3B8' },
  ];

  let startAngle = -Math.PI / 2;
  for (const sl of slices) {
    if (sl.val <= 0) continue;
    const sweep = (sl.val / totalQ) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(pieCx, pieCy);
    ctx.arc(pieCx, pieCy, pieR, startAngle, startAngle + sweep);
    ctx.closePath();
    ctx.fillStyle = sl.color;
    ctx.fill();
    startAngle += sweep;
  }

  // Donut inner cutout
  ctx.beginPath();
  ctx.arc(pieCx, pieCy, 64, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0F172A';
  ctx.font = '800 28px sans-serif';
  ctx.fillText(`${calc.attempted}/${calc.totalQuestions}`, pieCx, pieCy + 4);
  ctx.fillStyle = '#64748B';
  ctx.font = '600 15px sans-serif';
  ctx.fillText('Attempted', pieCx, pieCy + 28);
  ctx.textAlign = 'left';

  // Pie Legend
  const legY = midY + 372;
  slices.forEach((sl, i) => {
    const lx = 76 + i * 172;
    ctx.fillStyle = sl.color;
    roundRect(lx, legY, 16, 16, 4);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 17px sans-serif';
    ctx.fillText(`${sl.label}: ${sl.val}`, lx + 24, legY + 14);
    ctx.fillStyle = '#64748B';
    ctx.font = '600 15px sans-serif';
    ctx.fillText(`(${fmtNum((sl.val / totalQ) * 100, 1)}%)`, lx + 24, legY + 38);
  });

  // Right Card: Marks Comparison Bar Graph
  const rightX = 48 + halfW + 24;
  roundRect(rightX, midY, halfW, midH, 20);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 24px sans-serif';
  ctx.fillText('Marks Analysis (Bar Graph)', rightX + 28, midY + 48);

  const chartLeft = rightX + 42;
  const chartBottom = midY + 380;
  const chartHeight = 250;
  const maxVal = Math.max(1, calc.maxMarks, calc.positiveMarks, Math.abs(calc.finalScore));

  // Subtle horizontal gridlines
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  for (let g = 0; g <= 4; g++) {
    const gy = chartBottom - (g / 4) * chartHeight;
    ctx.beginPath();
    ctx.moveTo(chartLeft, gy);
    ctx.lineTo(rightX + halfW - 30, gy);
    ctx.stroke();
  }

  const bars = [
    { label: 'Max Marks', val: calc.maxMarks, color: '#64748B', sign: '' },
    { label: 'Positive', val: calc.positiveMarks, color: '#16A34A', sign: '+' },
    { label: 'Penalty', val: calc.negativeMarks, color: '#EF4444', sign: '-' },
    { label: 'Final Score', val: Math.max(0, calc.finalScore), color: '#2563EB', sign: calc.finalScore < 0 ? '-' : '' },
  ];

  const barAreaW = halfW - 92;
  const barSlotW = barAreaW / bars.length;
  const barW = 68;

  bars.forEach((b, i) => {
    const bx = chartLeft + i * barSlotW + (barSlotW - barW) / 2;
    const bh = Math.max(6, (b.val / maxVal) * chartHeight);
    const by = chartBottom - bh;

    roundRect(bx, by, barW, bh, 10);
    ctx.fillStyle = b.color;
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 18px sans-serif';
    const valTxt =
      b.label === 'Final Score' ? fmtNum(calc.finalScore) : `${b.sign}${fmtNum(b.val)}`;
    ctx.fillText(valTxt, bx + barW / 2, by - 12);

    ctx.fillStyle = '#475569';
    ctx.font = '700 16px sans-serif';
    ctx.fillText(b.label, bx + barW / 2, chartBottom + 32);
    ctx.textAlign = 'left';
  });

  // DETAILED METRICS SUMMARY TABLE
  const tblY = 918;
  roundRect(48, tblY, W - 96, 390, 20);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '800 24px sans-serif';
  ctx.fillText('Detailed Exam Score Breakdown', 76, tblY + 48);

  const rows: Array<[string, string, string, string]> = [
    ['Total Questions', String(calc.totalQuestions), 'Maximum Marks', fmtNum(calc.maxMarks)],
    ['Attempted Questions', String(calc.attempted), 'Unattempted Questions', String(calc.unattempted)],
    ['Correct Answers', String(calc.correct), 'Wrong Answers', String(calc.wrong)],
    ['Marks per Question', `+${fmtNum(calc.marksPerQuestion)}`, 'Penalty per Wrong Answer', `-${fmtNum(calc.penaltyPerWrong)} (${calc.ratioLabel})`],
    ['Total Positive Marks', `+${fmtNum(calc.positiveMarks)}`, 'Total Negative Deduction', `-${fmtNum(calc.negativeMarks)}`],
    ['Net Final Score', `${fmtNum(calc.finalScore)} / ${fmtNum(calc.maxMarks)}`, 'Final Percentage & Status', `${fmtNum(calc.percentage)}% (${calc.passed ? 'PASS' : 'FAIL'})`],
  ];

  rows.forEach((r, idx) => {
    const ry = tblY + 76 + idx * 48;
    if (idx % 2 === 0) {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(68, ry - 26, W - 136, 44);
    }
    ctx.fillStyle = '#475569';
    ctx.font = '600 18px sans-serif';
    ctx.fillText(r[0], 84, ry + 2);
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 18px sans-serif';
    ctx.fillText(r[1], 360, ry + 2);

    ctx.fillStyle = '#475569';
    ctx.font = '600 18px sans-serif';
    ctx.fillText(r[2], 610, ry + 2);
    ctx.fillStyle = idx === 5 ? (calc.passed ? '#16A34A' : '#DC2626') : '#0F172A';
    ctx.font = '800 18px sans-serif';
    ctx.fillText(r[3], 890, ry + 2);
  });

  // STEP-BY-STEP FORMULA FOOTER CARD
  const formY = 1334;
  roundRect(48, formY, W - 96, 138, 20);
  ctx.fillStyle = '#EFF6FF';
  ctx.fill();
  ctx.strokeStyle = '#BFDBFE';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#1E3A8A';
  ctx.font = '800 20px sans-serif';
  ctx.fillText('Formula Verification', 76, formY + 42);

  ctx.fillStyle = '#1E293B';
  ctx.font = '600 19px monospace';
  ctx.fillText(
    `Correct = ${calc.attempted} - ${calc.wrong} = ${calc.correct}   |   Marks/Q = ${fmtNum(calc.maxMarks)} / ${calc.totalQuestions} = ${fmtNum(calc.marksPerQuestion)}`,
    76,
    formY + 80
  );
  ctx.fillText(
    `Final Score = (${calc.correct} × ${fmtNum(calc.marksPerQuestion)}) - (${calc.wrong} × ${fmtNum(calc.penaltyPerWrong)}) = ${fmtNum(calc.positiveMarks)} - ${fmtNum(calc.negativeMarks)} = ${fmtNum(calc.finalScore)} (${fmtNum(calc.percentage)}%)`,
    76,
    formY + 112
  );

  // Subtle Toolixoo Branding Footer
  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748B';
  ctx.font = '600 17px sans-serif';
  ctx.fillText('Generated free on Toolixoo.com — Negative Marking Calculator', W / 2, H - 34);
  ctx.textAlign = 'left';

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to generate score sheet image'));
    }, 'image/png');
  });
}

export function NegativeMarkingCalculatorTool({
  initialFolder,
  initialPresetId,
  shareUrlOverride,
}: NegativeMarkingCalculatorToolProps = {}) {
  const { showToast } = useToast();

  const defaultPreset =
    EXAM_PRESETS.find((p) => p.id === initialPresetId) ??
    EXAM_PRESETS.find((p) => p.id === 'ssc-cgl-t1')!;
  const canonicalShareUrl = shareUrlOverride || 'https://toolixoo.com/negative-marking-calculator/';

  // Folder & Exam Selection
  const [activeFolder, setActiveFolder] = useState<ExamFolderId>(
    initialFolder ?? defaultPreset.folder
  );
  const [activePresetId, setActivePresetId] = useState<string>(defaultPreset.id);
  const [customExamName, setCustomExamName] = useState<string>(defaultPreset.label);
  const [studentName, setStudentName] = useState<string>('');

  // Exam Score Inputs
  const [totalQuestions, setTotalQuestions] = useState<string>(String(defaultPreset.totalQuestions));
  const [maxMarks, setMaxMarks] = useState<string>(String(defaultPreset.maxMarks));
  const [attemptedQuestions, setAttemptedQuestions] = useState<string>(
    String(Math.round(defaultPreset.totalQuestions * 0.78))
  );
  const [wrongAnswers, setWrongAnswers] = useState<string>(
    String(Math.round(defaultPreset.totalQuestions * 0.14))
  );
  const [ratioOption, setRatioOption] = useState<string>(defaultPreset.ratioValue);
  const [customPenaltyMarks, setCustomPenaltyMarks] = useState<string>('0.5');
  const [passingPct, setPassingPct] = useState<string>(String(defaultPreset.passingPct));
  const [hasCalculated, setHasCalculated] = useState<boolean>(true);
  const [exportingSheet, setExportingSheet] = useState<boolean>(false);

  const folderExams = useMemo(
    () => EXAM_PRESETS.filter((p) => p.folder === activeFolder),
    [activeFolder]
  );

  const applyPreset = (preset: ExamPreset) => {
    setActivePresetId(preset.id);
    setCustomExamName(preset.label);
    setTotalQuestions(String(preset.totalQuestions));
    setMaxMarks(String(preset.maxMarks));
    setRatioOption(preset.ratioValue);
    setPassingPct(String(preset.passingPct));

    const prevAtt = Number(attemptedQuestions) || 0;
    const clampedAtt = Math.min(prevAtt > 0 ? prevAtt : Math.round(preset.totalQuestions * 0.78), preset.totalQuestions);
    const prevWrong = Number(wrongAnswers) || 0;
    const clampedWrong = Math.min(prevWrong, clampedAtt);
    setAttemptedQuestions(String(clampedAtt));
    setWrongAnswers(String(clampedWrong));
    setHasCalculated(true);
  };

  const handleClear = () => {
    setActivePresetId('');
    setCustomExamName('');
    setStudentName('');
    setTotalQuestions('');
    setMaxMarks('');
    setAttemptedQuestions('');
    setWrongAnswers('');
    setRatioOption('0.25');
    setCustomPenaltyMarks('0.5');
    setPassingPct('33');
    setHasCalculated(false);
  };

  const calculation = useMemo<ValidCalc | { valid: false; error: string }>(() => {
    const tq = Number(totalQuestions);
    const mm = Number(maxMarks);
    const att = Number(attemptedQuestions);
    const wr = Number(wrongAnswers);
    const pass = Number(passingPct);

    if (!totalQuestions.trim() || !maxMarks.trim() || !attemptedQuestions.trim() || !wrongAnswers.trim()) {
      return { valid: false, error: '' };
    }
    if (!Number.isFinite(tq) || tq <= 0 || !Number.isInteger(tq)) {
      return { valid: false, error: 'Total Questions must be a positive whole number.' };
    }
    if (!Number.isFinite(mm) || mm <= 0) {
      return { valid: false, error: 'Maximum Marks must be greater than 0.' };
    }
    if (!Number.isFinite(att) || att < 0 || !Number.isInteger(att)) {
      return { valid: false, error: 'Attempted Questions must be 0 or a positive whole number.' };
    }
    if (att > tq) {
      return { valid: false, error: `Attempted Questions (${att}) cannot exceed Total Questions (${tq}).` };
    }
    if (!Number.isFinite(wr) || wr < 0 || !Number.isInteger(wr)) {
      return { valid: false, error: 'Wrong Answers must be 0 or a positive whole number.' };
    }
    if (wr > att) {
      return { valid: false, error: `Wrong Answers (${wr}) cannot exceed Attempted Questions (${att}).` };
    }

    const correct = att - wr;
    const unattempted = tq - att;
    const marksPerQuestion = mm / tq;

    let penaltyPerWrong = 0;
    if (ratioOption === 'custom') {
      const cp = Number(customPenaltyMarks);
      if (!Number.isFinite(cp) || cp < 0) {
        return { valid: false, error: 'Custom negative marks per wrong answer must be 0 or greater.' };
      }
      penaltyPerWrong = cp;
    } else {
      const ratioNum = Number(ratioOption) || 0;
      penaltyPerWrong = marksPerQuestion * ratioNum;
    }

    const positiveMarks = correct * marksPerQuestion;
    const negativeMarks = wr * penaltyPerWrong;
    const finalScore = positiveMarks - negativeMarks;
    const percentage = (finalScore / mm) * 100;
    const accuracyPct = att > 0 ? (correct / att) * 100 : 0;
    const passThreshold = Number.isFinite(pass) && pass >= 0 && pass <= 100 ? pass : 33;
    const passed = percentage >= passThreshold;
    const ratioMeta = RATIO_OPTIONS.find((r) => r.value === ratioOption);

    return {
      valid: true,
      totalQuestions: tq,
      maxMarks: mm,
      attempted: att,
      correct,
      wrong: wr,
      unattempted,
      marksPerQuestion,
      penaltyPerWrong,
      positiveMarks,
      negativeMarks,
      finalScore,
      percentage,
      accuracyPct,
      passThreshold,
      passed,
      ratioLabel: ratioMeta?.fractionText ?? 'Custom',
    };
  }, [totalQuestions, maxMarks, attemptedQuestions, wrongAnswers, ratioOption, customPenaltyMarks, passingPct]);

  const buildShareText = (calc: ValidCalc) => {
    const title = customExamName.trim() || 'Exam Score';
    const who = studentName.trim() ? ` (${studentName.trim()})` : '';
    return [
      `📊 ${title}${who} — Score Card`,
      `✅ Final Score: ${fmtNum(calc.finalScore)} / ${fmtNum(calc.maxMarks)} (${fmtNum(calc.percentage)}%)`,
      `🏆 Status: ${calc.passed ? 'PASS' : 'FAIL'} | 🎯 Accuracy: ${fmtNum(calc.accuracyPct, 1)}%`,
      `📝 Correct: ${calc.correct} | ❌ Wrong: ${calc.wrong} | ⏭️ Skipped: ${calc.unattempted}`,
      `➕ Positive: +${fmtNum(calc.positiveMarks)} | ➖ Negative (${calc.ratioLabel}): -${fmtNum(calc.negativeMarks)}`,
      `Check yours free: ${canonicalShareUrl}`,
    ].join('\n');
  };

  const handleCopySummary = async () => {
    if (!calculation.valid) return;
    try {
      await navigator.clipboard.writeText(buildShareText(calculation));
      showToast('Score summary copied to clipboard');
    } catch {
      showToast('Unable to copy automatically', 'info');
    }
  };

  const handleDownloadPngSheet = async () => {
    if (!calculation.valid) return;
    setExportingSheet(true);
    try {
      const blob = await renderScoreSheetBlob(
        calculation,
        customExamName.trim() || 'Exam Score Report',
        studentName
      );
      const base = sanitizeBaseName(customExamName.trim() || 'exam-score-sheet');
      downloadBlob(blob, `${base}-score-sheet.png`);
      showToast('Full Score Sheet (PNG with Pie Chart & Graph) downloaded!');
    } catch {
      showToast('Could not export score sheet image', 'info');
    } finally {
      setExportingSheet(false);
    }
  };

  const handleDownloadPdfSheet = async () => {
    if (!calculation.valid) return;
    setExportingSheet(true);
    try {
      const pngBlob = await renderScoreSheetBlob(
        calculation,
        customExamName.trim() || 'Exam Score Report',
        studentName
      );
      const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
      const pdfDoc = await PDFDocument.create();
      const embedded = await pdfDoc.embedPng(pngBytes);
      // Standard A4 Portrait (595.28 × 841.89 pt)
      const page = pdfDoc.addPage([595.28, 841.89]);
      const margin = 20;
      const maxW = page.getWidth() - margin * 2;
      const maxH = page.getHeight() - margin * 2;
      const scale = Math.min(maxW / embedded.width, maxH / embedded.height);
      const drawW = embedded.width * scale;
      const drawH = embedded.height * scale;
      page.drawImage(embedded, {
        x: (page.getWidth() - drawW) / 2,
        y: (page.getHeight() - drawH) / 2,
        width: drawW,
        height: drawH,
      });
      const pdfBytes = await pdfDoc.save();
      const pdfBlob = new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' });
      const base = sanitizeBaseName(customExamName.trim() || 'exam-score-sheet');
      downloadBlob(pdfBlob, `${base}-score-sheet.pdf`);
      showToast('Full Score Sheet PDF downloaded!');
    } catch {
      showToast('Could not generate PDF score sheet', 'info');
    } finally {
      setExportingSheet(false);
    }
  };

  const handleInstagramShare = async () => {
    if (!calculation.valid) return;
    setExportingSheet(true);
    try {
      const blob = await renderScoreSheetBlob(
        calculation,
        customExamName.trim() || 'Exam Score Report',
        studentName
      );
      const text = buildShareText(calculation);
      const file = new File(
        [blob],
        `${sanitizeBaseName(customExamName.trim() || 'score-sheet')}.png`,
        { type: 'image/png' }
      );
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `${customExamName.trim() || 'Exam'} Score Sheet`,
          text,
          files: [file],
        });
        return;
      }
      // Desktop fallback: download crisp score sheet PNG + copy Instagram caption
      downloadBlob(blob, `${sanitizeBaseName(customExamName.trim() || 'score-sheet')}-instagram.png`);
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        // ignore
      }
      showToast('Score Card PNG downloaded & caption copied — share directly on Instagram Story or Post!');
    } catch {
      // user cancelled share sheet
    } finally {
      setExportingSheet(false);
    }
  };

  const handleNativeShare = async () => {
    if (!calculation.valid) return;
    const text = buildShareText(calculation);
    try {
      const blob = await renderScoreSheetBlob(
        calculation,
        customExamName.trim() || 'Exam Score Report',
        studentName
      );
      const file = new File(
        [blob],
        `${sanitizeBaseName(customExamName.trim() || 'score-sheet')}.png`,
        { type: 'image/png' }
      );
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `${customExamName.trim() || 'Exam'} Score Sheet`,
          text,
          files: [file],
        });
        return;
      }
      if (navigator.share) {
        await navigator.share({
          title: `${customExamName.trim() || 'Exam'} Score Sheet`,
          text,
          url: canonicalShareUrl,
        });
        return;
      }
      await navigator.clipboard.writeText(text);
      showToast('Score summary copied to clipboard!');
    } catch {
      // cancelled
    }
  };

  const chartData = useMemo(() => {
    if (!calculation.valid) return null;
    const radius = 58;
    const circumference = 2 * Math.PI * radius;
    const total = Math.max(1, calculation.totalQuestions);
    const correctFrac = calculation.correct / total;
    const wrongFrac = calculation.wrong / total;
    const unattFrac = calculation.unattempted / total;

    return {
      radius,
      circumference,
      correctLen: correctFrac * circumference,
      wrongLen: wrongFrac * circumference,
      unattLen: unattFrac * circumference,
      correctPct: correctFrac * 100,
      wrongPct: wrongFrac * 100,
      unattPct: unattFrac * 100,
    };
  }, [calculation]);

  const encodedShareText = calculation.valid ? encodeURIComponent(buildShareText(calculation)) : '';
  const shareUrl = encodeURIComponent(canonicalShareUrl);

  return (
    <div className="space-y-6">
      {/* Categorized Exam Folders (SSC, UPSC, Banking, Railway, JEE/NEET, Police/State) */}
      <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="inline-flex items-center gap-2 text-xs font-bold text-[#0F172A]">
            <FolderOpen className="h-4 w-4 text-[#2563EB]" aria-hidden="true" />
            Choose Exam Folder &amp; Exam Pattern (Auto-Fills Exact Marking Scheme)
          </p>
          <span className="text-[11px] font-medium text-[#64748B]">
            {EXAM_PRESETS.length} exams organized by folder
          </span>
        </div>

        {/* Folder Tabs */}
        <div className="flex flex-wrap gap-2">
          {EXAM_FOLDERS.map((folder) => {
            const isOpen = activeFolder === folder.id;
            return (
              <button
                key={folder.id}
                type="button"
                onClick={() => setActiveFolder(folder.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition-all cursor-pointer ${
                  isOpen
                    ? 'border-[#2563EB] bg-[#2563EB] text-white shadow-sm'
                    : 'border-slate-200 bg-white text-[#475569] hover:border-[#2563EB] hover:text-[#0F172A]'
                }`}
              >
                <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{folder.name}</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                    isOpen ? 'bg-white/20 text-white' : 'bg-slate-100 text-[#64748B]'
                  }`}
                >
                  {folder.countLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Exams inside the selected folder */}
        <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {folderExams.map((preset) => {
            const selected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                  selected
                    ? 'border-[#2563EB] bg-blue-50/75 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-[#2563EB]/60'
                }`}
              >
                <span className="text-xs font-bold text-[#0F172A] leading-snug">{preset.label}</span>
                <span className="mt-0.5 font-mono text-[10px] text-[#64748B]">{preset.badge}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* LEFT: Exam Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setHasCalculated(true);
          }}
          className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 lg:col-span-5"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="nm-exam-name" className="block text-xs font-semibold text-[#475569]">
                Exam / Mock Name (for Sheet)
              </label>
              <input
                id="nm-exam-name"
                type="text"
                value={customExamName}
                onChange={(e) => setCustomExamName(e.target.value)}
                placeholder="e.g. SSC CGL Mock #4"
                className="input-field mt-1 text-xs"
              />
            </div>
            <div>
              <label htmlFor="nm-student-name" className="block text-xs font-semibold text-[#475569]">
                Student Name (Optional)
              </label>
              <input
                id="nm-student-name"
                type="text"
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Your name on sheet"
                className="input-field mt-1 text-xs"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="nm-total-q" className="block text-sm font-semibold text-[#0F172A]">
                Total Questions
              </label>
              <input
                id="nm-total-q"
                type="number"
                min={1}
                step={1}
                value={totalQuestions}
                onChange={(e) => {
                  setTotalQuestions(e.target.value);
                  setActivePresetId('');
                  setHasCalculated(true);
                }}
                placeholder="e.g. 100"
                className="input-field mt-1.5"
              />
            </div>

            <div>
              <label htmlFor="nm-max-marks" className="block text-sm font-semibold text-[#0F172A]">
                Maximum Marks
              </label>
              <input
                id="nm-max-marks"
                type="number"
                min={1}
                step="any"
                value={maxMarks}
                onChange={(e) => {
                  setMaxMarks(e.target.value);
                  setActivePresetId('');
                  setHasCalculated(true);
                }}
                placeholder="e.g. 200"
                className="input-field mt-1.5"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="nm-attempted" className="block text-sm font-semibold text-[#0F172A]">
                Attempted Questions
              </label>
              <input
                id="nm-attempted"
                type="number"
                min={0}
                step={1}
                value={attemptedQuestions}
                onChange={(e) => {
                  setAttemptedQuestions(e.target.value);
                  setHasCalculated(true);
                }}
                placeholder="e.g. 78"
                className="input-field mt-1.5"
              />
            </div>

            <div>
              <label htmlFor="nm-wrong" className="block text-sm font-semibold text-[#0F172A]">
                Wrong Answers
              </label>
              <input
                id="nm-wrong"
                type="number"
                min={0}
                step={1}
                value={wrongAnswers}
                onChange={(e) => {
                  setWrongAnswers(e.target.value);
                  setHasCalculated(true);
                }}
                placeholder="e.g. 14"
                className="input-field mt-1.5"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="nm-ratio" className="block text-sm font-semibold text-[#0F172A]">
                Negative Marking Ratio
              </label>
              <select
                id="nm-ratio"
                value={ratioOption}
                onChange={(e) => {
                  setRatioOption(e.target.value);
                  setActivePresetId('');
                  setHasCalculated(true);
                }}
                className="input-field mt-1.5 text-xs"
              >
                {RATIO_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="nm-pass-pct" className="block text-sm font-semibold text-[#0F172A]">
                Passing Cutoff (%)
              </label>
              <input
                id="nm-pass-pct"
                type="number"
                min={0}
                max={100}
                step="any"
                value={passingPct}
                onChange={(e) => {
                  setPassingPct(e.target.value);
                  setHasCalculated(true);
                }}
                placeholder="35"
                className="input-field mt-1.5"
              />
            </div>
          </div>

          {ratioOption === 'custom' && (
            <div>
              <label htmlFor="nm-custom-penalty" className="block text-sm font-semibold text-[#0F172A]">
                Marks Deducted per Wrong Answer
              </label>
              <input
                id="nm-custom-penalty"
                type="number"
                min={0}
                step="any"
                value={customPenaltyMarks}
                onChange={(e) => {
                  setCustomPenaltyMarks(e.target.value);
                  setHasCalculated(true);
                }}
                placeholder="e.g. 0.5"
                className="input-field mt-1.5"
              />
            </div>
          )}

          {!calculation.valid && calculation.error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#DC2626]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{calculation.error}</span>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#15803D] transition-colors cursor-pointer"
            >
              <Calculator className="h-4 w-4" aria-hidden="true" />
              Calculate
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#EF4444] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#DC2626] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Clear
            </button>
          </div>
        </form>

        {/* RIGHT: Complete Visual Score Sheet (Pie Chart + Bar Graph + Download PNG/PDF + Share) */}
        <div className="rounded-2xl border border-slate-200 bg-[#F8FAFC] p-5 sm:p-6 lg:col-span-7 space-y-4">
          {!hasCalculated || !calculation.valid ? (
            <div className="flex min-h-[380px] flex-col items-center justify-center text-center">
              <Award className="h-10 w-10 text-slate-300" aria-hidden="true" />
              <p className="mt-3 text-sm font-bold text-[#0F172A]">
                Pick an Exam Folder or Enter Your Marks
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#64748B]">
                Your full Score Sheet with Pie Chart, Marks Bar Graph, Percentage, Pass/Fail status, PNG/PDF export, and WhatsApp/Instagram sharing will appear here instantly.
              </p>
            </div>
          ) : (
            <>
              {/* Hero Score + Percentage + Status Card */}
              <div className="rounded-xl border border-slate-200 bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    {customExamName.trim() && (
                      <p className="text-xs font-bold text-[#2563EB]">
                        {customExamName.trim()}
                        {studentName.trim() ? ` · ${studentName.trim()}` : ''}
                      </p>
                    )}
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-sm font-semibold text-[#64748B]">Final Score:</span>
                      <span className="font-mono text-2xl sm:text-3xl font-extrabold text-[#0F172A] tabular-nums">
                        {fmtNum(calculation.finalScore)}
                      </span>
                      <span className="font-mono text-sm font-semibold text-[#64748B] tabular-nums">
                        / {fmtNum(calculation.maxMarks)}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-baseline gap-1.5">
                        <span className="text-sm font-semibold text-[#64748B]">Percentage:</span>
                        <span className="font-mono text-xl font-bold text-[#2563EB] tabular-nums">
                          {fmtNum(calculation.percentage)}%
                        </span>
                      </span>
                      {calculation.passed ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#16A34A]">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Pass
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2.5 py-0.5 text-xs font-bold text-[#DC2626]">
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Fail (Cutoff {fmtNum(calculation.passThreshold)}%)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Download Full Sheet Buttons (PNG & PDF) */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={exportingSheet}
                      onClick={handleDownloadPngSheet}
                      className="btn-primary py-2 px-3 text-xs"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Download Sheet (PNG)
                    </button>
                    <button
                      type="button"
                      disabled={exportingSheet}
                      onClick={handleDownloadPdfSheet}
                      className="btn-secondary py-2 px-3 text-xs"
                    >
                      <FileText className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                      PDF Sheet
                    </button>
                  </div>
                </div>
              </div>

              {/* Dual Charts Row: Pie / Donut Chart + Marks Bar Graph */}
              <div className="grid gap-4 md:grid-cols-2">
                {/* Pie / Donut Chart */}
                {chartData && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                    <p className="text-xs font-bold text-[#0F172A]">Question Pie Chart</p>
                    <div className="flex items-center gap-4">
                      <div className="relative h-32 w-32 shrink-0">
                        <svg
                          viewBox="0 0 140 140"
                          className="h-full w-full -rotate-90"
                          aria-label="Exam questions pie chart"
                        >
                          <circle cx="70" cy="70" r={chartData.radius} fill="none" stroke="#E2E8F0" strokeWidth="22" />
                          {chartData.correctLen > 0 && (
                            <circle
                              cx="70"
                              cy="70"
                              r={chartData.radius}
                              fill="none"
                              stroke="#16A34A"
                              strokeWidth="22"
                              strokeDasharray={`${chartData.correctLen} ${chartData.circumference}`}
                              strokeDashoffset={0}
                            />
                          )}
                          {chartData.wrongLen > 0 && (
                            <circle
                              cx="70"
                              cy="70"
                              r={chartData.radius}
                              fill="none"
                              stroke="#EF4444"
                              strokeWidth="22"
                              strokeDasharray={`${chartData.wrongLen} ${chartData.circumference}`}
                              strokeDashoffset={-chartData.correctLen}
                            />
                          )}
                          {chartData.unattLen > 0 && (
                            <circle
                              cx="70"
                              cy="70"
                              r={chartData.radius}
                              fill="none"
                              stroke="#94A3B8"
                              strokeWidth="22"
                              strokeDasharray={`${chartData.unattLen} ${chartData.circumference}`}
                              strokeDashoffset={-(chartData.correctLen + chartData.wrongLen)}
                            />
                          )}
                        </svg>
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                          <span className="font-mono text-sm font-extrabold text-[#0F172A] tabular-nums">
                            {fmtNum(calculation.accuracyPct, 1)}%
                          </span>
                          <span className="text-[10px] font-semibold text-[#64748B]">Accuracy</span>
                        </div>
                      </div>

                      <div className="flex-1 space-y-2 text-[11px]">
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                            <span className="h-2.5 w-2.5 rounded-xs bg-[#16A34A]" />
                            Correct
                          </span>
                          <span className="font-mono font-bold text-[#16A34A] tabular-nums">
                            {calculation.correct} ({fmtNum(chartData.correctPct, 0)}%)
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                            <span className="h-2.5 w-2.5 rounded-xs bg-[#EF4444]" />
                            Wrong
                          </span>
                          <span className="font-mono font-bold text-[#DC2626] tabular-nums">
                            {calculation.wrong} ({fmtNum(chartData.wrongPct, 0)}%)
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
                            <span className="h-2.5 w-2.5 rounded-xs bg-[#94A3B8]" />
                            Skipped
                          </span>
                          <span className="font-mono font-bold text-[#64748B] tabular-nums">
                            {calculation.unattempted} ({fmtNum(chartData.unattPct, 0)}%)
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Marks Analysis Bar Graph */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                    <BarChart3 className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                    Marks Bar Graph
                  </p>
                  <div className="space-y-2.5 pt-0.5 text-[11px]">
                    {[
                      {
                        label: 'Positive Earned',
                        value: `+${fmtNum(calculation.positiveMarks)}`,
                        pct: Math.min(100, (calculation.positiveMarks / Math.max(1, calculation.maxMarks)) * 100),
                        barColor: 'bg-[#16A34A]',
                        textColor: 'text-[#16A34A]',
                      },
                      {
                        label: 'Negative Penalty',
                        value: `-${fmtNum(calculation.negativeMarks)}`,
                        pct: Math.min(100, (calculation.negativeMarks / Math.max(1, calculation.maxMarks)) * 100),
                        barColor: 'bg-[#EF4444]',
                        textColor: 'text-[#DC2626]',
                      },
                      {
                        label: 'Final Net Score',
                        value: `${fmtNum(calculation.finalScore)} / ${fmtNum(calculation.maxMarks)}`,
                        pct: Math.max(0, Math.min(100, (calculation.finalScore / Math.max(1, calculation.maxMarks)) * 100)),
                        barColor: 'bg-[#2563EB]',
                        textColor: 'text-[#2563EB]',
                      },
                    ].map((row) => (
                      <div key={row.label} className="space-y-1">
                        <div className="flex items-center justify-between font-semibold">
                          <span className="text-[#475569]">{row.label}</span>
                          <span className={`font-mono font-bold tabular-nums ${row.textColor}`}>
                            {row.value}
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${row.barColor}`}
                            style={{ width: `${Math.max(2, row.pct)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Compact Metrics Row */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <p className="text-[11px] font-medium text-[#64748B]">Marks / Q</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-[#0F172A] tabular-nums">
                    +{fmtNum(calculation.marksPerQuestion)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <p className="text-[11px] font-medium text-[#64748B]">Penalty / Wrong</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-[#DC2626] tabular-nums">
                    -{fmtNum(calculation.penaltyPerWrong)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <p className="text-[11px] font-medium text-[#64748B]">Positive Marks</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-[#16A34A] tabular-nums">
                    +{fmtNum(calculation.positiveMarks)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <p className="text-[11px] font-medium text-[#64748B]">Deducted</p>
                  <p className="mt-0.5 font-mono text-sm font-bold text-[#DC2626] tabular-nums">
                    -{fmtNum(calculation.negativeMarks)}
                  </p>
                </div>
              </div>

              {/* Share Score Card Bar (WhatsApp, Instagram, Telegram, X, Native Share, Copy) */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F172A]">
                  <Share2 className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden="true" />
                  Share Your Score Sheet
                </p>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`https://wa.me/?text=${encodedShareText}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-2 text-xs font-bold text-white hover:opacity-90 transition-opacity"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    WhatsApp
                  </a>
                  <button
                    type="button"
                    disabled={exportingSheet}
                    onClick={handleInstagramShare}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#833AB4] via-[#FD1D1D] to-[#F77737] px-3 py-2 text-xs font-bold text-white hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
                    Instagram Card
                  </button>
                  <a
                    href={`https://t.me/share/url?url=${shareUrl}&text=${encodedShareText}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0088CC] px-3 py-2 text-xs font-bold text-white hover:opacity-90 transition-opacity"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    Telegram
                  </a>
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodedShareText}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:opacity-90 transition-opacity"
                  >
                    𝕏 Post
                  </a>
                  <button
                    type="button"
                    disabled={exportingSheet}
                    onClick={handleNativeShare}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    More
                  </button>
                  <button
                    type="button"
                    onClick={handleCopySummary}
                    className="btn-secondary py-1.5 px-3 text-xs"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy
                  </button>
                </div>
              </div>

              {/* Transparent Formula Box */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-[#475569] space-y-1">
                <p className="font-bold text-[#0F172A]">Step-by-Step Formula</p>
                <p className="font-mono text-[11px] leading-relaxed">
                  Correct = {calculation.attempted} − {calculation.wrong} = {calculation.correct} · Marks/Q ={' '}
                  {fmtNum(calculation.maxMarks)} ÷ {calculation.totalQuestions} = {fmtNum(calculation.marksPerQuestion)}
                </p>
                <p className="font-mono text-[11px] leading-relaxed">
                  Final Score = ({calculation.correct} × {fmtNum(calculation.marksPerQuestion)}) − ({calculation.wrong}{' '}
                  × {fmtNum(calculation.penaltyPerWrong)}) = {fmtNum(calculation.positiveMarks)} −{' '}
                  {fmtNum(calculation.negativeMarks)} ={' '}
                  <strong className="text-[#0F172A]">{fmtNum(calculation.finalScore)}</strong>
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
