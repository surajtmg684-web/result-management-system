import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from "react-native";
import {
  calculateSubjectGrade,
  getGradeFromGPA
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

export default function App() {
  const [themeMode, setThemeMode] = useState("light");
  const [name, setName] = useState("");
  const [dob, setDob] = useState("");
  const [school, setSchool] = useState("");
  const [symbolNo, setSymbolNo] = useState("");
  const [examYear, setExamYear] = useState(String(new Date().getFullYear()));
  const [classLevel, setClassLevel] = useState(9);
  const [subjectGroup, setSubjectGroup] = useState("compulsory");

  const visibleSubjects = useMemo(
    () => getSubjectsForClass(classLevel, subjectGroup),
    [classLevel, subjectGroup]
  );
  const resultSubjects = useMemo(
    () => getResultSubjectsForClass(classLevel),
    [classLevel]
  );
  // The saved result includes every subject for the selected class, so show
  // inputs for that same list. This prevents unseen Computer subjects from
  // triggering a "marks is required" error for Classes 9–12.
  const subjects = resultSubjects;
  const [marks, setMarks] = useState(() =>
    createEmptyMarks(getResultSubjectsForClass(9))
  );
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [exportingId, setExportingId] = useState(null);
  const [isLoadingSaved, setIsLoadingSaved] = useState(true);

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
    if (!SYMBOL_NUMBER_CLASSES.includes(nextClassLevel)) {
      setSymbolNo("");
    }
    setMarks(createEmptyMarks(getResultSubjectsForClass(nextClassLevel)));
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

    if (!trimmedName || !trimmedDob || !trimmedSchool || (needsSymbolNumber && !trimmedSymbol)) {
      Alert.alert("Missing Details", "Please fill in all required fields.");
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
      const practicalValue = subject.practicalMarks > 0 ? currentMarks.practical : "0";

      if (subject.theoryMarks > 0) {
        const error = validateMarks(theoryValue, subject.theoryMarks, subject.label, "theory");
        if (error) { Alert.alert("Invalid Marks", error); return; }
      }
      if (subject.practicalMarks > 0) {
        const error = validateMarks(practicalValue, subject.practicalMarks, subject.label, "practical");
        if (error) { Alert.alert("Invalid Marks", error); return; }
      }

      const theory = Number(theoryValue);
      const practical = Number(practicalValue);
      
      const { grade, point } = calculateSubjectGrade(
        theory, subject.theoryMarks,
        practical, subject.practicalMarks
      );

      if (grade === "NG") hasNG = true;

      subjectMarks[subject.key] = { theory, practical, total: theory + practical };
      subjectGrades[subject.key] = grade;

      totalPoints += point;
      totalSubjectsCount += 1;
      totalObtainedMarks += theory + practical;
      totalFullMarks += subject.fullMarks;
    }

    // Nepal CDC standard GPA calculation
    const calculatedGPA = hasNG ? 0.0 : Number((totalPoints / totalSubjectsCount).toFixed(2));
    const finalGrade = hasNG ? "NG" : getGradeFromGPA(calculatedGPA);

    const student = {
      id: Date.now().toString(),
      name: trimmedName,
      dob: trimmedDob,
      school: trimmedSchool,
      symbolNo: needsSymbolNumber ? trimmedSymbol : "",
      examYear: Number(trimmedYear),
      classLevel,
      subjectGroup,
      subjects: allSubjects,
      marks: subjectMarks,
      subjectGrades,
      gpa: calculatedGPA,
      total: totalObtainedMarks,
      totalFullMarks,
      grade: finalGrade,
    };

    saveStudents([...students, student]);
    setName(""); setDob(""); setSchool(""); setSymbolNo("");
    setMarks(createEmptyMarks(getResultSubjectsForClass(classLevel)));
  };

  const deleteStudent = (id) => {
    if (Platform.OS === "web") {
      if (window.confirm("Remove this student?")) saveStudents(students.filter((s) => s.id !== id));
    } else {
      Alert.alert("Delete Student", "Remove this student?", [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => saveStudents(students.filter((s) => s.id !== id)) },
      ]);
    }
  };

  const clearAll = () => {
    const remaining = students.filter((s) => Number(s.classLevel) !== Number(classLevel));
    if (Platform.OS === "web") {
      if (window.confirm(`Clear all Class ${classLevel} results?`)) saveStudents(remaining);
    } else {
      Alert.alert(`Clear Class ${classLevel}`, `Delete all Class ${classLevel} results?`, [
        { text: "Cancel", style: "cancel" },
        { text: "Clear", style: "destructive", onPress: () => saveStudents(remaining) },
      ]);
    }
  };

  const handleExportStudentPdf = async (student, roll) => {
    setExportingId(student.id);
    try {
      if (isWebPdfPrint()) Alert.alert("Print Marksheet", "Opening print view.");
      await generateAndShareStudentPdf(student, roll);
    } catch {
      Alert.alert("Export Failed", "Could not generate PDF.");
    } finally {
      setExportingId(null);
    }
  };

  const stats = useMemo(() => {
    const totalStudents = students.length;
    const passed = students.filter((s) => s.grade !== "NG").length;
    const gradeCounts = { "A+": 0, A: 0, "B+": 0, B: 0, "C+": 0, C: 0, D: 0, NG: 0 };
    students.forEach((s) => { if (gradeCounts[s.grade] !== undefined) gradeCounts[s.grade]++; });

    return { totalStudents, passSummary: `${passed}/${totalStudents}`, gradeCounts };
  }, [students]);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter(
      (s:any) => Number(s.classLevel) === Number(classLevel) && (!query || s.name.toLowerCase().includes(query))
    );
  }, [students, search, classLevel]);

  const dynamicContainer = themeMode === "dark" ? styles.darkContainer : themeMode === "eyecare" ? styles.eyeCareContainer : styles.lightContainer;
  const dynamicTextMain = themeMode === "dark" ? styles.textDarkMain : themeMode === "eyecare" ? styles.textEyeCareMain : styles.textLightMain;
  const dynamicCard = themeMode === "dark" ? styles.cardDark : themeMode === "eyecare" ? styles.cardEyeCare : styles.cardLight;
  const dynamicInput = themeMode === "dark" ? styles.inputDark : themeMode === "eyecare" ? styles.inputEyeCare : styles.inputLight;

  return (
    <SafeAreaView style={[styles.container, dynamicContainer]}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, dynamicTextMain]}>Nepal CDC Result Manager</Text>
          <Text style={[styles.subtitle, themeMode === "eyecare" && { color: "#78350f" }]}>
            Letter Grading System 2078 Compliant
          </Text>

          <View style={styles.themeSelector}>
            <TouchableOpacity style={[styles.themeBtn, themeMode === "light" && styles.themeBtnActiveLight]} onPress={() => setThemeMode("light")}>
              <Text style={[styles.themeBtnText, themeMode === "light" && styles.themeBtnTextActive]}>White</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.themeBtn, themeMode === "eyecare" && styles.themeBtnActiveEyeCare]} onPress={() => setThemeMode("eyecare")}>
              <Text style={[styles.themeBtnText, themeMode === "eyecare" && styles.themeBtnTextActiveEyeCare]}>Eye Care</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.themeBtn, themeMode === "dark" && styles.themeBtnActiveDark]} onPress={() => setThemeMode("dark")}>
              <Text style={[styles.themeBtnText, themeMode === "dark" && styles.themeBtnTextActive]}>Dark</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.formBox, dynamicCard]}>
          <Text style={[styles.formTitle, dynamicTextMain]}>Add Student Marksheet</Text>
          <TextInput placeholder="Student Name" style={[styles.input, dynamicInput]} value={name} onChangeText={setName} placeholderTextColor="#888" />
          <View style={styles.rowInputs}>
            <TextInput placeholder="DOB (28-Aug-1993)" style={[styles.input, styles.halfInput, dynamicInput]} value={dob} onChangeText={setDob} placeholderTextColor="#888" />
            {needsSymbolNumber && (
              <TextInput placeholder="Symbol No." style={[styles.input, styles.halfInput, dynamicInput]} value={symbolNo} onChangeText={setSymbolNo} placeholderTextColor="#888" />
            )}
          </View>
          <TextInput placeholder="School Name" style={[styles.input, dynamicInput]} value={school} onChangeText={setSchool} placeholderTextColor="#888" />
          <TextInput placeholder="Exam Year (e.g. 2026)" style={[styles.input, dynamicInput]} value={examYear} onChangeText={setExamYear} keyboardType="numeric" maxLength={4} placeholderTextColor="#888" />

          <Text style={[styles.markLabel, themeMode === "eyecare" && { color: "#78350f" }]}>Select Class</Text>
          <View style={styles.classGrid}>
            {CLASSES.map((item) => (
              <TouchableOpacity key={item} style={[styles.classBtn, classLevel === item && styles.classBtnActive]} onPress={() => handleClassChange(item)}>
                <Text style={[styles.classBtnText, classLevel === item && styles.classBtnTextActive]}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.marksGrid}>
            {subjects.map((subject) => (
              <View key={subject.key} style={styles.markInputWrap}>
                <Text style={[styles.markLabel, themeMode === "eyecare" && { color: "#78350f" }]} numberOfLines={2}>
                  {subject.label}
                </Text>
                {subject.theoryMarks > 0 && (
                  <TextInput
                    placeholder={`TH / ${subject.theoryMarks} (Min 35%)`}
                    style={[styles.markInput, dynamicInput]}
                    keyboardType="numeric"
                    value={marks[subject.key]?.theory ?? ""}
                    onChangeText={(v) => setMarks((prev) => ({ ...prev, [subject.key]: { ...prev[subject.key], theory: v.replace(/[^0-9.]/g, "") } }))}
                    placeholderTextColor="#888"
                  />
                )}
                {subject.practicalMarks > 0 && (
                  <TextInput
                    placeholder={`PR / ${subject.practicalMarks} (Min 40%)`}
                    style={[styles.markInput, dynamicInput]}
                    keyboardType="numeric"
                    value={marks[subject.key]?.practical ?? ""}
                    onChangeText={(v) => setMarks((prev) => ({ ...prev, [subject.key]: { ...prev[subject.key], practical: v.replace(/[^0-9.]/g, "") } }))}
                    placeholderTextColor="#888"
                  />
                )}
              </View>
            ))}
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={addStudent}>
            <Text style={styles.primaryBtnText}>Save & Calculate Grade</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.listSection}>
          <View style={styles.listHeader}>
            <Text style={[styles.sectionTitle, dynamicTextMain]}>Class {classLevel} Results ({filteredStudents.length})</Text>
            {filteredStudents.length > 0 && (
              <TouchableOpacity style={styles.clearBtn} onPress={clearAll}>
                <Text style={styles.clearBtnText}>Clear Class {classLevel}</Text>
              </TouchableOpacity>
            )}
          </View>

          {filteredStudents.map((item, index) => (
            <View key={item.id} style={[styles.tableCard, dynamicCard, { marginBottom: 10, padding: 12 }]}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View>
                  <Text style={[{ fontSize: 16, fontWeight: "bold" }, dynamicTextMain]}>{item.name}</Text>
                  <Text style={{ fontSize: 12, color: "#64748b" }}>GPA: {item.gpa > 0 ? item.gpa : "NG"}</Text>
                </View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={[styles.gradePill, gradeStyle(item.grade)]}>{item.grade}</Text>
                  <TouchableOpacity onPress={() => handleExportStudentPdf(item, index + 1)}>
                    <Text style={{ color: "#2563eb", fontWeight: "bold" }}>PDF</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => deleteStudent(item.id)}>
                    <Text style={{ color: "#dc2626", fontWeight: "bold", marginLeft: 8 }}>X</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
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
  inputEyeCare: { backgroundColor: "#fef3c7", borderColor: "#fcd34d", color: "#451a03" },
  header: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8, alignItems: "center" },
  title: { fontSize: 24, fontWeight: "bold" },
  subtitle: { fontSize: 13, color: "#64748b", marginTop: 2 },
  themeSelector: { flexDirection: "row", backgroundColor: "rgba(0,0,0,0.06)", padding: 4, borderRadius: 20, marginTop: 10, gap: 4 },
  themeBtn: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 16 },
  themeBtnActiveLight: { backgroundColor: "#ffffff" },
  themeBtnActiveEyeCare: { backgroundColor: "#fcd34d" },
  themeBtnActiveDark: { backgroundColor: "#334155" },
  themeBtnText: { fontSize: 12, fontWeight: "700", color: "#64748b" },
  themeBtnTextActive: { color: "#2563eb" },
  themeBtnTextActiveEyeCare: { color: "#78350f" },
  formBox: { marginHorizontal: 16, padding: 16, borderRadius: 16, marginBottom: 12, borderWidth: 1 },
  formTitle: { fontSize: 16, fontWeight: "bold", marginBottom: 12 },
  input: { borderWidth: 1.5, padding: 12, borderRadius: 10, marginBottom: 10, fontSize: 14 },
  rowInputs: { flexDirection: "row", gap: 8 },
  halfInput: { flex: 1 },
  classGrid: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 12, marginTop: 4 },
  classBtn: { width: 34, height: 32, borderRadius: 8, backgroundColor: "#e2e8f0", alignItems: "center", justifyContent: "center" },
  classBtnActive: { backgroundColor: "#2563eb" },
  classBtnText: { color: "#334155", fontWeight: "700", fontSize: 12 },
  classBtnTextActive: { color: "white" },
  marksGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  markInputWrap: { width: "48%", marginBottom: 6 },
  markLabel: { fontSize: 12, color: "#64748b", marginBottom: 4, fontWeight: "600" },
  markInput: { borderWidth: 1.5, padding: 10, borderRadius: 8, fontSize: 13, textAlign: "center", marginBottom: 4 },
  primaryBtn: { backgroundColor: "#2563eb", padding: 14, borderRadius: 10, marginTop: 10 },
  primaryBtnText: { color: "white", textAlign: "center", fontSize: 15, fontWeight: "bold" },
  listSection: { marginHorizontal: 16, marginBottom: 20 },
  listHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: "bold" },
  clearBtn: { backgroundColor: "#fee2e2", paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  clearBtnText: { color: "#dc2626", fontWeight: "600", fontSize: 12 },
  tableCard: { borderRadius: 12, borderWidth: 1 },
  gradePill: { fontSize: 12, fontWeight: "bold", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, textAlign: "center" },
  gradeA: { backgroundColor: "#dcfce7", color: "#16a34a" },
  gradeB: { backgroundColor: "#dbeafe", color: "#2563eb" },
  gradeC: { backgroundColor: "#ffedd5", color: "#ea580c" },
  gradeF: { backgroundColor: "#fee2e2", color: "#dc2626" },
});
