import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useColorScheme,
} from "react-native";
import {
  GRADE_SCALE,
  getGradeFromAverage,
  getGradeFromMark,
} from "../../constants/grading";
import {
  generateAndShareStudentPdf,
  isWebPdfPrint,
} from "../../utils/generateReportPdf";

function makeSubject(key, label, short, theoryMarks, practicalMarks) {
  const fullMarks = theoryMarks + practicalMarks;
  return { key, label, short, fullMarks, theoryMarks, practicalMarks };
}

function primarySubjects() {
  return [
    makeSubject("nepali", "Nepali", "NEP", 0, 100),
    makeSubject("english", "English", "ENG", 0, 100),
    makeSubject("math", "Mathematics", "MATH", 0, 100),
    makeSubject("hamro_serofero", "Hamro Serofero", "HS", 0, 100),
    makeSubject("local", "Local Subject / Mother Tongue", "LOC", 0, 100),
  ];
}

function basicSubjects(lastSubjectLabel = "Local Subject / Mother Tongue") {
  return [
    makeSubject("nepali", "Nepali", "NEP", 50, 50),
    makeSubject("english", "English", "ENG", 50, 50),
    makeSubject("math", "Mathematics", "MATH", 50, 50),
    makeSubject("science", "Science and Technology", "SCI", 50, 50),
    makeSubject("social", "Social Studies and Human Value Education", "SOC", 50, 50),
    makeSubject("health", "Health, Physical and Creative Arts", "HPE", 50, 50),
    makeSubject("local", lastSubjectLabel, "LOC", 50, 50),
  ];
}

const COMPULSORY_SUBJECTS_BY_CLASS = {
  1: primarySubjects(),
  2: primarySubjects(),
  3: primarySubjects(),
  4: basicSubjects(),
  5: basicSubjects(),
  6: basicSubjects("Local Subject / Mother Tongue / Technical Subject"),
  7: basicSubjects("Local Subject / Mother Tongue / Technical Subject"),
  8: basicSubjects("Local Subject / Mother Tongue / Technical Subject"),
  9: [
    makeSubject("nepali", "Nepali", "NEP", 75, 25),
    makeSubject("opt_math", "Optional Mathematics", "OPT", 75, 25),
    makeSubject("science", "Science", "SCI", 75, 25),
    makeSubject("math", "Mathematics", "MATH", 75, 25),
    makeSubject("english", "English", "ENG", 75, 25),
  ],
  10: [
    makeSubject("nepali", "Nepali", "NEP", 75, 25),
    makeSubject("opt_math", "Optional Mathematics", "OPT", 75, 25),
    makeSubject("science", "Science", "SCI", 75, 25),
    makeSubject("math", "Mathematics", "MATH", 75, 25),
    makeSubject("english", "English", "ENG", 75, 25),
  ],
  11: [
    makeSubject("nepali", "Nepali", "NEP", 75, 25),
    makeSubject("chemistry", "Chemistry", "CHEM", 75, 25),
    makeSubject("physics", "Physics", "PHY", 75, 25),
    makeSubject("math", "Mathematics", "MATH", 75, 25),
    makeSubject("english", "English", "ENG", 75, 25),
  ],
  12: [
    makeSubject("social", "Social Studies", "SOC", 75, 25),
    makeSubject("chemistry", "Chemistry", "CHEM", 75, 25),
    makeSubject("physics", "Physics", "PHY", 75, 25),
    makeSubject("math", "Mathematics", "MATH", 75, 25),
    makeSubject("english", "English", "ENG", 75, 25),
  ],
};

const COMPUTER_ENGINEERING_SUBJECTS_BY_CLASS = {
  9: [
    makeSubject("web_design", "Web Design", "WEB", 50, 25),
    makeSubject("c_programming", "C Programming", "C", 50, 25),
    makeSubject("electro_system", "Electro System", "ES", 50, 25),
    makeSubject("fundamentals", "Fundamentals of Computer System", "FCS", 50, 25),
  ],
  10: [
    makeSubject("cpp", "C++", "C++", 50, 25),
    makeSubject("dbms", "DBMS", "DBMS", 50, 25),
    makeSubject("ddmp", "DDMP", "DDMP", 50, 25),
    makeSubject("repair", "Computer Repair and Maintenance", "CRM", 50, 25),
  ],
  11: [
    makeSubject("java", "Java", "JAVA", 50, 25),
    makeSubject("coa", "COA", "COA", 50, 25),
    makeSubject("os", "OS", "OS", 50, 25),
    makeSubject("wmad", "WMAD", "WMAD", 50, 25),
  ],
  12: [
    makeSubject("vp", "VP", "VP", 50, 25),
    makeSubject("cn", "CN", "CN", 50, 25),
    makeSubject("ct", "CT", "CT", 50, 25),
    makeSubject("sep", "SEP", "SEP", 50, 25),
  ],
};

