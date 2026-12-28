import React from "react";
import { formatMonthLabel } from "../lib/finance";
import { monthTotals } from "../lib/store";
import { CategoryChart } from "../components/CategoryChart";
import { AIInsights } from "../components/Insights";
import { Card, LinkButton, Money } from "../components/ui";

export const InsightsScreen = ({ store, activeMonth, setActiveMonth, currentMonth, sortedMonths, onAddMonth, variableExpenses, ...totals }) => (
  <div className="space-y-4">
    <AIInsights store={store} activeMonth={activeMonth} variableExpenses={variableExpenses} {...totals} />
    <CategoryChart variableExpenses={variableExpenses} />
    <Card title="היסטוריית חודשים" action={<LinkButton onClick={onAddMonth}>הוספת חודש</LinkButton>}>
      <ul className="divide-y divide-slate-100 pb-2">
        {sortedMonths.map((ym) => {
          const { fixed, variable, balance } = monthTotals(store.months[ym]);
          const active = ym === activeMonth;
          return (
            <li key={ym}>
              <button onClick={() => setActiveMonth(ym)} aria-current={active ? "true" : undefined} className={`w-full flex items-center justify-between gap-3 px-4 py-3 text-right ${active ? "bg-indigo-50" : ""}`}>
                <span>
                  <span className={`block font-medium ${active ? "text-indigo-700" : "text-slate-900"}`}>{formatMonthLabel(ym)}{ym === currentMonth && " (נוכחי)"}</span>
                  <span className="block text-xs text-slate-600">הוצאות בפועל: <Money value={fixed + variable} /></span>
                </span>
                <span className="text-left">
                  <Money value={balance} className={`font-bold ${balance >= 0 ? "text-emerald-700" : "text-red-600"}`} />
                  <span className="block text-xs text-slate-600">יתרה</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  </div>
);
