// Pure date, category and estimate helpers. No React and no storage here.

export const SYSTEM_CATEGORIES = ["מזון", "דלק", "בילויים", "קניות", "בריאות", "תחבורה", "אחר"];

// ─── date helpers ─────────────────────────────────────────────────────────────

export function currentBillingMonth(d = new Date()) {
  if (d.getDate() >= 10) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }
  const prev = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`;
}

export function formatMonthLabel(ym) {
  const [y, m] = ym.split("-");
  const names = ["ינואר","פברואר","מרץ","אפריל","מאי","יוני","יולי","אוגוסט","ספטמבר","אוקטובר","נובמבר","דצמבר"];
  return `${names[parseInt(m, 10) - 1]} ${y}`;
}

export function num(v) {
  const n = parseFloat(v);
  return isNaN(n) ? 0 : n;
}

// ─── category helpers ─────────────────────────────────────────────────────────

export function resolveSystemCategory(name) {
  if (!name) return "אחר";
  const lower = name.trim().toLowerCase();
  const match = SYSTEM_CATEGORIES.find((sc) => lower.includes(sc.toLowerCase()));
  return match || "אחר";
}

export function calcAutoEstimate(item, months, beforeMonth) {
  if (item.estimatedManual) return num(item.estimated);
  const sysCategory = resolveSystemCategory(item.category);
  const sorted = Object.keys(months).filter((ym) => ym < beforeMonth).sort().reverse().slice(0, 3);
  const actuals = sorted
    .flatMap((ym) => (months[ym].variableExpenses || []).filter((e) => resolveSystemCategory(e.category) === sysCategory).map((e) => num(e.actual)))
    .filter((v) => v > 0);
  if (actuals.length === 0) return 0;
  return Math.round(actuals.reduce((s, v) => s + v, 0) / actuals.length);
}
