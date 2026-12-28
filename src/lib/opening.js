// Opening a new billing month: what the closed month ended with, and the figures the new
// one starts from. Months stand alone, so a surplus or a shortfall is shown and not carried.
import { categoryTotals, limitStatus } from "./budget";
import { num } from "./finance";
import { monthTotals, updateMonth, updateRecurring } from "./store";

export const previousMonth = (months, ym) => Object.keys(months).filter((key) => key < ym).sort().pop();

// Only months made since this exists carry `opened: false`; older ones are never announced.
export const needsOpening = (store, ym) => store.months[ym]?.opened === false && !!previousMonth(store.months, ym);

export function closedMonth(month) {
  const { balance } = monthTotals(month);
  return {
    balance, goal: num(month.savingGoal),
    top: categoryTotals(month.variableExpenses).find((c) => c.total > 0),
    over: limitStatus(month).filter((l) => l.used > l.budget),
  };
}

export const markOpened = (store, ym) => updateMonth(store, ym, () => ({ opened: true }));

// `amounts` maps the id of a fixed expense to its amount. Figures that did not change are
// left exactly as stored.
export function openMonth(store, ym, { salary, goal, amounts }, current) {
  const month = store.months[ym];
  const changed = (month.fixedExpenses || []).filter((f) => f.id in amounts && amounts[f.id] !== num(f.amount)).map((f) => f.id);
  const newSalary = salary !== num(month.salary);
  const next = newSalary || changed.length > 0
    ? updateRecurring(store, ym, (m) => ({
        ...(newSalary ? { salary } : {}),
        ...(changed.length > 0 ? { fixedExpenses: (m.fixedExpenses || []).map((f) => (changed.includes(f.id) ? { ...f, amount: amounts[f.id] } : f)) } : {}),
      }), current)
    : store;
  return updateMonth(next, ym, (m) => ({ opened: true, ...(goal !== num(m.savingGoal) ? { savingGoal: goal || "" } : {}) }));
}
