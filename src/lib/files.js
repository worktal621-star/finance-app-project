import { limitStatus } from "./budget";
import { formatMonthLabel, num, resolveSystemCategory } from "./finance";

export function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export const downloadJSON = (name, text) => download(name, text, "application/json");

// Local date and time, e.g. 2026-12-28-1405, for file names.
export function fileStamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

// Quotes are doubled, and text that a spreadsheet would run as a formula is neutralised.
const cell = (v) => {
  const text = typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v ?? "");
  return `"${text.replace(/"/g, '""')}"`;
};

export function buildCSV(months) {
  const rows = [["חודש", "קטגוריה", "קטגוריית מערכת", "בפועל", "סוג"]];
  Object.keys(months).sort().forEach((ym) => {
    const label = formatMonthLabel(ym);
    const month = months[ym];
    (month.fixedExpenses || []).forEach((e) => rows.push([label, e.category, "", num(e.amount), "קבוע"]));
    (month.variableExpenses || []).forEach((e) => rows.push([label, e.category, resolveSystemCategory(e.category), num(e.actual), "משתנה"]));
    limitStatus(month).forEach((l) => rows.push([label, l.name, "", l.used, "תקציב (מעקב בלבד)"]));
  });
  return "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\n");
}
