// Shape, validation, v2 -> v3 migration and month rules. Pure functions only.
//
// v3 adds to v2 without changing or removing anything that was there:
//   schemaVersion, and a salary + fixedExpenses snapshot inside every month.
// The top-level salary and fixedExpenses stay as the defaults for new months.
import { currentBillingMonth, num } from "./finance";

export const SCHEMA_VERSION = 3;

export class DataError extends Error {
  constructor(code, detail = "") {
    super(`${code} ${detail}`.trim());
    this.code = code;
  }
}

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const clone = (v) => JSON.parse(JSON.stringify(v));

export const isMonthKey = (ym) => /^\d{4}-(0[1-9]|1[0-2])$/.test(ym);

// Throws rather than guessing: data that is not understood must never be overwritten.
export function assertStoreShape(data) {
  const fail = (where) => { throw new DataError("invalid", where); };
  const list = (v, where) => {
    if (v === undefined) return;
    if (!Array.isArray(v) || !v.every(isObject)) fail(where);
  };
  if (!isObject(data)) fail("root");
  if (data.schemaVersion !== undefined && !Number.isInteger(data.schemaVersion)) fail("schemaVersion");
  if (data.schemaVersion > SCHEMA_VERSION) throw new DataError("newer", String(data.schemaVersion));
  if (!isObject(data.months)) fail("months");
  list(data.fixedExpenses, "fixedExpenses");
  Object.entries(data.months).forEach(([ym, month]) => {
    if (!isObject(month)) fail(ym);
    list(month.variableExpenses, `${ym}.variableExpenses`);
    list(month.categories, `${ym}.categories`);
    list(month.fixedExpenses, `${ym}.fixedExpenses`);
  });
}

export function emptyStore() {
  return { schemaVersion: SCHEMA_VERSION, salary: "", fixedExpenses: [], months: {} };
}

// Spending limits carry over from the month before it. The saving goal does not.
export function newMonth(store, ym) {
  const previous = Object.keys(store.months).filter((key) => key < ym).sort().pop();
  const limits = store.months[previous]?.categories || [];
  return {
    variableExpenses: [], savingGoal: "", categories: limits.map((c) => ({ ...c, spent: 0 })),
    salary: store.salary ?? "", fixedExpenses: clone(store.fixedExpenses || []),
    opened: false, // see opening.js
  };
}

// Fills in only what is missing. A missing date stays missing: inventing one would be wrong.
function completeExpense(item) {
  const legacy = item.estimated === undefined;
  return {
    ...item,
    estimated: legacy ? num(item.amount) : item.estimated,
    actual: item.actual ?? 0,
    estimatedManual: item.estimatedManual ?? false,
    description: item.description ?? "",
  };
}

export function toV3(source) {
  assertStoreShape(source);
  const store = clone(source);
  store.schemaVersion = SCHEMA_VERSION;
  store.salary = store.salary ?? "";
  store.fixedExpenses = store.fixedExpenses || [];
  Object.values(store.months).forEach((month) => {
    month.variableExpenses = (month.variableExpenses || []).map(completeExpense);
    month.categories = month.categories || [];
    month.savingGoal = month.savingGoal ?? "";
    // Freeze what this month shows today, so later edits cannot rewrite the past.
    if (month.salary === undefined) month.salary = store.salary;
    if (month.fixedExpenses === undefined) month.fixedExpenses = clone(store.fixedExpenses);
  });
  return store;
}

export const monthTotals = (month) => {
  const income = num(month.salary);
  const fixed = (month.fixedExpenses || []).reduce((s, i) => s + num(i.amount), 0);
  const variable = (month.variableExpenses || []).reduce((s, i) => s + num(i.actual), 0);
  return { income, fixed, variable, balance: income - (fixed + variable) };
};

// Paths in `before` whose value is missing or different in `after`.
function changedPaths(before, after, path = "") {
  if (Array.isArray(before)) {
    if (!Array.isArray(after) || after.length !== before.length) return [path];
    return before.flatMap((v, i) => changedPaths(v, after[i], `${path}[${i}]`));
  }
  if (isObject(before)) {
    if (!isObject(after)) return [path];
    return Object.keys(before).flatMap((k) => changedPaths(before[k], after[k], path ? `${path}.${k}` : k));
  }
  return Object.is(before, after) ? [] : [path];
}

