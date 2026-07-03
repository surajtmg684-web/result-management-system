export const SUBJECTS = [
  { key: "english", label: "English", short: "Eng", emoji: "📖", slcLabel: "COMP. ENGLISH" },
  { key: "nepali", label: "Nepali", short: "Nep", emoji: "🇳🇵", slcLabel: "COMP. NEPALI" },
  {
    key: "mathematics",
    label: "Mathematics",
    short: "Math",
    emoji: "🔢",
    slcLabel: "COMP. MATHEMATICS",
  },
  { key: "science", label: "Science", short: "Sci", emoji: "🔬", slcLabel: "COMP. SCIENCE" },
  {
    key: "social",
    label: "Social Studies",
    short: "Soc",
    emoji: "🌍",
    slcLabel: "COMP. SOCIAL STUDIES",
  },
  {
    key: "computer",
    label: "Computer Science (Python)",
    short: "CS",
    emoji: "💻",
    slcLabel: "COMP. COMPUTER SCIENCE (PYTHON)",
  },
  {
    key: "optMath",
    label: "Optional Mathematics",
    short: "OptM",
    emoji: "📐",
    slcLabel: "OPT. MATHEMATICS",
  },
  {
    key: "accountancy",
    label: "Accountancy",
    short: "Acc",
    emoji: "📊",
    slcLabel: "COMP. ACCOUNTANCY",
  },
];

export const EMPTY_MARKS = Object.fromEntries(
  SUBJECTS.map((s) => [s.key, ""])
);
