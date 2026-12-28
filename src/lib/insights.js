import { categoryTotals } from "./budget";
import { MIN_DAYS } from "./cycle";
import { money } from "./finance";

// Short observations, the most important first. Everything here is stated from recorded
// expenses; the forecast itself is shown on its own.
export function generateInsights({ income, balance, goal, variable, expenses, limits, usual, progress }) {
  const list = [];
  const { day, days, current } = progress;
  const add = (id, tone, text) => list.push({ id, tone, text });

  if (income > 0 && balance < 0) add("over", "bad", `ההוצאות עברו את המשכורת ב-${money(-balance)}.`);

  if (current && day > MIN_DAYS) {
    limits.filter((l) => !l.manual && l.budget > 0 && l.used > 0 && l.used <= l.budget && (l.used / day) * days > l.budget)
      .forEach((l) => add(`pace-${l.id}`, "warn", `${l.name}: בקצב הזה תעבור את התקרה של ${money(l.budget)}. נשארו ${money(l.left)}.`));
  }

  if (usual > 0 && variable > 0 && (!current || day > MIN_DAYS)) {
    const pct = Math.round(((variable - usual) / usual) * 100);
    const base = current ? `${money(Math.round(usual))} בממוצע עד אותו יום בחודשים הקודמים` : `${money(Math.round(usual))} בממוצע בחודשים שלפניו`;
    if (pct > 10) add("more", "warn", `הוצאת ${pct}% יותר מהרגיל, לעומת ${base}.`);
    if (pct < -10) add("less", "good", `הוצאת ${-pct}% פחות מהרגיל, לעומת ${base}.`);
  }

  const top = categoryTotals(expenses)[0];
  if (top && top.total > 0 && variable > 0) {
    const tenth = Math.round(top.total * 0.1);
    const share = Math.min(100, Math.round((top.total / variable) * 100));
    add("top", "info", `${top.name} היא הקטגוריה הגדולה: ${share}% מההוצאות המשתנות.${tenth > 0 ? ` צמצום של 10% בה חוסך ${money(tenth)}.` : ""}`);
  }

  if (goal === 0 && balance > 500) add("save", "good", `יש יתרה של ${money(balance)} ולא הוגדר יעד חיסכון לחודש הזה.`);
  return list.slice(0, 4);
}
