import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

const FEATURES = [
  {
    icon: "📊",
    title: "Dashboard",
    desc: "View total students, class grade, pass count, and top performer at a glance.",
  },
  {
    icon: "➕",
    title: "Add Results",
    desc: "Enter student name and marks for English, Nepali, Mathematics, Science, Social Studies, Computer Science, Optional Mathematics, and Accountancy (0–100 each).",
  },
  {
    icon: "🏅",
    title: "Auto Grading",
    desc: "Grades are calculated automatically: A (Outstanding), B (Good), C (Satisfactory), F (Fail).",
  },
  {
    icon: "🔍",
    title: "Search & Sort",
    desc: "Search students by name. Results are ranked by overall grade.",
  },
  {
    icon: "📄",
    title: "PDF Export",
    desc: "Generate a professional PDF report and share it via WhatsApp, email, or save to files.",
  },
];

export default function AboutScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.badge}>Class 10 · OJT Project</Text>
        <Text style={styles.title}>About This App</Text>
        <Text style={styles.description}>
          This is a Student Result Management System built as an On-the-Job
          Training (OJT) project. It helps teachers track Class 10 exam marks,
          calculate grades, and export result reports as PDF.
        </Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Features</Text>
          {FEATURES.map((item) => (
            <View key={item.title} style={styles.featureCard}>
              <Text style={styles.featureIcon}>{item.icon}</Text>
              <View style={styles.featureText}>
                <Text style={styles.featureTitle}>{item.title}</Text>
                <Text style={styles.featureDesc}>{item.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Technologies Used</Text>
          <View style={styles.techRow}>
            {["React Native", "Expo", "JavaScript", "PDF Export"].map((tech) => (
              <View key={tech} style={styles.techChip}>
                <Text style={styles.techText}>{tech}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Built with ❤️ for Class 10 OJT Presentation
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f0f4ff",
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  badge: {
    alignSelf: "center",
    backgroundColor: "#dbeafe",
    color: "#1d4ed8",
    fontSize: 12,
    fontWeight: "600",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
    overflow: "hidden",
    marginBottom: 8,
  },
  title: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#1e3a8a",
    textAlign: "center",
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    color: "#475569",
    lineHeight: 22,
    textAlign: "center",
    marginBottom: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1e3a8a",
    marginBottom: 12,
  },
  featureCard: {
    backgroundColor: "white",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 14,
    marginBottom: 10,
    elevation: 2,
  },
  featureIcon: {
    fontSize: 28,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1e293b",
  },
  featureDesc: {
    fontSize: 13,
    color: "#64748b",
    marginTop: 4,
    lineHeight: 19,
  },
  techRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  techChip: {
    backgroundColor: "#eff6ff",
    borderWidth: 1,
    borderColor: "#bfdbfe",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  techText: {
    color: "#2563eb",
    fontWeight: "600",
    fontSize: 13,
  },
  footer: {
    alignItems: "center",
    marginTop: 8,
  },
  footerText: {
    fontSize: 13,
    color: "#94a3b8",
  },
});
