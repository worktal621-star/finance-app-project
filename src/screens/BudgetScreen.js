import React from "react";
import { num } from "../lib/finance";
import { Band, Card, Headline, Initial, LinkButton, Money, Page, categoryColor } from "../components/ui";

// How much of the limit is used. The line marks how much of the month has passed, so a bar
// that is ahead of it is spending too fast.
const LimitBar = ({ limit, passed }) => (
  <span aria-hidden="true" className="relative block h-3 mt-2">
    <span className="absolute inset-0 rounded-full bg-slate-100 overflow-hidden">
      <span className="block h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, limit.pct))}%`, backgroundColor: limit.pct > 100 ? "#dc2626" : categoryColor(limit.name) }} />
    </span>
    {passed !== null && <span className="absolute -inset-y-1 w-0.5 rounded bg-slate-900" style={{ right: `${passed}%` }} />}
  </span>
);

const Limit = ({ limit, passed, onOpen }) => (
  <li>
    <button onClick={() => onOpen(limit)} className="w-full flex items-center gap-3 px-4 py-3 text-right active:bg-slate-50">
      <Initial name={limit.name} />
      <span className="flex-1 min-w-0">
        <span className="flex justify-between gap-3">
          <span className="font-medium text-slate-900 truncate">{limit.name}</span>
          <span className={`whitespace-nowrap ${limit.left < 0 ? "text-red-700" : "text-slate-900"}`}>{limit.left < 0 ? "חריגה " : "נשאר "}<Money value={Math.abs(limit.left)} className="font-bold" /></span>
        </span>
        <LimitBar limit={limit} passed={passed} />
        <span className="block text-xs text-slate-600 mt-2"><Money value={limit.used} /> מתוך <Money value={limit.budget} />{limit.manual && ", הוזן ידנית"}</span>
      </span>
    </button>
  </li>
);

export const BudgetScreen = ({ limits, fixedExpenses, totalFixed, salaryNum, progress, copyFrom, onLimit, onFixed, onCopyLimits }) => {
  const budget = limits.reduce((s, l) => s + l.budget, 0);
  const used = limits.reduce((s, l) => s + l.used, 0);
  const passed = progress.current ? (progress.day / progress.days) * 100 : null;
  const sorted = [...limits].sort((a, b) => b.pct - a.pct);
  return (
    <>
      <Band>
        {limits.length > 0 ? (
          <>
            <h1 className="text-indigo-100">{budget - used < 0 ? "חריגה מהתקציב" : "נשאר בתקציב"}</h1>
            <Headline value={budget - used} data-testid="budget-left" />
            <p className="text-sm text-indigo-100 mt-1">נוצלו <Money value={used} className="font-bold text-white" /> מתוך <Money value={budget} className="font-bold text-white" /></p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold">על מה לשים תקרה?</h1>
            <p className="text-indigo-100 mt-1 mb-4">בוחרים קטגוריה וסכום לחודש, וההוצאות שלך בקטגוריה נספרות לבד.</p>
            <button onClick={() => onLimit(null)} className="min-h-[48px] px-6 rounded-xl bg-white text-indigo-700 font-bold">הגדרת תקרה</button>
            {copyFrom && <button onClick={onCopyLimits} className="min-h-[48px] px-4 mr-2 rounded-xl font-medium">העתקה מ{copyFrom}</button>}
          </>
        )}
      </Band>
      <Page>
        {limits.length > 0 && (
          <Card title="תקרות" action={<LinkButton onClick={() => onLimit(null)}>הוספת תקרה</LinkButton>}>
            <ul className="divide-y divide-slate-100">{sorted.map((l) => <Limit key={l.id} limit={l} passed={passed} onOpen={onLimit} />)}</ul>
            {passed !== null && <p className="flex items-center gap-2 px-4 py-3 border-t border-slate-100 text-xs text-slate-600"><span aria-hidden="true" className="w-0.5 h-4 rounded bg-slate-900" />הקו מסמן את היום: עברו {progress.day} מתוך {progress.days} ימים</p>}
          </Card>
        )}

        <Card title="הוצאות קבועות" action={<LinkButton onClick={() => onFixed(null)}>הוספת קבועה</LinkButton>}>
          {fixedExpenses.length > 0 ? (
            <>
              <p className="px-4 pb-2 -mt-1 text-sm text-slate-600"><Money value={totalFixed} className="font-bold text-slate-900" /> בחודש{salaryNum > 0 && `, ${Math.round((totalFixed / salaryNum) * 100)}% מהמשכורת`}</p>
              <ul className="pb-2">
                {fixedExpenses.map((item) => (
                  <li key={item.id}>
                    <button onClick={() => onFixed(item)} className="w-full flex items-center gap-3 px-4 py-2.5 text-right active:bg-slate-50">
                      <Initial name={item.category} color="#a5b4fc" />
                      <span className="flex-1 min-w-0 font-medium text-slate-900 truncate">{item.category}</span>
                      <Money value={num(item.amount)} className="font-bold text-slate-900" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : <p className="px-4 pb-4 text-sm text-slate-600">שכירות, ביטוח, מנויים: מה שיורד בכל חודש באותו סכום.</p>}
        </Card>
      </Page>
    </>
  );
};
