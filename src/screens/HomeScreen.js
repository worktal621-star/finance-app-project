import React from "react";
import { AlertTriangle, Pencil } from "lucide-react";
import { incomeShares, money, newestFirst, num } from "../lib/finance";
import { ExpenseRow } from "../components/ExpenseRow";
import { Card, LinkButton, Money } from "../components/ui";

const PARTS = {
  fixed: { label: "קבועות", color: "bg-indigo-300" },
  variable: { label: "משתנות", color: "bg-amber-300" },
  goal: { label: "לחיסכון", color: "bg-emerald-400" },
  free: { label: "פנוי", color: "bg-white" },
};

// The month as one bar: how the income is divided, and what is left of it.
const Hero = ({ income, fixed, variable, goal, balance, available, usedPct, onSalary, onGoal, setActiveTab }) => {
  const shares = incomeShares({ income, fixed, variable, goal });
  const text = money(available);
  const size = text.length > 10 ? "text-4xl" : text.length > 7 ? "text-5xl" : "text-6xl";
  const legend = [
    { key: "fixed", value: fixed, onClick: () => setActiveTab("budget") },
    { key: "variable", value: variable, onClick: () => setActiveTab("expenses") },
    { key: "goal", value: goal, onClick: onGoal },
  ];
  return (
    <div className="on-brand bg-indigo-700 text-white rounded-b-3xl">
      <div className="max-w-lg mx-auto px-5 pt-4 pb-3">
        {income === 0 && fixed + variable + goal === 0 ? (
          <div className="py-4">
            <h1 className="text-2xl font-bold">כמה נכנס לך בחודש?</h1>
            <p className="text-indigo-100 mt-1 mb-4">אחרי שתגדיר משכורת יופיע כאן כמה פנוי להוצאה.</p>
            <button onClick={onSalary} className="min-h-[48px] px-6 rounded-xl bg-white text-indigo-700 font-bold">הגדרת משכורת</button>
          </div>
        ) : (
          <>
            <h1 className="text-indigo-100">פנוי להוצאה</h1>
            <p className={`${size} font-bold leading-tight ${available < 0 ? "text-rose-200" : ""}`} data-testid="available"><Money value={available} /></p>
            <p className="text-indigo-100 text-sm mt-1">
              {goal > 0 ? <>יתרה בפועל <Money value={balance} className="font-bold text-white" />, לפני יעד החיסכון</> : "זו גם היתרה בפועל, כי לא הוגדר יעד חיסכון"}
            </p>

            <div aria-hidden="true" className="flex gap-0.5 h-3 mt-5 rounded-full overflow-hidden bg-indigo-900/40">
              {Object.keys(PARTS).map((k) => shares[k] > 0 && <div key={k} className={`${PARTS[k].color} motion-safe:transition-[width] duration-300`} style={{ width: `${shares[k]}%` }} />)}
            </div>
            <div className="flex items-center justify-between text-sm text-indigo-100">
              <button onClick={onSalary} className="min-h-[44px] flex items-center gap-1.5">
                {income > 0 ? <>משכורת <Money value={income} className="font-bold text-white" /></> : "הגדרת משכורת"}<Pencil aria-label="עריכה" className="w-3.5 h-3.5" />
              </button>
              {income > 0 && <span>נוצלו {usedPct.toFixed(0)}%</span>}
            </div>

            <div className="grid grid-cols-3 border-t border-white/15">
              {legend.map(({ key, value, onClick }) => (
                <button key={key} onClick={onClick} className="min-h-[60px] py-2 text-right">
                  <span className="flex items-center gap-1.5 text-sm text-indigo-100"><span className={`w-2.5 h-2.5 rounded-full ${PARTS[key].color}`} />{PARTS[key].label}</span>
                  {key === "goal" && value === 0 ? <span className="font-bold">הגדרה</span> : <Money value={value} className="font-bold" />}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

const Bar = ({ pct, color }) => (
  <div aria-hidden="true" className="h-2 bg-slate-100 rounded-full overflow-hidden"><div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /></div>
);

export const HomeScreen = ({ salaryNum, totalFixed, actualTotal, remainingActual, actualPct, remainingAfterExpenses, remainingAfterGoal, savingGoal, savingGoalPct, savingsPct, categories, variableExpenses, onSalary, onGoal, onOpenExpense, onAdd, setActiveTab }) => {
  const goal = num(savingGoal);
  const over = categories.filter((c) => num(c.spent) > num(c.budget));
  const usage = (c) => (num(c.budget) > 0 ? (num(c.spent) / num(c.budget)) * 100 : num(c.spent) > 0 ? Infinity : 0);
  const closest = [...categories].sort((a, b) => usage(b) - usage(a)).slice(0, 3);
  const latest = newestFirst(variableExpenses).slice(0, 4);
  const alerts = [
    over.length > 0 && (over.length === 1 ? `${over[0].name}: חריגה מהתקציב` : `${over.length} קטגוריות חרגו מהתקציב`),
    goal > 0 && goal > remainingAfterExpenses && "יעד החיסכון גבוה מהיתרה הפנויה",
  ].filter(Boolean);

  return (
    <>
      <Hero income={salaryNum} fixed={totalFixed} variable={actualTotal} goal={goal} balance={remainingActual} available={remainingAfterGoal}
        usedPct={actualPct} onSalary={onSalary} onGoal={onGoal} setActiveTab={setActiveTab} />
      <div className="max-w-lg mx-auto px-4 pt-4 space-y-4">
        {alerts.length > 0 && (
          <ul aria-label="התראות" className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 space-y-1.5 text-sm text-amber-900">
            {alerts.map((a) => <li key={a} className="flex items-center gap-2"><AlertTriangle aria-hidden="true" className="w-4 h-4 flex-shrink-0" />{a}</li>)}
          </ul>
        )}

        <Card title="תנועות אחרונות" action={variableExpenses.length > 0 && <LinkButton onClick={() => setActiveTab("expenses")}>לכל התנועות ({variableExpenses.length})</LinkButton>}>
          {latest.length > 0
            ? <ul className="pb-2">{latest.map((item) => <ExpenseRow key={item.id} item={item} onOpen={onOpenExpense} />)}</ul>
            : <div className="px-4 pb-3"><p className="text-sm text-slate-600">עוד לא נרשמו הוצאות החודש.</p><LinkButton onClick={onAdd}>הוספת הוצאה ראשונה</LinkButton></div>}
        </Card>

        {closest.length > 0 && (
          <Card title="קרובות לתקרה" action={<LinkButton onClick={() => setActiveTab("budget")}>לתקציב ({categories.length})</LinkButton>}>
            <ul className="px-4 pb-4 space-y-3">
              {closest.map((c) => (
                <li key={c.id}>
                  <div className="flex justify-between gap-3 text-sm mb-1.5"><span className="font-medium text-slate-900 truncate">{c.name}</span><span className="text-slate-600 whitespace-nowrap"><Money value={num(c.spent)} /> מתוך <Money value={num(c.budget)} /></span></div>
                  <Bar pct={usage(c)} color={usage(c) > 100 ? "bg-red-500" : usage(c) > 80 ? "bg-amber-400" : "bg-indigo-500"} />
                </li>
              ))}
            </ul>
          </Card>
        )}

        {goal > 0 && (
          <Card title="יעד חיסכון" action={<LinkButton onClick={onGoal}>שינוי</LinkButton>}>
            <div className="px-4 pb-4">
              <div className="flex justify-between text-sm mb-1.5"><span className="font-medium text-slate-900"><Money value={goal} />{salaryNum > 0 && <span className="text-slate-600 font-normal">, {savingsPct}% מההכנסה</span>}</span><span className="text-slate-600">{savingGoalPct.toFixed(0)}%</span></div>
              <Bar pct={savingGoalPct} color="bg-emerald-500" />
            </div>
          </Card>
        )}
      </div>
    </>
  );
};