const CLASSES = Array.from({ length: 12 }, (_, index) => index + 1);
const SYMBOL_NUMBER_CLASSES = [8, 10, 12];
const STORAGE_KEY = "student-result-manager:saved-results";

function getSubjectsForClass(classLevel, subjectGroup) {
  if (subjectGroup === "computer" && COMPUTER_ENGINEERING_SUBJECTS_BY_CLASS[classLevel]) {
    return COMPUTER_ENGINEERING_SUBJECTS_BY_CLASS[classLevel];
  }
  return COMPULSORY_SUBJECTS_BY_CLASS[classLevel];
}

function getResultSubjectsForClass(classLevel) {
  const compulsorySubjects = COMPULSORY_SUBJECTS_BY_CLASS[classLevel] ?? [];
  const engineeringSubjects = COMPUTER_ENGINEERING_SUBJECTS_BY_CLASS[classLevel] ?? [];
  return [...compulsorySubjects, ...engineeringSubjects];
}

function createEmptyMarks(subjects) {
  return subjects.reduce((acc, subject) => {
    acc[subject.key] = { theory: "", practical: "" };
    return acc;
  }, {});
}

function getObtainedMark(markSet) {
  return Number(markSet?.theory || 0) + Number(markSet?.practical || 0);
}

function getSubjectGrades(subjectMarks, subjects) {
  return subjects.reduce((acc, subject) => {
    const obtained = getObtainedMark(subjectMarks[subject.key]);
    const percentage = (obtained / subject.fullMarks) * 100;
    acc[subject.key] = getGradeFromMark(percentage);
    return acc;
  }, {});
}

