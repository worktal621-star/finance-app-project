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
  // One total per month, so the result is a monthly average and not an average purchase.
  const totals = sorted
    .map((ym) => (months[ym].variableExpenses || []).filter((e) => resolveSystemCategory(e.category) === sysCategory).reduce((s, e) => s + num(e.actual), 0))
    .filter((v) => v > 0);
  if (totals.length === 0) return 0;
  return Math.round(totals.reduce((s, v) => s + v, 0) / totals.length);
}

// "-₪1,234.50", or "₪1,234" for whole shekels. Show it inside <Money> so the sign stays on the correct side in Hebrew.
export function money(v) {
  const abs = Math.round(Math.abs(v) * 100) / 100;
  const digits = Number.isInteger(abs) ? 0 : 2;
  return `${v < 0 && abs > 0 ? "-" : ""}₪${abs.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: 2 })}`;
}

// "10.12 עד 9.1"
export function cycleRange(ym) {
  const month = parseInt(ym.split("-")[1], 10);
  return `10.${month} עד 9.${(month % 12) + 1}`;
}

// Category names by how often they were used, then the built-in ones.
export function suggestedCategories(months, limit = 10) {
  const counts = {};
  Object.values(months).forEach((m) => (m.variableExpenses || []).forEach((e) => {
    if (e.category) counts[e.category] = (counts[e.category] || 0) + 1;
  }));
  // A category with a spending limit is offered even before its first expense.
  const limited = Object.values(months).flatMap((m) => (m.categories || []).map((c) => c.name)).filter((name) => name && !counts[name]);
  const used = Object.keys(counts).sort((a, b) => counts[b] - counts[a]);
  const names = [...new Set([...used, ...SYSTEM_CATEGORIES])].slice(0, Math.max(limit, SYSTEM_CATEGORIES.length));
  return [...new Set([...names, ...limited])];
}

// Newest first. Items without a date go last, and ties keep the later-entered one first.
export const newestFirst = (items) =>
  items.map((item, i) => ({ item, i, t: Date.parse(item.date) || 0 })).sort((a, b) => b.t - a.t || b.i - a.i).map((x) => x.item);

// How the income is divided, as shares of the bar. Over-spending fills the bar completely.
export function incomeShares({ income, fixed, variable, goal }) {
  const parts = { fixed: Math.max(0, fixed), variable: Math.max(0, variable), goal: Math.max(0, goal) };
  const spent = parts.fixed + parts.variable + parts.goal;
  const total = Math.max(income, spent);
  if (total <= 0) return { fixed: 0, variable: 0, goal: 0, free: 0 };
  const share = (v) => (v / total) * 100;
  return { fixed: share(parts.fixed), variable: share(parts.variable), goal: share(parts.goal), free: share(Math.max(0, total - spent)) };
}