// Compares the original v2 data with the migrated copy, using the v2 balance formula
// (one salary and one fixed list for every month) on the original side.
export function compareMigration(v2, v3) {
  const { schemaVersion, ...original } = v2;
  const differences = changedPaths(original, v3);
  const extraMonths = Object.keys(v3.months).filter((ym) => !(ym in v2.months));
  differences.push(...extraMonths.map((ym) => `months.${ym}`));
  const months = Object.keys(v2.months).sort().map((ym) => {
    const before = monthTotals({ ...v2.months[ym], salary: v2.salary, fixedExpenses: v2.fixedExpenses });
    const after = monthTotals(v3.months[ym] || {});
    if (before.balance !== after.balance || before.variable !== after.variable) differences.push(`balance ${ym}`);
    return {
      month: ym,
      expenses: (v2.months[ym].variableExpenses || []).length,
      variable: after.variable, balanceBefore: before.balance, balanceAfter: after.balance,
    };
  });
  return { months, differences };
}

// ─── edits ───────────────────────────────────────────────────────────────────

export function ensureMonth(store, ym) {
  return store.months[ym] ? store : { ...store, months: { ...store.months, [ym]: newMonth(store, ym) } };
}

export function updateMonth(store, ym, change) {
  const month = store.months[ym] || newMonth(store, ym);
  return { ...store, months: { ...store.months, [ym]: { ...month, ...change(month) } } };
}

// Salary and fixed expenses: a past month changes alone. The current month (or a later
// one) also changes the months after it and the default for new months.
export function updateRecurring(store, ym, change, current = currentBillingMonth()) {
  const forward = ym >= current;
  const months = { ...store.months };
  Object.keys(months).forEach((key) => {
    if (key === ym || (forward && key > ym)) months[key] = { ...months[key], ...change(months[key]) };
  });
  return { ...store, ...(forward ? change(store) : {}), months };
}

export const withoutItem = (list, id) => list.filter((i) => i.id !== id);
export const withItem = (list, item) => list.map((i) => (i.id === item.id ? { ...i, ...item } : i));
export function restoreItem(list, item, index) {
  if (list.some((i) => i.id === item.id)) return list;
  return [...list.slice(0, index), item, ...list.slice(index)];
}

// Returns a change that puts back what a delete removed, wherever it was removed from.
// Months edited since keep their edits, and an item that is already back is not doubled.
export function undoRemoval(before, after, field, id) {
  const removed = (a, b) => {
    const index = (a?.[field] || []).findIndex((i) => i.id === id);
    return index >= 0 && b && !(b[field] || []).some((i) => i.id === id) ? { item: a[field][index], index } : null;
  };
  const back = (target, r) => ({ ...target, [field]: restoreItem(target[field] || [], r.item, r.index) });
  return (store) => {
    let next = { ...store, months: { ...store.months } };
    const top = removed(before, after);
    if (top) next = back(next, top);
    Object.keys(before.months).forEach((ym) => {
      const r = removed(before.months[ym], after.months[ym]);
      if (r && next.months[ym]) next.months[ym] = back(next.months[ym], r);
    });
    return next;
  };
}

// Saves an expense into `month`. When it was in another month before, it moves; when it
// stays, it keeps its place. `index` puts it back where it was (used by undo).
export function putExpense(store, item, month, from = month, index = Infinity) {
  let next = store;
  if (from !== month) next = updateMonth(next, from, (m) => ({ variableExpenses: withoutItem(m.variableExpenses, item.id) }));
  return updateMonth(next, month, (m) => ({
    variableExpenses: m.variableExpenses.some((i) => i.id === item.id)
      ? withItem(m.variableExpenses, item)
      : restoreItem(m.variableExpenses, item, Math.min(index, m.variableExpenses.length)),
  }));
}
