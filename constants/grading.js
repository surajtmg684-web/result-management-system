export const GRADE_SCALE = [
  {
    grade: "A",
    label: "Outstanding",
    division: "First Division With Distinction",
    min: 80,
    color: "#16a34a",
  },
  {
    grade: "B",
    label: "Good",
    division: "First Division",
    min: 60,
    color: "#2563eb",
  },
  {
    grade: "C",
    label: "Satisfactory",
    division: "Second Division",
    min: 40,
    color: "#ea580c",
  },
  {
    grade: "F",
    label: "Fail",
    division: "Failed",
    min: 0,
    color: "#dc2626",
  },
];

export const GRADE_RANK = { A: 4, B: 3, C: 2, F: 1 };

export function getGradeFromMark(mark) {
  const num = Number(mark);
  if (Number.isNaN(num)) return "F";
  if (num >= 80) return "A";
  if (num >= 60) return "B";
  if (num >= 40) return "C";
  return "F";
}

export function getGradeFromAverage(averageMark) {
  return getGradeFromMark(averageMark);
}

export function getGradeInfo(grade) {
  return GRADE_SCALE.find((g) => g.grade === grade) ?? GRADE_SCALE[3];
}

export function getDivisionResult(grade) {
  const { division } = getGradeInfo(grade);
  if (grade === "F") return division;
  return `Passed In ${division}`;
}

export function getSubjectGrades(marks) {
  return Object.fromEntries(
    Object.entries(marks).map(([key, mark]) => [key, getGradeFromMark(mark)])
  );
}

export function compareStudentsByGrade(a, b) {
  const rankDiff = GRADE_RANK[b.grade] - GRADE_RANK[a.grade];
  if (rankDiff !== 0) return rankDiff;
  return b.total - a.total;
}
