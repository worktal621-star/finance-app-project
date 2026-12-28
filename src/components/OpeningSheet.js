import React, { useId, useState } from "react";
import { cleanAmount, parseAmount } from "../lib/amount";
import { formatMonthLabel, num } from "../lib/finance";
import { closedMonth, previousMonth } from "../lib/opening";
import { Money, Sheet, inputCls, primaryCls } from "./ui";

const AmountRow = ({ label, value, onChange, strong }) => {
  const id = useId();
  return (
    <div className="flex items-center gap-3">
      <label htmlFor={id} className={`flex-1 min-w-0 truncate ${strong ? "font-bold text-slate-900" : "text-slate-800"}`}>{label}</label>
      <span aria-hidden="true" className="text-slate-500">₪</span>
      <span className="w-28 flex-shrink-0"><input id={id} dir="ltr" type="text" inputMode="decimal" placeholder="0" value={value} onChange={(e) => onChange(cleanAmount(e.target.value))} onFocus={(e) => e.target.select()} className={`${inputCls} text-right`} /></span>
    </div>
  );
};

const Closed = ({ label, balance, goal, top, over }) => (
  <section className="on-brand bg-indigo-700 text-white rounded-2xl px-4 py-4">
    <h3 className="text-indigo-100">{balance < 0 ? `${label} נסגר בחריגה של` : `ב${label} נשארו`}</h3>
    <p className={`text-4xl font-bold leading-tight ${balance < 0 ? "text-rose-200" : ""}`} data-testid="closed-balance"><Money value={Math.abs(balance)} /></p>
    <div className="text-sm text-indigo-100 mt-2 space-y-1">
      {goal > 0 && <p>{balance >= goal ? <>עמדת ביעד החיסכון של <Money value={goal} />.</> : <>ליעד החיסכון של <Money value={goal} /> היו חסרים <Money value={goal - balance} />.</>}</p>}
      {top && <p>הכי הרבה הלך על {top.name}: <Money value={top.total} />.</p>}
      {over.length > 0 && <p>מעל התקרה: {over.map((l) => l.name).join(", ")}.</p>}
    </div>
  </section>
);

const text = (v) => (num(v) === 0 ? "" : String(num(v)));
const value = (t) => (t.trim() === "" ? 0 : parseAmount(t));

// Once a month: look at the month that closed, confirm income and fixed expenses, set a goal.
export const OpeningSheet = ({ months, month, onSave, onClose }) => {
  const data = months[month];
  const fixed = data.fixedExpenses || [];
  const previous = previousMonth(months, month);
  const closed = previous && closedMonth(months[previous]);
  const [salary, setSalary] = useState(text(data.salary));
  const [goal, setGoal] = useState(text(data.savingGoal));
  const [amounts, setAmounts] = useState(() => Object.fromEntries(fixed.map((f) => [f.id, text(f.amount)])));

  const parsed = Object.fromEntries(fixed.map((f) => [f.id, value(amounts[f.id])]));
  const figures = [value(salary), value(goal), ...Object.values(parsed)];
  const invalid = figures.includes(null);
  const spent = (data.variableExpenses || []).reduce((s, e) => s + num(e.actual), 0);
  const total = Object.values(parsed).reduce((s, v) => s + v, 0);
  const free = value(salary) - total - value(goal) - spent;
  const limits = (data.categories || []).length;
  const submit = () => { if (!invalid && onSave({ salary: value(salary), goal: value(goal), amounts: parsed })) onClose(); };
  return (
    <Sheet title={`פתיחת ${formatMonthLabel(month)}`} onClose={onClose}>
      {closed && <Closed label={formatMonthLabel(previous)} {...closed} />}
      <section className="space-y-2">
        <h3 className="font-bold text-slate-900">מה נכנס ומה קבוע</h3>
        <AmountRow label="משכורת" value={salary} onChange={setSalary} strong />
        {fixed.map((f) => <AmountRow key={f.id} label={f.category} value={amounts[f.id]} onChange={(v) => setAmounts({ ...amounts, [f.id]: v })} />)}
        <p className="text-sm text-slate-600">שינוי כאן יחול מהחודש הזה והלאה. הוספה ומחיקה של קבועות נמצאות בתקציב.</p>
      </section>
      <section className="space-y-2">
        <h3 className="font-bold text-slate-900">כמה לחסוך החודש</h3>
        <AmountRow label="יעד חיסכון" value={goal} onChange={setGoal} strong />
        {closed?.goal > 0 && value(goal) !== closed.goal && (
          <button onClick={() => setGoal(text(closed.goal))} className="min-h-[44px] px-4 rounded-full border border-slate-300 text-sm font-medium text-slate-700">כמו בחודש הקודם, <Money value={closed.goal} /></button>
        )}
      </section>
      <div className="sticky bottom-0 bg-white border-t border-slate-100 -mx-5 px-5 pt-3 pb-2 -mb-2">
        <p className="flex justify-between items-baseline mb-3"><span className="text-slate-700">פנוי להוצאה{limits > 0 && <span className="text-sm text-slate-600">, עם {limits === 1 ? "תקרה אחת" : `${limits} תקרות`}</span>}</span>
          {!invalid && <Money value={free} className={`text-2xl font-bold ${free < 0 ? "text-red-700" : "text-slate-900"}`} />}</p>
        <button onClick={submit} disabled={invalid} className={`${primaryCls} w-full`}>{invalid ? "יש סכום לא תקין" : "אישור"}</button>
      </div>
    </Sheet>
  );
};
