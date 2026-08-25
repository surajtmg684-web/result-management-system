import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { calculateSubjectGrade, getGradeFromGPA } from "../../constants/grading";
import {
  generateAndShareStudentPdf,
  isWebPdfPrint,
} from "../../utils/generateReportPdf";

const DEFAULT_SCHOOL = "Saraswati Niketan Secondary School";
const STORAGE_KEY = "student-result-manager:saved-results";
const CLASSES = Array.from({ length: 12 }, (_, index) => index + 1);
const SYMBOL_NUMBER_CLASSES = [8, 10, 12];

function makeSubject(key, label, short, theoryMarks, practicalMarks) {
  return {
    key,
    label,
    short,
    fullMarks: theoryMarks + practicalMarks,
    theoryMarks,
    practicalMarks,
  };
}

function primarySubjects() {
  return [
    makeSubject("nepali", "Nepali", "NEP", 50, 50),
    makeSubject("english", "English", "ENG", 50, 50),
    makeSubject("math", "Mathematics", "MATH", 50, 50),
    makeSubject("hamro_serofero", "Hamro Serofero", "HS", 50, 50),
    makeSubject("local", "Local Subject / Mother Tongue", "LOC", 50, 50),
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
  6: basicSubjects("Local Subject / Technical Subject"),
  7: basicSubjects("Local Subject / Technical Subject"),
  8: basicSubjects("Local Subject / Technical Subject"),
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

function getResultSubjectsForClass(classLevel) {
  const compulsory = COMPULSORY_SUBJECTS_BY_CLASS[classLevel] ?? [];
  const engineering = COMPUTER_ENGINEERING_SUBJECTS_BY_CLASS[classLevel] ?? [];
  return [...compulsory, ...engineering];
}

function createEmptyMarks(subjects) {
  return subjects.reduce((acc, subject) => {
    acc[subject.key] = { theory: "", practical: "" };
    return acc;
  }, {});
}

export default function ResultsScreen() {
  const [themeMode, setThemeMode] = useState("light");
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [school, setSchool] = useState(DEFAULT_SCHOOL);
  const [rollNo, setRollNo] = useState("");
  const [symbolNo, setSymbolNo] = useState("");
  const [examYear, setExamYear] = useState(String(new Date().getFullYear()));
  const [classLevel, setClassLevel] = useState(9);
  const [subjectGroup, setSubjectGroup] = useState("compulsory");
  const [marks, setMarks] = useState(() =>
    createEmptyMarks(getResultSubjectsForClass(9))
  );
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [exportingId, setExportingId] = useState(null);
  const [isLoadingSaved, setIsLoadingSaved] = useState(true);

  const hasEngineeringSubjects = Boolean(
    COMPUTER_ENGINEERING_SUBJECTS_BY_CLASS[classLevel]
  );
  const compulsorySubjects = useMemo(
    () => COMPULSORY_SUBJECTS_BY_CLASS[classLevel] ?? [],
    [classLevel]
  );
  const engineeringSubjects = useMemo(
    () => COMPUTER_ENGINEERING_SUBJECTS_BY_CLASS[classLevel] ?? [],
    [classLevel]
  );
  const visibleSubjects = useMemo(
    () =>
      subjectGroup === "computer" && hasEngineeringSubjects
        ? engineeringSubjects
        : compulsorySubjects,
    [subjectGroup, hasEngineeringSubjects, engineeringSubjects, compulsorySubjects]
  );

  const needsSymbolNumber = SYMBOL_NUMBER_CLASSES.includes(classLevel);

  useEffect(() => {
    const loadSavedResults = async () => {
      try {
        const saved = await AsyncStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) setStudents(parsed);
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
      Alert.alert("Save Failed", "Result could not be saved permanently.");
    }
  };

  function gradeStyle(grade) {
    if (grade === "A" || grade === "A+") return styles.gradeA;
    if (grade === "B" || grade === "B+") return styles.gradeB;
    if (grade === "C" || grade === "C+" || grade === "D") return styles.gradeC;
    return styles.gradeF;
  }

  const handleClassChange = (nextClassLevel) => {
    setClassLevel(nextClassLevel);
    setSubjectGroup("compulsory");
    if (!SYMBOL_NUMBER_CLASSES.includes(nextClassLevel)) setSymbolNo("");
    setMarks(createEmptyMarks(getResultSubjectsForClass(nextClassLevel)));
  };

  const handleSubjectGroupChange = (nextSubjectGroup) => {
    if (
      nextSubjectGroup === "computer" &&
      !COMPUTER_ENGINEERING_SUBJECTS_BY_CLASS[classLevel]
    ) {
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

  const updateMark = (subjectKey, part, rawValue) => {
    const cleaned = rawValue.replace(/[^0-9.]/g, "");
    setMarks((prev) => ({
      ...prev,
      [subjectKey]: {
        theory: prev[subjectKey]?.theory ?? "",
        practical: prev[subjectKey]?.practical ?? "",
        [part]: cleaned,
      },
    }));
  };

  const addStudent = () => {
    const trimmedName = name.trim();
    const trimmedDob = dob.trim();
    const trimmedSchool = school.trim() || DEFAULT_SCHOOL;
    const trimmedRoll = rollNo.trim();
    const trimmedSymbol = symbolNo.trim();
    const trimmedYear = examYear.trim();

    if (!trimmedName || !trimmedDob || !trimmedSchool) {
      Alert.alert("Missing Details", "Please fill in name, DOB, and school.");
      return;
    }
    if (!trimmedRoll) {
      Alert.alert("Missing Roll No.", "Please enter the roll number.");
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

    const allSubjects = getResultSubjectsForClass(classLevel);
    const subjectMarks = {};
    const subjectGrades = {};
    let totalPoints = 0;
    let totalSubjectsCount = 0;
    let totalObtainedMarks = 0;
    let totalFullMarks = 0;
    let hasNG = false;

    for (const subject of allSubjects) {
      const currentMarks = marks[subject.key] ?? { theory: "", practical: "" };
      const theoryValue = subject.theoryMarks > 0 ? currentMarks.theory : "0";
      const practicalValue =
        subject.practicalMarks > 0 ? currentMarks.practical : "0";

      if (subject.theoryMarks > 0) {
        const error = validateMarks(
          theoryValue,
          subject.theoryMarks,
          subject.label,
          "theory"
        );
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
          "practical"
        );
        if (error) {
          Alert.alert("Invalid Marks", error);
          return;
        }
      }

      const theory = Number(theoryValue);
      const practical = Number(practicalValue);
      const { grade, point } = calculateSubjectGrade(
        theory,
        subject.theoryMarks,
        practical,
        subject.practicalMarks
      );

      if (grade === "NG") hasNG = true;

      subjectMarks[subject.key] = {
        theory,
        practical,
        total: theory + practical,
      };
      subjectGrades[subject.key] = grade;
      totalPoints += point;
      totalSubjectsCount += 1;
      totalObtainedMarks += theory + practical;
      totalFullMarks += subject.fullMarks;
    }

    const calculatedGPA = hasNG
      ? 0.0
      : Number((totalPoints / totalSubjectsCount).toFixed(2));
    const finalGrade = hasNG ? "NG" : getGradeFromGPA(calculatedGPA);

    const student = {
      id: Date.now().toString(),
      name: trimmedName,
      dob: trimmedDob,
      school: trimmedSchool,
      rollNo: trimmedRoll,
      symbolNo: needsSymbolNumber ? trimmedSymbol : "",
      examYear: Number(trimmedYear),
      classLevel,
      subjects: allSubjects,
      marks: subjectMarks,
      subjectGrades,
      gpa: calculatedGPA,
      total: totalObtainedMarks,
      totalFullMarks,
      grade: finalGrade,
    };

    saveStudents([...students, student]);
    setName("");
    setDob("");
    setSchool(DEFAULT_SCHOOL);
    setRollNo("");
    setSymbolNo("");
    setExamYear(String(new Date().getFullYear()));
    setSubjectGroup("compulsory");
    setMarks(createEmptyMarks(getResultSubjectsForClass(classLevel)));
  };

  const deleteStudent = (id) => {
    const doDelete = () =>
      saveStudents(students.filter((s) => s.id !== id));

    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm("Remove this student?")) {
        doDelete();
      }
      return;
    }

    Alert.alert("Delete Student", "Remove this student?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: doDelete },
    ]);
  };

  const clearAll = () => {
    const remaining = students.filter(
      (s) => Number(s.classLevel) !== Number(classLevel)
    );
    if (Platform.OS === "web") {
      if (
        typeof window !== "undefined" &&
        window.confirm(`Clear all Class ${classLevel} results?`)
      ) {
        saveStudents(remaining);
      }
      return;
    }
    Alert.alert(`Clear Class ${classLevel}`, `Delete all Class ${classLevel} results?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Clear", style: "destructive", onPress: () => saveStudents(remaining) },
    ]);
  };

  const handleExportStudentPdf = async (student, roll) => {
    setExportingId(student.id);
    try {
      if (isWebPdfPrint()) {
        Alert.alert("Print Marksheet", "Opening print view.");
      }
      await generateAndShareStudentPdf(student, roll);
    } catch {
      Alert.alert("Export Failed", "Could not generate PDF.");
    } finally {
      setExportingId(null);
    }
  };

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter(
      (s) =>
        Number(s.classLevel) === Number(classLevel) &&
        (!query || s.name.toLowerCase().includes(query))
    );
  }, [students, search, classLevel]);

  const dynamicContainer =
    themeMode === "dark"
      ? styles.darkContainer
      : themeMode === "eyecare"
        ? styles.eyeCareContainer
        : styles.lightContainer;
  const dynamicTextMain =
    themeMode === "dark"
      ? styles.textDarkMain
      : themeMode === "eyecare"
        ? styles.textEyeCareMain
        : styles.textLightMain;
  const dynamicCard =
    themeMode === "dark"
      ? styles.cardDark
      : themeMode === "eyecare"
        ? styles.cardEyeCare
        : styles.cardLight;
  const dynamicInput =
    themeMode === "dark"
      ? styles.inputDark
      : themeMode === "eyecare"
        ? styles.inputEyeCare
        : styles.inputLight;
  const eyeCareLabel = themeMode === "eyecare" ? { color: "#78350f" } : null;

  return (
    <SafeAreaView style={[styles.container, dynamicContainer]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, dynamicTextMain]}>Nepal CDC Result Manager</Text>
          <Text style={[styles.subtitle, eyeCareLabel]}>
            Letter Grading System 2078 Compliant
          </Text>
          <Text style={styles.savedHint}>
            {isLoadingSaved
              ? "Loading saved results..."
              : "Saved results stay on this device"}
          </Text>

          <View style={styles.themeSelector}>
            <TouchableOpacity
              style={[
                styles.themeBtn,
                themeMode === "light" && styles.themeBtnActiveLight,
              ]}
              onPress={() => setThemeMode("light")}
            >
              <Text
                style={[
                  styles.themeBtnText,
                  themeMode === "light" && styles.themeBtnTextActive,
                ]}
              >
                White
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.themeBtn,
                themeMode === "eyecare" && styles.themeBtnActiveEyeCare,
              ]}
              onPress={() => setThemeMode("eyecare")}
            >
              <Text
                style={[
                  styles.themeBtnText,
                  themeMode === "eyecare" && styles.themeBtnTextActiveEyeCare,
                ]}
              >
                Eye Care
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.themeBtn,
                themeMode === "dark" && styles.themeBtnActiveDark,
              ]}
              onPress={() => setThemeMode("dark")}
            >
              <Text
                style={[
                  styles.themeBtnText,
                  themeMode === "dark" && styles.themeBtnTextActive,
                ]}
              >
                Dark
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.formBox, dynamicCard]}>
          <Text style={[styles.formTitle, dynamicTextMain]}>Add Student Marksheet</Text>
          <TextInput
            placeholder="Student Name"
            style={[styles.input, dynamicInput]}
            value={name}
            onChangeText={setName}
            placeholderTextColor="#888"
          />
          <View style={styles.rowInputs}>
            <TextInput
              placeholder="DOB (28-Aug-1993)"
              style={[styles.input, styles.halfInput, dynamicInput]}
              value={dob}
              onChangeText={setDob}
              placeholderTextColor="#888"
            />
            <TextInput
              placeholder="Roll No."
              style={[styles.input, styles.halfInput, dynamicInput]}
              value={rollNo}
              onChangeText={setRollNo}
              keyboardType="numeric"
              placeholderTextColor="#888"
            />
          </View>
          {needsSymbolNumber && (
            <TextInput
              placeholder="Symbol No."
              style={[styles.input, dynamicInput]}
              value={symbolNo}
              onChangeText={setSymbolNo}
              placeholderTextColor="#888"
            />
          )}
          <TextInput
            placeholder={DEFAULT_SCHOOL}
            style={[styles.input, dynamicInput]}
            value={school}
            onChangeText={setSchool}
            placeholderTextColor="#888"
          />
          <TextInput
            placeholder="Exam Year (e.g. 2026)"
            style={[styles.input, dynamicInput]}
            value={examYear}
            onChangeText={setExamYear}
            keyboardType="numeric"
            maxLength={4}
            placeholderTextColor="#888"
          />

          <Text style={[styles.markLabel, eyeCareLabel]}>Select Class</Text>
          <View style={styles.classGrid}>
            {CLASSES.map((item) => (
              <TouchableOpacity
                key={item}
                style={[styles.classBtn, classLevel === item && styles.classBtnActive]}
                onPress={() => handleClassChange(item)}
              >
                <Text
                  style={[
                    styles.classBtnText,
                    classLevel === item && styles.classBtnTextActive,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {hasEngineeringSubjects ? (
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
          ) : (
            <Text style={styles.groupHint}>
              Computer Engineering is available for classes 9–12
            </Text>
          )}

          <Text style={[styles.subjectSectionTitle, dynamicTextMain]}>
            {subjectGroup === "computer"
              ? "Computer Engineering Subjects"
              : "Compulsory Subjects"}
          </Text>
          <View style={styles.marksGrid}>
            {visibleSubjects.map((subject) => (
              <View key={subject.key} style={styles.markInputWrap}>
                <Text style={[styles.markLabel, eyeCareLabel]} numberOfLines={2}>
                  {subject.label}
                </Text>
                {subject.theoryMarks > 0 && (
                  <TextInput
                    placeholder={`TH / ${subject.theoryMarks} (Min 35%)`}
                    style={[styles.markInput, dynamicInput]}
                    keyboardType="numeric"
                    value={marks[subject.key]?.theory ?? ""}
                    onChangeText={(v) => updateMark(subject.key, "theory", v)}
                    placeholderTextColor="#888"
                  />
                )}
                {subject.practicalMarks > 0 && (
                  <TextInput
                    placeholder={`PR / ${subject.practicalMarks} (Min 40%)`}
                    style={[styles.markInput, dynamicInput]}
                    keyboardType="numeric"
                    value={marks[subject.key]?.practical ?? ""}
                    onChangeText={(v) => updateMark(subject.key, "practical", v)}
                    placeholderTextColor="#888"
                  />
                )}
              </View>
            ))}
          </View>

          {hasEngineeringSubjects && (
            <Text style={styles.groupHint}>
              Fill Compulsory, then switch to Computer Engineering. Both groups are
              saved in the PDF.
            </Text>
          )}

          <TouchableOpacity style={styles.primaryBtn} onPress={addStudent}>
            <Text style={styles.primaryBtnText}>Save & Calculate Grade</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.listSection}>
          <View style={styles.listHeader}>
            <Text style={[styles.sectionTitle, dynamicTextMain]}>
              Class {classLevel} Results ({filteredStudents.length})
            </Text>
            {filteredStudents.length > 0 && (
              <TouchableOpacity style={styles.clearBtn} onPress={clearAll}>
                <Text style={styles.clearBtnText}>Clear Class {classLevel}</Text>
              </TouchableOpacity>
            )}
          </View>

          {students.length > 0 && (
            <TextInput
              placeholder="Search by name..."
              style={[styles.searchInput, dynamicInput]}
              value={search}
              onChangeText={setSearch}
              placeholderTextColor="#888"
            />
          )}

          {filteredStudents.length === 0 ? (
            <View style={[styles.emptyState, dynamicCard]}>
              <Text style={[styles.emptyTitle, dynamicTextMain]}>
                {students.length === 0 ? "No results yet" : "No students found"}
              </Text>
              <Text style={styles.emptyText}>
                {students.length === 0
                  ? "Add student marks using the form above"
                  : "Try a different search or class"}
              </Text>
            </View>
          ) : (
            filteredStudents.map((item, index) => (
              <View
                key={item.id}
                style={[styles.tableCard, dynamicCard, styles.resultCard]}
              >
                <View style={styles.resultRow}>
                  <View style={styles.resultInfo}>
                    <Text style={[styles.resultName, dynamicTextMain]}>
                      {item.name}
                    </Text>
                    <Text style={styles.resultMeta}>
                      Roll: {item.rollNo || "—"} · GPA:{" "}
                      {item.gpa > 0 ? item.gpa : "NG"} · {item.total}/
                      {item.totalFullMarks}
                    </Text>
                  </View>
                  <View style={styles.resultActions}>
                    <Text style={[styles.gradePill, gradeStyle(item.grade)]}>
                      {item.grade}
                    </Text>
                    <TouchableOpacity
                      onPress={() => handleExportStudentPdf(item, index + 1)}
                      disabled={exportingId === item.id}
                      style={styles.pdfBtn}
                    >
                      {exportingId === item.id ? (
                        <ActivityIndicator color="#2563eb" size="small" />
                      ) : (
                        <Text style={styles.pdfBtnText}>PDF</Text>
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => deleteStudent(item.id)}>
                      <Text style={styles.deleteBtnText}>X</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  lightContainer: { backgroundColor: "#f0f4ff" },
  darkContainer: { backgroundColor: "#0f172a" },
  eyeCareContainer: { backgroundColor: "#fef3c7" },
  textLightMain: { color: "#1e3a8a" },
  textDarkMain: { color: "#f8fafc" },
  textEyeCareMain: { color: "#451a03" },
  cardLight: { backgroundColor: "white", borderColor: "#e2e8f0" },
  cardDark: { backgroundColor: "#1e293b", borderColor: "#334155" },
  cardEyeCare: { backgroundColor: "#fffbeb", borderColor: "#fde68a" },
  inputLight: { backgroundColor: "#f8fafc", borderColor: "#e2e8f0", color: "#000" },
  inputDark: { backgroundColor: "#0f172a", borderColor: "#334155", color: "#fff" },
  inputEyeCare: {
    backgroundColor: "#fef3c7",
    borderColor: "#fcd34d",
    color: "#451a03",
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
    alignItems: "center",
  },
  title: { fontSize: 24, fontWeight: "bold" },
  subtitle: { fontSize: 13, color: "#64748b", marginTop: 2 },
  savedHint: {
    color: "#2563eb",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 6,
  },
  themeSelector: {
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.06)",
    padding: 4,
    borderRadius: 20,
    marginTop: 10,
    gap: 4,
  },
  themeBtn: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 16 },
  themeBtnActiveLight: { backgroundColor: "#ffffff" },
  themeBtnActiveEyeCare: { backgroundColor: "#fcd34d" },
  themeBtnActiveDark: { backgroundColor: "#334155" },
  themeBtnText: { fontSize: 12, fontWeight: "700", color: "#64748b" },
  themeBtnTextActive: { color: "#2563eb" },
  themeBtnTextActiveEyeCare: { color: "#78350f" },
  formBox: {
    marginHorizontal: 16,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  formTitle: { fontSize: 16, fontWeight: "bold", marginBottom: 12 },
  input: {
    borderWidth: 1.5,
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
    fontSize: 14,
  },
  rowInputs: { flexDirection: "row", gap: 8 },
  halfInput: { flex: 1 },
  classGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 12,
    marginTop: 4,
  },
  classBtn: {
    width: 34,
    height: 32,
    borderRadius: 8,
    backgroundColor: "#e2e8f0",
    alignItems: "center",
    justifyContent: "center",
  },
  classBtnActive: { backgroundColor: "#2563eb" },
  classBtnText: { color: "#334155", fontWeight: "700", fontSize: 12 },
  classBtnTextActive: { color: "white" },
  groupSwitch: {
    flexDirection: "row",
    backgroundColor: "#dbeafe",
    borderWidth: 2,
    borderColor: "#2563eb",
    padding: 4,
    borderRadius: 12,
    marginBottom: 12,
  },
  groupBtn: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: "center",
  },
  groupBtnActive: { backgroundColor: "#2563eb" },
  groupBtnText: { color: "#1e3a8a", fontSize: 13, fontWeight: "700" },
  groupBtnTextActive: { color: "white" },
  groupHint: {
    color: "#2563eb",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 10,
    textAlign: "center",
  },
  subjectSectionTitle: {
    fontSize: 14,
    fontWeight: "800",
    marginBottom: 8,
  },
  marksGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  markInputWrap: { width: "48%", marginBottom: 6 },
  markLabel: {
    fontSize: 12,
    color: "#64748b",
    marginBottom: 4,
    fontWeight: "600",
  },
  markInput: {
    borderWidth: 1.5,
    padding: 10,
    borderRadius: 8,
    fontSize: 13,
    textAlign: "center",
    marginBottom: 4,
  },
  primaryBtn: {
    backgroundColor: "#2563eb",
    padding: 14,
    borderRadius: 10,
    marginTop: 10,
  },
  primaryBtnText: {
    color: "white",
    textAlign: "center",
    fontSize: 15,
    fontWeight: "bold",
  },
  listSection: { marginHorizontal: 16, marginBottom: 20 },
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: "bold" },
  clearBtn: {
    backgroundColor: "#fee2e2",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  clearBtnText: { color: "#dc2626", fontWeight: "600", fontSize: 12 },
  searchInput: {
    borderWidth: 1.5,
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
    fontSize: 14,
  },
  emptyState: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 28,
    alignItems: "center",
  },
  emptyTitle: { fontSize: 16, fontWeight: "bold" },
  emptyText: {
    fontSize: 13,
    color: "#94a3b8",
    marginTop: 4,
    textAlign: "center",
  },
  tableCard: { borderRadius: 12, borderWidth: 1 },
  resultCard: { marginBottom: 10, padding: 12 },
  resultRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  resultInfo: { flex: 1, paddingRight: 8 },
  resultName: { fontSize: 16, fontWeight: "bold" },
  resultMeta: { fontSize: 12, color: "#64748b", marginTop: 2 },
  resultActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  gradePill: {
    fontSize: 12,
    fontWeight: "bold",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    textAlign: "center",
  },
  gradeA: { backgroundColor: "#dcfce7", color: "#16a34a" },
  gradeB: { backgroundColor: "#dbeafe", color: "#2563eb" },
  gradeC: { backgroundColor: "#ffedd5", color: "#ea580c" },
  gradeF: { backgroundColor: "#fee2e2", color: "#dc2626" },
  pdfBtn: { minWidth: 28, alignItems: "center" },
  pdfBtnText: { color: "#2563eb", fontWeight: "bold" },
  deleteBtnText: { color: "#dc2626", fontWeight: "bold", marginLeft: 4 },
});
