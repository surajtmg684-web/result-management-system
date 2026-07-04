import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import { getDivisionResult, getGradeFromMark, getGradeInfo } from "../constants/grading";

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function padSerial(num) {
  return String(num).padStart(2, "0");
}

function formatIssueDate(date) {
  const day = date.getDate();
  const month = date
    .toLocaleDateString("en-GB", { month: "long" })
    .toUpperCase();
  const year = date.getFullYear();
  return `${day} ${month}, ${year}`;
}

function buildWatermarkHtml() {
  const text = "OFFICE OF THE CONTROLLER OF EXAMINATIONS &nbsp;&nbsp; ";
  return Array.from({ length: 40 }, () => text).join("");
}

function getPassMark(fullMarks) {
  return Math.ceil(fullMarks * 0.32);
}

function buildMarksheetHtml(student, roll) {
  const name = escapeHtml(student.name);
  const dob = escapeHtml(student.dob || "—");
  const school = escapeHtml(student.school || "—");
  const symbolNo = escapeHtml(student.symbolNo || "—");
  const examYear = student.examYear || new Date().getFullYear();
  const issueDate = formatIssueDate(new Date());
  const srNo = String(student.id).slice(-11).padStart(11, "0");
  const rollNo = roll != null ? padSerial(roll) : "—";
  const gradeInfo = getGradeInfo(student.grade);
  const gradeText = escapeHtml(`${student.grade} (${gradeInfo.label})`);
  const resultText = escapeHtml(getDivisionResult(student.grade));

  const subjects = student.subjects || [];
  const totalFullMarks = student.totalFullMarks || subjects.reduce((s, sub) => s + sub.fullMarks, 0);

  const subjectRows = subjects.map((sub, index) => {
    const mark = student.marks[sub.key];
    const theory = mark?.theory ?? 0;
    const practical = mark?.practical ?? 0;
    const total = mark?.total ?? (theory + practical);
    const fullMarks = sub.fullMarks || 100;
    const passMark = getPassMark(fullMarks);
    const label = sub.slcLabel || sub.label.toUpperCase();
    const subjectGrade =
      student.subjectGrades?.[sub.key] ??
      getGradeFromMark((total / fullMarks) * 100);
    return `
      <tr>
        <td class="c">${padSerial(index + 1)}.</td>
        <td class="l">${label}</td>
        <td class="c">${fullMarks}</td>
        <td class="c">${passMark}</td>
        <td class="c">${sub.theoryMarks > 0 ? theory : "—"}</td>
        <td class="c">${sub.practicalMarks > 0 ? practical : "—"}</td>
        <td class="c"><b>${total}</b></td>
        <td class="c">—</td>
        <td class="c"><b>${subjectGrade}</b></td>
      </tr>`;
  }).join("");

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
  font-family: "Times New Roman", Times, serif;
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
.watermark {
  position: absolute;
  left: -30px;
  top: -30px;
  width: 700px;
  height: 900px;
  font-size: 11px;
  font-weight: bold;
  color: #999;
  opacity: 0.07;
  transform: rotate(-28deg);
  line-height: 2.2;
  overflow: hidden;
  z-index: 0;
}
.frame {
  position: relative;
  z-index: 1;
  border: 2px solid #1e4fae;
  padding: 10px 12px;
  height: ${PAGE_HEIGHT - 24}px;
  background: #fff;
}
.blue { color: #1e4fae; font-weight: bold; }
.c { text-align: center; }
.l { text-align: left; }
.title-main {
  font-size: 22px;
  color: #1e4fae;
  font-style: italic;
  text-align: center;
  margin: 6px 0 2px;
}
.title-box {
  text-align: center;
  margin-bottom: 10px;
}
.title-box span {
  display: inline-block;
  border: 2px solid #111;
  padding: 2px 16px;
  font-size: 14px;
  font-weight: bold;
  letter-spacing: 1px;
}
.info {
  font-size: 11px;
  line-height: 1.85;
  margin-bottom: 8px;
}
.info u { font-weight: bold; }
.marks {
  width: 100%;
  border-collapse: collapse;
  font-size: 9px;
  margin-bottom: 6px;
}
.marks th, .marks td {
  border: 1px solid #111;
  padding: 4px 3px;
  vertical-align: middle;
}
.marks th { background: #f5f8ff; font-weight: bold; }
.division {
  border-collapse: collapse;
  font-size: 8px;
  width: 170px;
}
.division th, .division td {
  border: 1px solid #111;
  padding: 3px 5px;
}
.division th { background: #f5f8ff; text-align: left; }
.division td { text-align: center; font-weight: bold; }
.result { font-size: 10px; vertical-align: top; padding-left: 8px; }
.result td { padding: 4px 0; }
.arrow { font-size: 18px; padding-right: 4px; }
.legend {
  font-size: 7.5px;
  line-height: 1.4;
  margin-top: 8px;
  border-top: 1px solid #ccc;
  padding-top: 5px;
}
.footer { font-size: 9px; margin-top: 12px; }
.sig {
  font-family: cursive;
  font-size: 18px;
  color: #1a1a8c;
  text-align: center;
}
.controller {
  font-weight: bold;
  border-top: 1px solid #111;
  text-align: center;
  padding-top: 2px;
  margin-top: 2px;
}
</style>
</head>
<body>
<div class="page">
  <div class="watermark">${buildWatermarkHtml()}</div>
  <div class="frame">
    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td width="60" valign="top">
          <div style="width:54px;height:54px;border:1px solid #999;border-radius:50%;text-align:center;font-size:7px;padding-top:14px;" class="blue">NEPAL<br/>EMBLEM</div>
        </td>
        <td align="center" valign="top">
          <div class="blue" style="font-size:13px;">GOVERNMENT OF NEPAL</div>
          <div class="blue" style="font-size:11px;">MINISTRY OF EDUCATION</div>
          <div class="blue" style="font-size:11px;">OFFICE OF THE CONTROLLER OF EXAMINATIONS</div>
        </td>
        <td width="100" valign="top" align="right" style="font-size:10px;font-weight:bold;">Sr No: ${srNo}</td>
      </tr>
    </table>

    <div class="title-main">School Leaving Certificate</div>
    <div class="title-box"><span>MARK-SHEET</span></div>

    <div class="info">
      THE MARKS SECURED BY <u>${name}</u><br/>
      DATE OF BIRTH <u>(${dob})</u>&nbsp;&nbsp;&nbsp;CLASS <u>${student.classLevel || "—"}</u><br/>
      ROLL <u>${rollNo}</u>&nbsp;&nbsp;&nbsp;SYMBOL NO. <u>${symbolNo}</u><br/>
      OF <u>${school}</u><br/>
      IN THE ANNUAL EXAMINATION OF <u>(${examYear} AD)</u> ARE GIVEN BELOW:
    </div>

    <table class="marks">
      <thead>
        <tr>
          <th rowspan="2">SERIAL<br/>NUMBER</th>
          <th rowspan="2">SUBJECTS</th>
          <th rowspan="2">FULL<br/>MARKS</th>
          <th rowspan="2">PASS<br/>MARKS</th>
          <th colspan="2">OBTAINED MARKS</th>
          <th rowspan="2">TOTAL</th>
          <th rowspan="2">GRACE<br/>MARK</th>
          <th rowspan="2">REMARKS</th>
        </tr>
        <tr>
          <th>TH</th>
          <th>PR</th>
        </tr>
      </thead>
      <tbody>${subjectRows}</tbody>
    </table>

    <table width="100%" cellpadding="0" cellspacing="0">
      <tr>
        <td width="175" valign="top">
          <table class="division">
            <tr><th>FULL MARKS</th><td>${totalFullMarks}</td></tr>
            <tr><th>1ST DIV WITH DISTN</th><td>${Math.round(totalFullMarks * 0.8)}</td></tr>
            <tr><th>1ST DIV</th><td>${Math.round(totalFullMarks * 0.6)}</td></tr>
            <tr><th>2ND DIV</th><td>${Math.round(totalFullMarks * 0.45)}</td></tr>
            <tr><th>3RD DIV</th><td>${Math.round(totalFullMarks * 0.32)}</td></tr>
          </table>
        </td>
        <td class="result">
          <table width="100%">
            <tr>
              <td width="24" class="arrow">➤</td>
              <td width="90"><b>GRAND TOTAL</b></td>
              <td style="border-bottom:1px solid #111;font-weight:bold;font-size:12px;">${student.total}</td>
            </tr>
            <tr>
              <td class="arrow">➤</td>
              <td><b>GRADE</b></td>
              <td style="border-bottom:1px solid #111;font-weight:bold;font-size:12px;color:${gradeInfo.color};">${gradeText}</td>
            </tr>
            <tr>
              <td class="arrow">➤</td>
              <td><b>RESULT</b></td>
              <td style="border-bottom:1px solid #111;font-weight:bold;font-size:11px;">${resultText}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <div class="legend">
      1. # Means subject(s) appeared in the supplementary examination.&nbsp;
      2. F and an asterisk(*) - Fail.&nbsp;
      3. A - Absent.&nbsp;
      4. T - Theory.&nbsp;
      5. P - Practical.&nbsp;
      6. TH - Theory.&nbsp;
      7. PR - Practical.
    </div>

    <table class="footer" width="100%">
      <tr>
        <td valign="bottom">
          CHECKED BY ___________________<br/>
          SANOTHIMI, BHAKTAPUR, NEPAL<br/>
          DATE OF ISSUE: ${issueDate} 
        </td>
        <td width="130" valign="bottom">
          <div class="sig">Gov of nepal</div>
          <div class="controller">CONTROLLER</div>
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
  const safeName = student.name.replace(/[^\w\s-]/g, "").trim() || "Student";
  await sharePdf(html, `${safeName} — SLC Marksheet`);
}

export function isWebPdfPrint() {
  return Platform.OS === "web";
}
