// Position inside a billing cycle (10th to 9th), pace and forecast.
import { num } from "./finance";

const utcDay = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
const start = (ym) => { const [y, m] = ym.split("-").map(Number); return Date.UTC(y, m - 1, 10) / 86400000; };

export function cycleLength(ym) {
  const [y, m] = ym.split("-").map(Number);
  return Date.UTC(y, m, 10) / 86400000 - start(ym);
}

// 1 on the 10th. Dates outside the cycle count as its first or last day, because an
// expense belongs to the month it was recorded in, whatever its date.
export function dayInCycle(date, ym) {
  const d = new Date(date);
  if (!date || Number.isNaN(d.getTime())) return 1;
  return Math.min(cycleLength(ym), Math.max(1, utcDay(d) - start(ym) + 1));
}

export const MIN_DAYS = 5; // too early to say anything about the pace before this

// How far the month is: { day, days, current }. A past month is complete.
export function progress(ym, currentMonth, now = new Date()) {
  const days = cycleLength(ym);
  return ym === currentMonth ? { day: dayInCycle(now, ym), days, current: true } : { day: ym < currentMonth ? days : 0, days, current: false };
}

const variableTotal = (month) => (month?.variableExpenses || []).reduce((s, e) => s + num(e.actual), 0);

// Expected closing balance if variable spending goes on at the same daily pace, or null.
export function forecastBalance({ income, fixed, variable }, { day, days, current }) {
  if (!current || day <= MIN_DAYS || income <= 0) return null;
  return income - fixed - (variable / day) * days;
}

// The balance at the end of each day, starting with income minus fixed expenses.
export function dailyBalance(month, ym, { income, fixed }, lastDay) {
  const spent = new Array(lastDay + 1).fill(0);
  (month.variableExpenses || []).forEach((e) => { spent[Math.min(lastDay, dayInCycle(e.date, ym))] += num(e.actual); });
  let balance = income - fixed;
  return spent.map((v) => (balance -= v));
}

// Variable spending up to the same day, averaged over the last three months that had any.
export function usualByDay(months, ym, day) {
  const past = Object.keys(months).filter((k) => k < ym && variableTotal(months[k]) > 0).sort().reverse().slice(0, 3);
  if (past.length === 0) return null;
  const whole = day >= cycleLength(ym);
  const sums = past.map((k) => (months[k].variableExpenses || []).filter((e) => whole || dayInCycle(e.date, k) <= day).reduce((s, e) => s + num(e.actual), 0));
  return sums.reduce((s, v) => s + v, 0) / past.length;
}
