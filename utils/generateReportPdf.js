import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;

// लोगोका Direct Links
const NEPAL_EMBLEM_URL = "https://cdn.phototourl.com/free/2026-08-24-cd66f786-f2ce-4457-ba1d-cf7d391f7bd3.webp";
const SCHOOL_LOGO_URL = "https://cdn.phototourl.com/free/2026-08-24-8d8c8e08-9d56-4328-b094-3152ff37a1b3.png"; // Saraswati Niketan Logo Direct Link

function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatIssueDate(date) {
  const day = date.getDate();
  const month = date
    .toLocaleDateString("en-GB", { month: "long" })
    .toUpperCase();
  const year = date.getFullYear();
  return `${day} ${month}, ${year}`;
}

function getGradeFromPercentage(pct) {
  if (pct >= 90) return { grade: "A+", gp: 4.0 };
  if (pct >= 80) return { grade: "A", gp: 3.6 };
  if (pct >= 70) return { grade: "B+", gp: 3.2 };
  if (pct >= 60) return { grade: "B", gp: 2.8 };
  if (pct >= 50) return { grade: "C+", gp: 2.4 };
  if (pct >= 40) return { grade: "C", gp: 2.0 };
  if (pct >= 35) return { grade: "D", gp: 1.6 };
  return { grade: "NG", gp: 0.0 };
}

