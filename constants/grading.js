export const GRADE_SCALE = [
  { grade: "A+", label: "Outstanding", minGpa: 3.6, color: "#16a34a" },
  { grade: "A", label: "Excellent", minGpa: 3.2, color: "#22c55e" },
  { grade: "B+", label: "Very Good", minGpa: 2.8, color: "#2563eb" },
  { grade: "B", label: "Good", minGpa: 2.4, color: "#3b82f6" },
  { grade: "C+", label: "Satisfactory", minGpa: 2.0, color: "#ea580c" },
  { grade: "C", label: "Acceptable", minGpa: 1.6, color: "#f97316" },
  { grade: "D", label: "Basic", minGpa: 0.8, color: "#ca8a04" },
  { grade: "NG", label: "Not Graded", minGpa: 0, color: "#dc2626" },
];

export const GRADE_RANK = {
  "A+": 8,
  A: 7,
  "B+": 6,
  B: 5,
  "C+": 4,
  C: 3,
  D: 2,
  NG: 1,
  F: 1,
};

/** Nepal CDC letter grading from percentage (theory/practical/combined). */
export function getGradeFromPercentage(pct) {
  const num = Number(pct);
  if (Number.isNaN(num)) return { grade: "NG", gp: 0.0 };
  if (num >= 90) return { grade: "A+", gp: 4.0 };
  if (num >= 80) return { grade: "A", gp: 3.6 };
  if (num >= 70) return { grade: "B+", gp: 3.2 };
  if (num >= 60) return { grade: "B", gp: 2.8 };
  if (num >= 50) return { grade: "C+", gp: 2.4 };
  if (num >= 40) return { grade: "C", gp: 2.0 };
  if (num >= 35) return { grade: "D", gp: 1.6 };
  return { grade: "NG", gp: 0.0 };
}

/**
 * Subject grade: theory needs ≥35%, practical ≥40%.
 * Returns { grade, point } for GPA calculation.
 */
export function calculateSubjectGrade(theory, theoryMax, practical, practicalMax) {
  const thMax = Number(theoryMax) || 0;
  const prMax = Number(practicalMax) || 0;
  const th = Number(theory) || 0;
  const pr = Number(practical) || 0;

  const thPct = thMax > 0 ? (th / thMax) * 100 : 0;
  const prPct = prMax > 0 ? (pr / prMax) * 100 : 0;
  const totalMax = thMax + prMax;
  const combinedPct = totalMax > 0 ? ((th + pr) / totalMax) * 100 : 0;

  const theoryPass = thMax === 0 || thPct >= 35;
  const practicalPass = prMax === 0 || prPct >= 40;

  if (!theoryPass || !practicalPass) {
    return { grade: "NG", point: 0.0 };
  }

  const result = getGradeFromPercentage(combinedPct);
  return { grade: result.grade, point: result.gp };
}

export function getGradeFromGPA(gpa) {
  const num = Number(gpa);
  if (Number.isNaN(num) || num <= 0) return "NG";
  if (num >= 3.6) return "A+";
  if (num >= 3.2) return "A";
  if (num >= 2.8) return "B+";
  if (num >= 2.4) return "B";
  if (num >= 2.0) return "C+";
  if (num >= 1.6) return "C";
  if (num >= 0.8) return "D";
  return "NG";
}

/** Legacy helpers kept for older screens / PDF fallbacks */
export function getGradeFromMark(mark) {
  return getGradeFromPercentage(mark).grade;
}

export function getGradeFromAverage(averageMark) {
  return getGradeFromMark(averageMark);
}

export function getGradeInfo(grade) {
  return GRADE_SCALE.find((g) => g.grade === grade) ?? GRADE_SCALE[GRADE_SCALE.length - 1];
}

export function getDivisionResult(grade) {
  if (grade === "NG" || grade === "F") return "Not Graded / Failed";
  const info = getGradeInfo(grade);
  return `Passed (${info.label})`;
}

export function getSubjectGrades(marks) {
  return Object.fromEntries(
    Object.entries(marks).map(([key, mark]) => [key, getGradeFromMark(mark)])
  );
}

export function compareStudentsByGrade(a, b) {
  const rankDiff = (GRADE_RANK[b.grade] ?? 0) - (GRADE_RANK[a.grade] ?? 0);
  if (rankDiff !== 0) return rankDiff;
  return (b.gpa ?? b.total ?? 0) - (a.gpa ?? a.total ?? 0);
}
