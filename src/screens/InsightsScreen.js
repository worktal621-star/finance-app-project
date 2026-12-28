import React from "react";
import { AlertTriangle, Info, TrendingDown } from "lucide-react";
import { categoryTotals, monthlyAverage } from "../lib/budget";
import { MIN_DAYS, dailyBalance, usualByDay } from "../lib/cycle";
import { cycleRange, formatMonthLabel, incomeShares, num } from "../lib/finance";
import { generateInsights } from "../lib/insights";
import { monthTotals } from "../lib/store";
import { BalanceChart } from "../components/BalanceChart";
import { Band, Card, Headline, LinkButton, Money, Page, categoryColor } from "../components/ui";

const TONES = {
  bad: { icon: AlertTriangle, cls: "text-red-700" },
  warn: { icon: AlertTriangle, cls: "text-amber-700" },
  good: { icon: TrendingDown, cls: "text-emerald-700" },
  info: { icon: Info, cls: "text-indigo-700" },
};

const Forecast = ({ month, activeMonth, totals, goal, progress, forecast }) => {
  const early = progress.current && progress.day <= MIN_DAYS;
  const title = forecast !== null ? "בקצב הזה תסיים את החודש עם" : progress.current ? "היתרה עכשיו" : "היתרה בסוף החודש";
  return (
    <Band>
      <h1 className="text-indigo-100">{title}</h1>
      <Headline value={forecast !== null ? Math.round(forecast) : totals.balance} data-testid="forecast" />
      {forecast !== null && <p className="text-sm text-indigo-100 mt-1">הערכה לפי {progress.day} הימים שעברו. היתרה עכשיו <Money value={totals.balance} className="font-bold text-white" /></p>}
      {early && <p className="text-sm text-indigo-100 mt-1">תחזית תופיע אחרי {MIN_DAYS} ימים, כשיהיה לפי מה לחשב.</p>}
      {progress.day > 0 && (
        <BalanceChart points={dailyBalance(month, activeMonth, totals, progress.day)} days={progress.days} forecast={forecast} goal={goal} labels={cycleRange(activeMonth).split(" עד ")} />
      )}
    </Band>
  );
};

// Each category next to its usual month, on one shared scale.
const Categories = ({ store, activeMonth, expenses, onShowExpenses }) => {
  const rows = categoryTotals(expenses).map((c) => ({ ...c, usual: monthlyAverage(store.months, c.name, activeMonth) }));
  if (rows.length === 0) return null;
  const max = Math.max(...rows.map((r) => Math.max(r.total, r.usual)), 1);
  const sum = rows.reduce((s, r) => s + Math.max(0, r.total), 0);
  return (
    <Card title="לאן הלך הכסף">
      <ul>
        {rows.map((r) => (
          <li key={r.name}>
            <button onClick={() => onShowExpenses(r.name)} className="w-full px-4 py-2.5 text-right active:bg-slate-50">
              <span className="flex justify-between gap-3">
                <span className="truncate"><span className="font-medium text-slate-900">{r.name}</span>{r.total > 0 && <span className="text-sm text-slate-600"> {Math.round((r.total / sum) * 100)}%</span>}</span>
                <Money value={r.total} className="font-bold text-slate-900" />
              </span>
              <span aria-hidden="true" className="relative block h-3 mt-1.5">
                <span className="absolute inset-y-0 right-0 rounded-full" style={{ width: `${Math.max(0, (r.total / max) * 100)}%`, backgroundColor: categoryColor(r.name) }} />
                {r.usual > 0 && <span className="absolute -inset-y-0.5 w-0.5 rounded bg-slate-900" style={{ right: `calc(${(r.usual / max) * 100}% - 2px)` }} />}
              </span>
              {r.usual > 0 && <span className="sr-only">ממוצע חודשי {r.usual} שקלים</span>}
            </button>
          </li>
        ))}
      </ul>
      {rows.some((r) => r.usual > 0) && <p className="flex items-center gap-2 px-4 py-3 mt-1 border-t border-slate-100 text-xs text-slate-600"><span aria-hidden="true" className="w-0.5 h-4 rounded bg-slate-900" />הקו מסמן חודש שלם ממוצע שלך</p>}
    </Card>
  );
};

const MonthBar = ({ income, fixed, variable }) => {
  const s = incomeShares({ income, fixed, variable, goal: 0 });
  return (
    <span aria-hidden="true" className="flex gap-0.5 h-2 mt-2 rounded-full overflow-hidden bg-slate-100">
      <span className="bg-indigo-400" style={{ width: `${s.fixed}%` }} /><span className="bg-amber-400" style={{ width: `${s.variable}%` }} />
    </span>
  );
};

export const InsightsScreen = ({ store, activeMonth, setActiveMonth, currentMonth, sortedMonths, onAddMonth, onShowExpenses, month, limits, progress, forecast }) => {
  const totals = monthTotals(month);
  const goal = num(month.savingGoal);
  const insights = generateInsights({
    ...totals, goal, limits, progress, expenses: month.variableExpenses,
    usual: usualByDay(store.months, activeMonth, progress.day),
  });
  return (
    <>
      <Forecast month={month} activeMonth={activeMonth} totals={totals} goal={goal} progress={progress} forecast={forecast} />
      <Page>
        {insights.length > 0 && (
          <Card title="מה כדאי לדעת">
            <ul className="px-4 pb-4 space-y-3">
              {insights.map(({ id, tone, text }) => {
                const { icon: Icon, cls } = TONES[tone];
                return <li key={id} className="flex gap-3 text-slate-800"><Icon aria-hidden="true" className={`w-5 h-5 mt-0.5 flex-shrink-0 ${cls}`} /><span>{text}</span></li>;
              })}
            </ul>
          </Card>
        )}
        <Categories store={store} activeMonth={activeMonth} expenses={month.variableExpenses} onShowExpenses={onShowExpenses} />
        <Card title="היסטוריית חודשים" action={<LinkButton onClick={onAddMonth}>הוספת חודש</LinkButton>}>
          <ul data-testid="history" className="divide-y divide-slate-100">
            {sortedMonths.map((ym) => {
              const t = monthTotals(store.months[ym]);
              const active = ym === activeMonth;
              return (
                <li key={ym}>
                  <button onClick={() => setActiveMonth(ym)} aria-current={active ? "true" : undefined} className={`w-full px-4 py-3 text-right ${active ? "bg-indigo-50" : ""}`}>
                    <span className="flex justify-between gap-3">
                      <span className={`font-medium ${active ? "text-indigo-700" : "text-slate-900"}`}>{formatMonthLabel(ym)}{ym === currentMonth && " (נוכחי)"}</span>
                      <span className={t.balance >= 0 ? "text-emerald-700" : "text-red-700"}>יתרה <Money value={t.balance} className="font-bold" /></span>
                    </span>
                    <MonthBar {...t} />
                    <span className="block text-xs text-slate-600 mt-1.5">הוצאות בפועל <Money value={t.fixed + t.variable} /></span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="flex items-center gap-4 px-4 py-3 border-t border-slate-100 text-xs text-slate-600">
            <span className="flex items-center gap-1.5"><span aria-hidden="true" className="w-2.5 h-2.5 rounded-full bg-indigo-400" />קבועות</span>
            <span className="flex items-center gap-1.5"><span aria-hidden="true" className="w-2.5 h-2.5 rounded-full bg-amber-400" />משתנות</span>
            <span>מתוך המשכורת</span>
          </p>
        </Card>
      </Page>
    </>
  );
};