function buildMarksheetHtml(student, roll) {
  const name = escapeHtml(student.name);
  const dob = escapeHtml(student.dob || "—");
  const schoolName =
    (student.school && String(student.school).trim()) ||
    "Saraswati Niketan Secondary School";
  const school = escapeHtml(schoolName);
  const symbolNo = escapeHtml(student.symbolNo || "—");
  const examYear = student.examYear || new Date().getFullYear();
  const issueDate = formatIssueDate(new Date());
  const rawRoll =
    student.rollNo != null && String(student.rollNo).trim() !== ""
      ? String(student.rollNo).trim()
      : roll != null
        ? String(roll)
        : "";
  const rollNo = rawRoll ? escapeHtml(rawRoll) : "—";
  const classLevel = student.classLevel || "—";

  const subjects = student.subjects || [];
  let subjectRows = "";
  let totalGP = 0;
  let subjectCount = 0;

  subjects.forEach((sub) => {
    const mark = student.marks?.[sub.key] || { theory: 0, practical: 0 };
    const theoryObtained = Number(mark.theory ?? 0);
    const practicalObtained = Number(mark.practical ?? 0);

    const thMax = sub.theoryMarks || 75;
    const prMax = sub.practicalMarks || 25;

    const thPct = thMax > 0 ? (theoryObtained / thMax) * 100 : 0;
    const prPct = prMax > 0 ? (practicalObtained / prMax) * 100 : 0;

    const thGrade = getGradeFromPercentage(thPct);
    const prGrade = getGradeFromPercentage(prPct);

    const totalObtained = theoryObtained + practicalObtained;
    const totalMax = thMax + prMax;
    const combinedPct = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;

    const isPass = (thMax === 0 || thPct >= 35) && (prMax === 0 || prPct >= 40);
    const finalGradeObj = isPass ? getGradeFromPercentage(combinedPct) : { grade: "NG", gp: 0.0 };

    totalGP += finalGradeObj.gp;
    subjectCount += 1;

    const subName = (sub.slcLabel || sub.label || "").toUpperCase();

    subjectRows += `
      <tr>
        <td class="l">${subName} (TH)</td>
        <td class="c">${thGrade.grade}</td>
        <td class="c">${thGrade.gp.toFixed(1)}</td>
        <td class="c" rowspan="2" style="vertical-align: middle; font-weight: bold; font-size:11px;">${finalGradeObj.grade}</td>
      </tr>
      <tr>
        <td class="l">${subName} (IN)</td>
        <td class="c">${prGrade.grade}</td>
        <td class="c">${prGrade.gp.toFixed(1)}</td>
      </tr>`;
  });

  const overallGPA = subjectCount > 0 ? (totalGP / subjectCount).toFixed(2) : "0.00";

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=${PAGE_WIDTH}, initial-scale=1.0, maximum-scale=1.0"/>
<style>
@page { margin: 0; size: ${PAGE_WIDTH}px ${PAGE_HEIGHT}px; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html, body {
  width: ${PAGE_WIDTH}px;
  height: ${PAGE_HEIGHT}px;
  max-width: ${PAGE_WIDTH}px;
  max-height: ${PAGE_HEIGHT}px;
  overflow: hidden;
  background: #fff;
  font-family: Arial, sans-serif;
  color: #111;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.page {
  width: ${PAGE_WIDTH}px;
  height: ${PAGE_HEIGHT}px;
  padding: 12px;
  position: relative;
  overflow: hidden;
}
.frame {
  position: relative;
  z-index: 1;
  border: 2px solid #000;
  padding: 10px 12px;
  height: ${PAGE_HEIGHT - 24}px;
  background: #fff;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
.header-table { width: 100%; border-collapse: collapse; margin-bottom: 6px; }
.header-table td { vertical-align: middle; }
.school-name { font-size: 14px; font-weight: bold; text-align: center; text-transform: uppercase; line-height: 1.25; }
.school-address { font-size: 9.5px; text-align: center; font-weight: bold; margin-top: 2px; }
.grade-title { font-size: 10.5px; text-align: center; font-weight: bold; margin-top: 2px; }
.sheet-title { font-size: 12px; text-align: center; font-weight: bold; margin-top: 4px; letter-spacing: 1px; }
.logo-img { width: 55px; height: 55px; object-fit: contain; }

.info { font-size: 9.5px; line-height: 1.7; margin-bottom: 6px; font-weight: bold; }
.info u { font-weight: bold; margin: 0 2px; }

.marks { width: 100%; border-collapse: collapse; font-size: 9.5px; margin-bottom: 6px; }
.marks th, .marks td { border: 1px solid #000; padding: 3px 5px; }
.marks th { background: #f2f2f2; font-weight: bold; text-align: center; }
.l { text-align: left; }
.c { text-align: center; }

.gpa-row { font-weight: bold; font-size: 10.5px; background: #fafafa; }

.legend { width: 100%; border-collapse: collapse; font-size: 7.5px; margin-top: 4px; }
.legend th, .legend td { border: 1px solid #000; padding: 2px 4px; text-align: left; }
.legend th { background: #f2f2f2; text-align: center; }

.footer { width: 100%; font-size: 9px; font-weight: bold; margin-top: 10px; }
.sig { text-align: center; border-top: 1px solid #000; padding-top: 2px; width: 110px; }
</style>
</head>
<body>
<div class="page">
  <div class="frame">
    <div>
      <table class="header-table">
        <tr>
          <td width="60" align="left">
            <img src="${NEPAL_EMBLEM_URL}" class="logo-img" alt="Nepal Emblem"/>
          </td>
          <td align="center">
            <div class="school-name">${school}</div>
            <div class="school-address">KATHMANDU METROPOLITAN CITY-12, KATHMANDU</div>
            <div class="grade-title">GRADE ${classLevel}</div>
            <div class="sheet-title">GRADE SHEET</div>
          </td>
          <td width="60" align="right">
            <img src="${SCHOOL_LOGO_URL}" class="logo-img" alt="School Logo"/>
          </td>
        </tr>
      </table>

      <div class="info">
        THE GRADE(S) SECURED BY <u>${name}</u><br/>
        DATE OF BIRTH <u>${dob}</u>&nbsp;&nbsp;&nbsp;ROLL NO. <u>${rollNo}</u>&nbsp;&nbsp;&nbsp;SYMBOL NO. <u>${symbolNo}</u><br/>
        OF <u>${school}</u><br/>
        IN THE ANNUAL EXAMINATION OF YEAR <u>${examYear}</u> ARE GIVEN BELOW:
      </div>

      <table class="marks">
        <thead>
          <tr>
            <th>SUBJECTS</th>
            <th>GRADE</th>
            <th>GRADE POINT (GP)</th>
            <th>FINAL GRADE</th>
          </tr>
        </thead>
        <tbody>
          ${subjectRows}
          <tr class="gpa-row">
            <td colspan="3" class="l">GRADE POINT AVERAGE (GPA)</td>
            <td class="c">${overallGPA}</td>
          </tr>
        </tbody>
      </table>

      <div style="font-size: 7.5px; line-height: 1.3; margin-bottom: 4px;">
        1. TH: THEORY (FINAL/EXTERNAL) &nbsp;&nbsp; 2. IN: INTERNAL / PRACTICAL
      </div>

      <div style="font-weight: bold; font-size: 8.5px; margin-top: 4px; margin-bottom: 2px;">DETAILS OF GRADE SHEET</div>
      <table class="legend">
        <thead>
          <tr>
            <th>S.N.</th>
            <th>ACHIEVEMENT IN PERCENT</th>
            <th>GRADE</th>
            <th>DESCRIPTION</th>
            <th>GRADE POINT</th>
          </tr>
        </thead>
        <tbody>
          <tr><td class="c">1</td><td>90 TO 100</td><td class="c">A+</td><td>OUTSTANDING</td><td class="c">4.0</td></tr>
          <tr><td class="c">2</td><td>80 TO BELOW 90</td><td class="c">A</td><td>EXCELLENT</td><td class="c">3.6</td></tr>
          <tr><td class="c">3</td><td>70 TO BELOW 80</td><td class="c">B+</td><td>VERY GOOD</td><td class="c">3.2</td></tr>
          <tr><td class="c">4</td><td>60 TO BELOW 70</td><td class="c">B</td><td>GOOD</td><td class="c">2.8</td></tr>
          <tr><td class="c">5</td><td>50 TO BELOW 60</td><td class="c">C+</td><td>SATISFACTORY</td><td class="c">2.4</td></tr>
          <tr><td class="c">6</td><td>40 TO BELOW 50</td><td class="c">C</td><td>ACCEPTABLE</td><td class="c">2.0</td></tr>
          <tr><td class="c">7</td><td>35 TO BELOW 40</td><td class="c">D</td><td>BASIC</td><td class="c">1.6</td></tr>
          <tr><td class="c">8</td><td>0 TO BELOW 35</td><td class="c">NG</td><td>NOT GRADED</td><td class="c">0.0</td></tr>
        </tbody>
      </table>
    </div>

    <table class="footer" width="100%">
      <tr>
        <td valign="bottom" align="left">
          DATE OF ISSUE: ${issueDate}
        </td>
        <td valign="bottom" align="center" width="120">
          <div class="sig">CLASS TEACHER</div>
        </td>
        <td valign="bottom" align="right" width="120">
          <div class="sig">HEAD TEACHER</div>
        </td>
      </tr>
    </table>
  </div>
</div>
</body>
</html>`;
}

function printHtmlOnWeb(html) {
  return new Promise((resolve, reject) => {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.left = "-10000px";
    iframe.style.top = "0";
    iframe.style.width = `${PAGE_WIDTH}px`;
    iframe.style.height = `${PAGE_HEIGHT}px`;
    iframe.style.border = "none";
    document.body.appendChild(iframe);

    const frameWindow = iframe.contentWindow;
    if (!frameWindow) {
      document.body.removeChild(iframe);
      reject(new Error("Could not create print frame"));
      return;
    }

    frameWindow.document.open();
    frameWindow.document.write(html);
    frameWindow.document.close();

    setTimeout(() => {
      try {
        frameWindow.focus();
        frameWindow.print();
        resolve();
      } catch (error) {
        reject(error);
      } finally {
        setTimeout(() => {
          if (iframe.parentNode) {
            document.body.removeChild(iframe);
          }
        }, 1000);
      }
    }, 400);
  });
}

async function sharePdf(html, dialogTitle) {
  if (Platform.OS === "web") {
    await printHtmlOnWeb(html);
    return;
  }

  const { uri } = await Print.printToFileAsync({
    html,
    width: PAGE_WIDTH,
    height: PAGE_HEIGHT,
    margins: { left: 0, top: 0, right: 0, bottom: 0 },
  });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: "application/pdf",
      dialogTitle,
      UTI: "com.adobe.pdf",
    });
  } else {
    throw new Error(`PDF saved at: ${uri}`);
  }
}

export async function generateAndShareStudentPdf(student, roll) {
  const html = buildMarksheetHtml(student, roll);
  const safeName = (student.name || "Student").replace(/[^\w\s-]/g, "").trim() || "Student";
  await sharePdf(html, `${safeName} — Grade Sheet`);
}

export function isWebPdfPrint() {
  return Platform.OS === "web";
}