export default function App() {
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [school, setSchool] = useState("");
  const [symbolNo, setSymbolNo] = useState("");
  const [examYear, setExamYear] = useState(String(new Date().getFullYear()));
  const [classLevel, setClassLevel] = useState(9);
  const [subjectGroup, setSubjectGroup] = useState("compulsory");
  const hasEngineeringSubjects = Boolean(COMPUTER_ENGINEERING_SUBJECTS_BY_CLASS[classLevel]);

const visibleSubjects = useMemo(
  () => getSubjectsForClass(classLevel, subjectGroup),
  [classLevel, subjectGroup],
);
const subjects = visibleSubjects;

const selectedTheoryMarks = subjects.reduce(
  (sum, subject) => sum + subject.theoryMarks,
  0
);

const selectedPracticalMarks = subjects.reduce(
  (sum, subject) => sum + subject.practicalMarks,
  0
);

const selectedFullMarks = subjects.reduce(
  (sum, subject) => sum + subject.fullMarks,
  0
);

const resultSubjects = useMemo(
  () => getResultSubjectsForClass(classLevel),
  [classLevel],
);
  const [marks, setMarks] = useState(() =>
    createEmptyMarks(getResultSubjectsForClass(9)),
  );
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [exportingId, setExportingId] = useState(null);
  const [isLoadingSaved, setIsLoadingSaved] = useState(true);

  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === "dark";
  const needsSymbolNumber = SYMBOL_NUMBER_CLASSES.includes(classLevel);

  useEffect(() => {
    const loadSavedResults = async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setStudents(parsed);
          }
        }
      } catch {
        Alert.alert("Load Failed", "Saved results could not be loaded.");
      } finally {
        setIsLoadingSaved(false);
      }
    };

    loadSavedResults();
  }, []);

  const saveStudents = async (nextStudents) => {
    setStudents(nextStudents);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextStudents));
    } catch {
      Alert.alert("Save Failed", "Result was added, but could not be saved permanently.");
    }
  };

  function gradeStyle(grade) {
    if (grade === "A" || grade === "A+") return styles.gradeA;
    if (grade === "B" || grade === "B+") return styles.gradeB;
    if (grade === "C" || grade === "C+" || grade === "D") return styles.gradeC;
    return styles.gradeF;
  }

  const resetMarksFor = (nextClassLevel) => {
    setMarks(createEmptyMarks(getResultSubjectsForClass(nextClassLevel)));
  };

  const handleClassChange = (nextClassLevel) => {
    const nextSubjectGroup = COMPUTER_ENGINEERING_SUBJECTS_BY_CLASS[nextClassLevel]
      ? "compulsory"
      : "compulsory";
    setClassLevel(nextClassLevel);
    setSubjectGroup(nextSubjectGroup);
    if (!SYMBOL_NUMBER_CLASSES.includes(nextClassLevel)) {
      setSymbolNo("");
    }
    resetMarksFor(nextClassLevel);
  };

  const handleSubjectGroupChange = (nextSubjectGroup) => {
    if (nextSubjectGroup === "computer" && !COMPUTER_ENGINEERING_SUBJECTS_BY_CLASS[classLevel]) {
      return;
    }
    setSubjectGroup(nextSubjectGroup);
  };

  const validateMarks = (value, maxMark, subject, part) => {
    if (value === "") return `${subject} ${part} marks is required`;
    const num = Number(value);
    if (Number.isNaN(num) || num < 0 || num > maxMark) {
      return `${subject} ${part} marks must be between 0 and ${maxMark}`;
    }
    return null;
  };

  const addStudent = () => {
    const trimmedName = name.trim();
    const trimmedDob = dob.trim();
    const trimmedSchool = school.trim();
    const trimmedSymbol = symbolNo.trim();
    const trimmedYear = examYear.trim();

    if (!trimmedName) {
      Alert.alert("Missing Name", "Please enter the student's name.");
      return;
    }
    if (!trimmedDob) {
      Alert.alert("Missing DOB", "Please enter date of birth (e.g. 28-Aug-1993).");
      return;
    }
    if (!trimmedSchool) {
      Alert.alert("Missing School", "Please enter the school name.");
      return;
    }
    if (needsSymbolNumber && !trimmedSymbol) {
      Alert.alert("Missing Symbol No.", "Please enter the symbol number.");
      return;
    }
    if (!/^\d{4}$/.test(trimmedYear)) {
      Alert.alert("Invalid Year", "Exam year must be a 4-digit year.");
      return;
    }

    const subjectMarks = {};
    let total = 0;
    let totalFullMarks = 0;

    for (const subject of subjects) {
      const currentMarks = marks[subject.key] ?? { theory: "", practical: "" };
      const theoryValue = subject.theoryMarks > 0 ? currentMarks.theory : "0";
      const practicalValue = subject.practicalMarks > 0 ? currentMarks.practical : "0";

      if (subject.theoryMarks > 0) {
        const error = validateMarks(theoryValue, subject.theoryMarks, subject.label, "theory");
        if (error) {
          Alert.alert("Invalid Marks", error);
          return;
        }
      }
      if (subject.practicalMarks > 0) {
        const error = validateMarks(
          practicalValue,
          subject.practicalMarks,
          subject.label,
          "practical/internal",
        );
        if (error) {
          Alert.alert("Invalid Marks", error);
          return;
        }
      }

      const theory = Number(theoryValue);
      const practical = Number(practicalValue);
      subjectMarks[subject.key] = { theory, practical, total: theory + practical };
      total += theory + practical;
      totalFullMarks += subject.fullMarks;
    }

    const averageMark = (total / totalFullMarks) * 100;
    const grade = getGradeFromAverage(averageMark);
    const subjectGrades = getSubjectGrades(subjectMarks, subjects);

    const student = {
      id: Date.now().toString(),
      name: trimmedName,
      dob: trimmedDob,
      school: trimmedSchool,
      symbolNo: needsSymbolNumber ? trimmedSymbol : "",
      examYear: Number(trimmedYear),
      classLevel,
      subjectGroup,
      subjects,
      marks: subjectMarks,
      subjectGrades,
      total,
      totalFullMarks,
      grade,
    };
    saveStudents([...students, student]);
    setName("");
    setDob("");
    setSchool("");
    setSymbolNo("");
    setExamYear(String(new Date().getFullYear()));
    setMarks(createEmptyMarks(subjects));
  };

  const deleteStudent = (id) => {
    Alert.alert("Delete Student", "Remove this student from the list?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => saveStudents(students.filter((s) => s.id !== id)),
      },
    ]);
  };

  const clearAll = () => {
    if (students.length === 0) return;
    Alert.alert("Clear All", "Delete all student records?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Clear All",
        style: "destructive",
        onPress: () => saveStudents([]),
      },
    ]);
  };

  const handleExportStudentPdf = async (student, roll) => {
    setExportingId(student.id);
    try {
      if (isWebPdfPrint()) {
        Alert.alert(
          "Print Marksheet",
          "Only the marksheet will open for printing. Choose 'Save as PDF' in the dialog.",
        );
      }
      await generateAndShareStudentPdf(student, roll);
    } catch {
      Alert.alert("Export Failed", "Could not generate PDF. Please try again.");
    } finally {
      setExportingId(null);
    }
  };

  const stats = useMemo(() => {
    const totalStudents = students.length;
    const averageGrade =
      totalStudents > 0
        ? getGradeFromAverage(
            students.reduce(
              (acc, curr) => acc + (curr.total / curr.totalFullMarks) * 100,
              0,
            ) / totalStudents,
          )
        : "—";

    const passed = students.filter((s) => s.grade !== "F" && s.grade !== "NG").length;
    const passSummary = totalStudents > 0 ? `${passed}/${totalStudents}` : "0/0";

    const topStudent =
      totalStudents > 0
        ? [...students].sort(
            (a, b) =>
              (b.total / b.totalFullMarks) * 100 -
              (a.total / a.totalFullMarks) * 100,
          )[0].name
        : null;

    const gradeCounts = { A: 0, B: 0, C: 0, F: 0 };
    students.forEach((s) => {
      if (s.grade === "A+" || s.grade === "A") gradeCounts.A++;
      else if (s.grade === "B+" || s.grade === "B") gradeCounts.B++;
      else if (s.grade === "C+" || s.grade === "C" || s.grade === "D") gradeCounts.C++;
      else gradeCounts.F++;
    });

    return {
      totalStudents,
      averageGrade,
      passSummary,
      topStudent,
      gradeCounts,
    };
  }, [students]);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchesClass = Number(s.classLevel) === Number(classLevel);
      const matchesGroup = (s.subjectGroup || "compulsory") === subjectGroup;
      const matchesName = !query || s.name.toLowerCase().includes(query);
      return matchesClass && matchesGroup && matchesName;
    });
  }, [students, search, classLevel, subjectGroup]);

  const sortedStudents = useMemo(
    () =>
      [...filteredStudents].sort((a, b) => {
        const bPercent = (b.total / b.totalFullMarks) * 100;
        const aPercent = (a.total / a.totalFullMarks) * 100;
        return bPercent - aPercent;
      }),
    [filteredStudents],
  );

  const dynamicContainer = isDarkMode ? styles.darkContainer : styles.lightContainer;
  const dynamicTextMain = isDarkMode ? styles.textDarkMain : styles.textLightMain;
  const dynamicCard = isDarkMode ? styles.cardDark : styles.cardLight;
  const dynamicInput = isDarkMode ? styles.inputDark : styles.inputLight;

  return (
    <SafeAreaView style={[styles.container, dynamicContainer]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, dynamicTextMain]}>Student Result Manager</Text>
          <Text style={styles.subtitle}>
            Class 1-12 compulsory subjects and class 9-12 Computer Engineering
          </Text>
          <Text style={styles.savedHint}>
            {isLoadingSaved ? "Loading saved results..." : "Saved results stay on this device"}
          </Text>
        </View>

        <View style={styles.statsGrid}>
          <View style={[styles.statCard, dynamicCard, styles.statCardBlue]}>
            <Text style={styles.statEmoji}>ST</Text>
            <Text style={[styles.statNumber, isDarkMode && { color: "#fff" }]}>
              {stats.totalStudents}
            </Text>
            <Text style={styles.statLabel}>Students</Text>
          </View>
          <View style={[styles.statCard, dynamicCard, styles.statCardGreen]}>
            <Text style={styles.statEmoji}>GR</Text>
            <Text style={[styles.statNumber, isDarkMode && { color: "#fff" }]}>
              {stats.averageGrade}
            </Text>
            <Text style={styles.statLabel}>Class Grade</Text>
          </View>
          <View style={[styles.statCard, dynamicCard, styles.statCardPurple]}>
            <Text style={styles.statEmoji}>OK</Text>
            <Text style={[styles.statNumber, isDarkMode && { color: "#fff" }]}>
              {stats.passSummary}
            </Text>
            <Text style={styles.statLabel}>Passed</Text>
          </View>
          <View style={[styles.statCard, dynamicCard, styles.statCardOrange]}>
            <Text style={styles.statEmoji}>TOP</Text>
            <Text
              style={[styles.statNumberSmall, isDarkMode && { color: "#fff" }]}
              numberOfLines={1}
            >
              {stats.topStudent || "—"}
            </Text>
            <Text style={styles.statLabel}>Top Student</Text>
          </View>
        </View>

        {students.length > 0 && (
          <View style={[styles.gradeBar, dynamicCard]}>
            <Text style={[styles.sectionTitle, dynamicTextMain]}>Grade Distribution</Text>
            <View style={styles.gradeRow}>
              {GRADE_SCALE.map(({ grade, label, color }) => (
                <View key={grade} style={styles.gradeChip}>
                  <View style={[styles.gradeDot, { backgroundColor: color }]} />
                  <Text style={[styles.gradeChipText, isDarkMode && { color: "#cbd5e1" }]}>
                    {grade} ({label}): {stats.gradeCounts[grade] ?? 0}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={[styles.formBox, dynamicCard]}>
          <Text style={[styles.formTitle, dynamicTextMain]}>Add Student Result</Text>

          <TextInput
            placeholder="Student Name"
            style={[styles.input, dynamicInput]}
            value={name}
            onChangeText={setName}
            placeholderTextColor="#64748b"
          />

          <View style={styles.rowInputs}>
            <TextInput
              placeholder="DOB (28-Aug-1993)"
              style={[
                styles.input,
                needsSymbolNumber ? styles.halfInput : styles.fullInput,
                dynamicInput,
              ]}
              value={dob}
              onChangeText={setDob}
              placeholderTextColor="#64748b"
            />
            {needsSymbolNumber && (
              <TextInput
                placeholder="Symbol No."
                style={[styles.input, styles.halfInput, dynamicInput]}
                value={symbolNo}
                onChangeText={setSymbolNo}
                placeholderTextColor="#64748b"
              />
            )}
          </View>

          <TextInput
            placeholder="School Name"
            style={[styles.input, dynamicInput]}
            value={school}
            onChangeText={setSchool}
            placeholderTextColor="#64748b"
          />

          <TextInput
            placeholder="Exam Year (e.g. 2026)"
            style={[styles.input, dynamicInput]}
            value={examYear}
            onChangeText={setExamYear}
            keyboardType="numeric"
            maxLength={4}
            placeholderTextColor="#64748b"
          />

          <Text style={styles.markLabel}>Class</Text>
          <View style={styles.classGrid}>
            {CLASSES.map((item) => (
              <TouchableOpacity
                key={item}
                style={[styles.classBtn, classLevel === item && styles.classBtnActive]}
                onPress={() => handleClassChange(item)}
              >
                <Text style={[styles.classBtnText, classLevel === item && styles.classBtnTextActive]}>
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.groupSwitch}>
            <TouchableOpacity
              style={[
                styles.groupBtn,
                subjectGroup === "compulsory" && styles.groupBtnActive,
              ]}
              onPress={() => handleSubjectGroupChange("compulsory")}
            >
              <Text
                style={[
                  styles.groupBtnText,
                  subjectGroup === "compulsory" && styles.groupBtnTextActive,
                ]}
              >
                Compulsory
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.groupBtn,
                subjectGroup === "computer" && styles.groupBtnActive,
                !COMPUTER_ENGINEERING_SUBJECTS_BY_CLASS[classLevel] && styles.groupBtnDisabled,
              ]}
              onPress={() => handleSubjectGroupChange("computer")}
            >
              <Text
                style={[
                  styles.groupBtnText,
                  subjectGroup === "computer" && styles.groupBtnTextActive,
                ]}
              >
                Computer Engineering
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.selectionSummary}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Selected Class</Text>
              <Text style={styles.summaryValue}>{classLevel}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Subjects</Text>
              <Text style={styles.summaryValue}>{subjects.length}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Theory</Text>
              <Text style={styles.summaryValue}>{selectedTheoryMarks}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Practical</Text>
              <Text style={styles.summaryValue}>{selectedPracticalMarks}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryLabel}>Full Marks</Text>
              <Text style={styles.summaryValue}>{selectedFullMarks}</Text>
            </View>
          </View>

          <View style={styles.marksGrid}>
            {subjects.map((subject) => (
              <View key={subject.key} style={styles.markInputWrap}>
                <Text style={styles.markLabel} numberOfLines={2}>
                  {subject.label} (FM {subject.fullMarks})
                </Text>
                {subject.theoryMarks > 0 && (
                  <TextInput
                    placeholder={`Theory / ${subject.theoryMarks}`}
                    style={[styles.markInput, dynamicInput]}
                    keyboardType="numeric"
                    value={marks[subject.key]?.theory ?? ""}
                    onChangeText={(value) =>
                      setMarks((prev) => ({
                        ...prev,
                        [subject.key]: {
                          ...prev[subject.key],
                          theory: value.replace(/[^0-9.]/g, ""),
                        },
                      }))
                    }
                    placeholderTextColor="#64748b"
                    maxLength={3}
                  />
                )}
                {subject.practicalMarks > 0 && (
                  <TextInput
                    placeholder={`Practical / ${subject.practicalMarks}`}
                    style={[styles.markInput, dynamicInput]}
                    keyboardType="numeric"
                    value={marks[subject.key]?.practical ?? ""}
                    onChangeText={(value) =>
                      setMarks((prev) => ({
                        ...prev,
                        [subject.key]: {
                          ...prev[subject.key],
                          practical: value.replace(/[^0-9.]/g, ""),
                        },
                      }))
                    }
                    placeholderTextColor="#64748b"
                    maxLength={3}
                  />
                )}
              </View>
            ))}
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={addStudent}>
            <Text style={styles.primaryBtnText}>Add Result</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.listSection}>
          <View style={styles.listHeader}>
            <Text style={[styles.sectionTitle, dynamicTextMain]}>
              Class {classLevel} Results ({sortedStudents.length})
            </Text>
            <View style={styles.listActions}>
              {students.length > 0 && (
                <TouchableOpacity style={styles.clearBtn} onPress={clearAll}>
                  <Text style={styles.clearBtnText}>Clear</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {students.length > 0 && (
            <TextInput
              placeholder="Search by name..."
              style={[styles.searchInput, dynamicInput]}
              value={search}
              onChangeText={setSearch}
              placeholderTextColor="#64748b"
            />
          )}

          {sortedStudents.length === 0 ? (
            <View style={[styles.emptyState, dynamicCard]}>
              <Text style={styles.emptyEmoji}>--</Text>
              <Text style={[styles.emptyTitle, dynamicTextMain]}>
                {students.length === 0 ? "No results yet" : "No students found"}
              </Text>
              <Text style={styles.emptyText}>
                {students.length === 0
                  ? "Add student marks using the form above"
                  : "Try a different search term"}
              </Text>
            </View>
          ) : (
            <View style={[styles.tableCard, dynamicCard]}>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} bounces={false}>
                <View style={styles.table}>
                  <View style={[styles.tableRow, styles.tableHeader]}>
                    <Text style={[styles.th, styles.colRank]}>#</Text>
                    <Text style={[styles.th, styles.colName]}>Student</Text>
                    <Text style={[styles.th, styles.colClass]}>Class</Text>
                    {subjects.map(({ key, short }) => (
                      <Text key={key} style={[styles.th, styles.colMark]}>
                        {short}
                      </Text>
                    ))}
                    <Text style={[styles.th, styles.colTotal]}>Total</Text>
                    <Text style={[styles.th, styles.colGrade]}>Grade</Text>
                    <Text style={[styles.th, styles.colPdf]}>PDF</Text>
                    <View style={styles.colDel} />
                  </View>

                  {sortedStudents.map((item, index) => (
                    <View
                      key={item.id}
                      style={[
                        styles.tableRow,
                        index % 2 === 1 &&
                          (isDarkMode ? styles.tableRowAltDark : styles.tableRowAlt),
                        index === sortedStudents.length - 1 && styles.tableRowLast,
                        isDarkMode && { borderBottomColor: "#334155" },
                      ]}
                    >
                      <Text
                        style={[
                          styles.td,
                          styles.colRank,
                          styles.tdRank,
                          isDarkMode && { color: "#94a3b8" },
                        ]}
                      >
                        {index + 1}
                      </Text>
                      <Text
                        style={[
                          styles.td,
                          styles.colName,
                          styles.tdName,
                          isDarkMode && { color: "#e2e8f0" },
                        ]}
                        numberOfLines={2}
                      >
                        {item.name}
                      </Text>
                      <Text style={[styles.td, styles.colClass, isDarkMode && { color: "#e2e8f0" }]}>
                        {item.classLevel}
                      </Text>
                      {subjects.map(({ key }) => {
                        const subjectGrade =
                          item.subjectGrades?.[key] ??
                          getGradeFromMark(
                            ((item.marks[key]?.total ?? 0) /
                              (subjects.find((s) => s.key === key)?.fullMarks ?? 100)) *
                              100,
                          );
                        return (
                          <View key={key} style={[styles.colMark, styles.tdCenter]}>
                            <Text style={[styles.subjectGrade, gradeStyle(subjectGrade)]}>
                              {item.marks[key] ? subjectGrade : "-"}
                            </Text>
                          </View>
                        );
                      })}
                      <Text
                        style={[
                          styles.td,
                          styles.colTotal,
                          styles.tdBold,
                          isDarkMode && { color: "#38bdf8" },
                        ]}
                      >
                        {item.total}/{item.totalFullMarks}
                      </Text>
                      <View style={[styles.colGrade, styles.tdCenter]}>
                        <Text style={[styles.gradePill, gradeStyle(item.grade)]}>
                          {item.grade}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={[styles.colPdf, styles.pdfCell]}
                        onPress={() => handleExportStudentPdf(item, index + 1)}
                        disabled={exportingId === item.id}
                      >
                        {exportingId === item.id ? (
                          <ActivityIndicator color="#38bdf8" size="small" />
                        ) : (
                          <Text style={styles.pdfIcon}>PDF</Text>
                        )}
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.colDel, styles.delCell]}
                        onPress={() => deleteStudent(item.id)}
                      >
                        <Text style={styles.deleteBtnText}>x</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              </ScrollView>
              <Text
                style={[
                  styles.tableHint,
                  isDarkMode && {
                    backgroundColor: "#1e293b",
                    borderTopColor: "#334155",
                  },
                ]}
              >
                Subject columns show grades. Total shows obtained/full marks.
              </Text>
            </View>
          )}
        </View>

        <View style={[styles.gradeScale, dynamicCard]}>
          <Text style={styles.gradeScaleTitle}>Grading Scale</Text>
          <View style={styles.gradeScaleRow}>
            {GRADE_SCALE.map(({ grade, label, color }) => (
              <View key={grade} style={styles.scaleItem}>
                <Text style={[styles.scaleGrade, { color }]}>{grade}</Text>
                <Text style={styles.scaleRange}>{label}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  lightContainer: { backgroundColor: "#f0f4ff" },
  darkContainer: { backgroundColor: "#0f172a" },
  textLightMain: { color: "#1e3a8a" },
  textDarkMain: { color: "#f8fafc" },
  cardLight: { backgroundColor: "white", borderColor: "#e2e8f0" },
  cardDark: { backgroundColor: "#1e293b", borderColor: "#334155", shadowColor: "#000" },
  inputLight: { backgroundColor: "#f8fafc", borderColor: "#e2e8f0", color: "#000" },
  inputDark: { backgroundColor: "#0f172a", borderColor: "#334155", color: "#fff" },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8, alignItems: "center" },
  title: { fontSize: 26, fontWeight: "bold", textAlign: "center" },
  subtitle: { fontSize: 14, color: "#64748b", textAlign: "center", marginTop: 4 },
  savedHint: {
    color: "#2563eb",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 8,
    textAlign: "center",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 12,
    gap: 8,
    marginTop: 16,
    marginBottom: 12,
  },
  statCard: {
    width: "47%",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    elevation: 3,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  statCardBlue: { borderLeftWidth: 4, borderLeftColor: "#2563eb" },
  statCardGreen: { borderLeftWidth: 4, borderLeftColor: "#16a34a" },
  statCardPurple: { borderLeftWidth: 4, borderLeftColor: "#7c3aed" },
  statCardOrange: { borderLeftWidth: 4, borderLeftColor: "#ea580c" },
  statEmoji: { fontSize: 14, marginBottom: 4, color: "#64748b", fontWeight: "800" },
  statNumber: { fontSize: 24, fontWeight: "bold", color: "#1e293b" },
  statNumberSmall: { fontSize: 14, fontWeight: "bold", color: "#1e293b", textAlign: "center" },
  statLabel: { fontSize: 12, color: "#64748b", marginTop: 2 },
  gradeBar: { marginHorizontal: 16, marginBottom: 12, padding: 16, borderRadius: 16, elevation: 2 },
  gradeRow: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginTop: 8 },
  gradeChip: { flexDirection: "row", alignItems: "center", gap: 6 },
  gradeDot: { width: 10, height: 10, borderRadius: 5 },
  gradeChipText: { fontSize: 13, color: "#475569", fontWeight: "500" },
  formBox: { marginHorizontal: 16, padding: 20, borderRadius: 16, marginBottom: 12, elevation: 3 },
  formTitle: { fontSize: 18, fontWeight: "bold", marginBottom: 16 },
  input: { borderWidth: 1.5, padding: 14, borderRadius: 12, marginBottom: 14, fontSize: 15 },
  rowInputs: { flexDirection: "row", gap: 8 },
  halfInput: { flex: 1 },
  fullInput: { flex: 1 },
  classGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 12 },
  classBtn: {
    width: 38,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#e2e8f0",
    alignItems: "center",
    justifyContent: "center",
  },
  classBtnActive: { backgroundColor: "#2563eb" },
  classBtnText: { color: "#334155", fontWeight: "700" },
  classBtnTextActive: { color: "white" },
  groupSwitch: {
    flexDirection: "row",
    backgroundColor: "#e2e8f0",
    padding: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  groupBtn: { flex: 1, borderRadius: 10, paddingVertical: 10, alignItems: "center" },
  groupBtnActive: { backgroundColor: "#2563eb" },
  groupBtnDisabled: { opacity: 0.45 },
  groupBtnText: { color: "#475569", fontSize: 13, fontWeight: "700" },
  groupBtnTextActive: { color: "white" },
  selectionSummary: {
    backgroundColor: "#eff6ff",
    borderColor: "#bfdbfe",
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
    padding: 10,
  },
  summaryItem: {
    backgroundColor: "white",
    borderRadius: 10,
    flexGrow: 1,
    minWidth: "30%",
    padding: 10,
  },
  summaryLabel: {
    color: "#64748b",
    fontSize: 11,
    fontWeight: "700",
  },
  summaryValue: {
    color: "#1e3a8a",
    fontSize: 18,
    fontWeight: "900",
    marginTop: 2,
  },
  marksGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 4 },
  markInputWrap: { width: "47%", marginBottom: 8 },
  markLabel: { fontSize: 12, color: "#64748b", marginBottom: 6, fontWeight: "600" },
  markInput: {
    borderWidth: 1.5,
    padding: 12,
    borderRadius: 12,
    fontSize: 15,
    textAlign: "center",
    marginBottom: 8,
  },
  primaryBtn: { backgroundColor: "#2563eb", padding: 16, borderRadius: 12, marginTop: 12 },
  primaryBtnText: { color: "white", textAlign: "center", fontSize: 16, fontWeight: "bold" },
  listSection: { marginHorizontal: 16, marginBottom: 12 },
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 17, fontWeight: "bold" },
  listActions: { flexDirection: "row", gap: 8 },
  clearBtn: { backgroundColor: "#fee2e2", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  clearBtnText: { color: "#dc2626", fontWeight: "600", fontSize: 13 },
  searchInput: { borderWidth: 1.5, padding: 12, borderRadius: 12, marginBottom: 12, fontSize: 14 },
  emptyState: { borderRadius: 16, padding: 32, alignItems: "center", elevation: 2 },
  emptyEmoji: { fontSize: 24, marginBottom: 8, color: "#94a3b8" },
  emptyTitle: { fontSize: 16, fontWeight: "bold" },
  emptyText: { fontSize: 13, color: "#94a3b8", marginTop: 4, textAlign: "center" },
  tableCard: {
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    elevation: 2,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  table: { minWidth: "100%" },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    minHeight: 48,
  },
  tableHeader: { backgroundColor: "#1e3a8a", borderBottomWidth: 0, minHeight: 44 },
  tableRowAlt: { backgroundColor: "#f8fafc" },
  tableRowAltDark: { backgroundColor: "#1e293b" },
  tableRowLast: { borderBottomWidth: 0 },
  th: {
    color: "#fff",
    fontSize: 11,
    fontWeight: "700",
    textAlign: "center",
    paddingVertical: 12,
    paddingHorizontal: 4,
    letterSpacing: 0.2,
  },
  td: {
    fontSize: 12,
    color: "#334155",
    textAlign: "center",
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  tdRank: { color: "#64748b", fontWeight: "600" },
  tdName: { textAlign: "left", fontWeight: "600", color: "#1e293b", paddingLeft: 8 },
  tdBold: { fontWeight: "700", color: "#1e3a8a" },
  tdCenter: { alignItems: "center", justifyContent: "center", paddingVertical: 8 },
  colRank: { width: 36 },
  colName: { width: 110 },
  colClass: { width: 48 },
  colMark: { width: 46 },
  colTotal: { width: 76 },
  colGrade: { width: 52 },
  colPdf: { width: 44 },
  colDel: { width: 40 },
  subjectGrade: {
    fontSize: 11,
    fontWeight: "bold",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    overflow: "hidden",
    textAlign: "center",
    minWidth: 22,
  },
  gradePill: {
    fontSize: 11,
    fontWeight: "bold",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    overflow: "hidden",
    textAlign: "center",
    minWidth: 28,
  },
  gradeA: { backgroundColor: "#dcfce7", color: "#16a34a" },
  gradeB: { backgroundColor: "#dbeafe", color: "#2563eb" },
  gradeC: { backgroundColor: "#ffedd5", color: "#ea580c" },
  gradeF: { backgroundColor: "#fee2e2", color: "#dc2626" },
  pdfCell: { alignItems: "center", justifyContent: "center", paddingVertical: 10 },
  pdfIcon: { fontSize: 10, color: "#2563eb", fontWeight: "800" },
  delCell: { alignItems: "center", justifyContent: "center", paddingVertical: 10 },
  deleteBtnText: { color: "#dc2626", fontWeight: "bold", fontSize: 14 },
  tableHint: {
    fontSize: 11,
    color: "#94a3b8",
    textAlign: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderTopWidth: 1,
  },
  gradeScale: { marginHorizontal: 16, marginBottom: 24, padding: 16, borderRadius: 16, elevation: 2 },
  gradeScaleTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748b",
    marginBottom: 10,
    textAlign: "center",
  },
  gradeScaleRow: { flexDirection: "row", justifyContent: "space-around", flexWrap: "wrap", gap: 10 },
  scaleItem: { alignItems: "center" },
  scaleGrade: { fontSize: 20, fontWeight: "bold" },
  scaleRange: { fontSize: 11, color: "#94a3b8", marginTop: 2 },
});
