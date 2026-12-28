import React, { useMemo } from "react";
import { PieChart as PieChartIcon, Plus } from "lucide-react";
import { formatMonthLabel, num } from "../lib/finance";
import { CATEGORY_COLORS } from "../components/ui";
import { VariableExpenseRow } from "../components/VariableExpenseRow";

export const ExpensesScreen = ({ variableExpenses, editVariable, deleteVariable, addExpenseToVariable, openAddVar, activeMonth }) => {
  const totalAct = variableExpenses.reduce((s, i) => s + num(i.actual), 0);

  const chartData = useMemo(() => {
    const totals = variableExpenses.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + num(item.actual);
      return acc;
    }, {});
    const totalSum = Object.values(totals).reduce((s, v) => s + v, 0);
    let cumulative = 0;
    return Object.entries(totals)
      .filter(([, v]) => v > 0)
      .map(([category, value]) => {
        const percent = totalSum > 0 ? (value / totalSum) * 100 : 0;
        const start = cumulative;
        cumulative += percent;
        return { category, value, percent, startPercent: start, color: CATEGORY_COLORS[category] || "#94a3b8" };
      });
  }, [variableExpenses]);

  const getCoords = (pct) => [Math.cos(2 * Math.PI * pct), Math.sin(2 * Math.PI * pct)];

  return (
    <div className="space-y-4">
      {/* סטטיסטיקות */}
      {variableExpenses.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
            <p className="text-[10px] text-slate-400 uppercase font-medium mb-1">בפועל</p>
            <p className="text-lg font-bold text-slate-800">₪{totalAct.toLocaleString()}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
            <p className="text-[10px] text-slate-400 uppercase font-medium mb-1">פריטים</p>
            <p className="text-lg font-bold text-slate-800">{variableExpenses.length}</p>
          </div>
        </div>
      )}

      {/* גרף עוגה */}
      {chartData.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-indigo-50/30">
            <h3 className="font-bold text-slate-800 flex items-center gap-2 text-sm">
              <PieChartIcon className="w-4 h-4 text-indigo-500" /> התפלגות הוצאות
            </h3>
          </div>
          <div className="flex items-center gap-6 px-5 py-5">
            <div className="relative w-32 h-32 flex-shrink-0">
              <svg viewBox="-1 -1 2 2" className="w-full h-full -rotate-90">
                {chartData.map((slice, i) => {
                  if (slice.percent >= 99.9) return <circle key={i} r="1" cx="0" cy="0" fill={slice.color} />;
                  const [sx, sy] = getCoords(slice.startPercent / 100);
                  const [ex, ey] = getCoords((slice.startPercent + slice.percent) / 100);
                  return (
                    <path key={i} d={`M ${sx} ${sy} A 1 1 0 ${slice.percent > 50 ? 1 : 0} 1 ${ex} ${ey} L 0 0`} fill={slice.color} />
                  );
                })}
                <circle r="0.58" cx="0" cy="0" fill="white" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[9px] text-slate-400">סה"כ</span>
                <span className="text-xs font-bold text-slate-800">₪{totalAct.toLocaleString()}</span>
              </div>
            </div>
            {/* מקרא — ללא truncate */}
            <div className="flex flex-col gap-2 flex-1">
              {chartData.map((slice, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: slice.color }} />
                  <span className="text-xs font-medium text-slate-700 whitespace-nowrap">{slice.category}</span>
                  <span className="text-xs text-slate-400 whitespace-nowrap">({Math.round(slice.percent)}%)</span>
                  <span className="text-xs text-slate-500 mr-auto whitespace-nowrap">₪{slice.value.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* טבלת הוצאות */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 bg-rose-50/20 flex justify-between items-center">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <PieChartIcon className="w-4 h-4 text-rose-400" /> הוצאות משתנות
            <span className="text-xs font-normal text-slate-400">({formatMonthLabel(activeMonth)})</span>
          </h3>
          <button onClick={openAddVar} className="flex items-center gap-1 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg transition-colors">
            <Plus className="w-3.5 h-3.5" /> הוסף
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            {variableExpenses.length > 0 && (
              <thead>
                <tr className="bg-slate-50/50 text-xs text-slate-400 font-medium">
                  <th className="px-4 py-2 text-right">קטגוריה / תיאור</th>
                  <th className="px-3 py-2 text-left">בפועל</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-slate-100">
              {variableExpenses.length === 0 ? (
                <tr><td colSpan={3} className="px-5 py-8 text-center text-slate-400 text-sm">אין הוצאות משתנות — לחץ + להוספה</td></tr>
              ) : variableExpenses.map((item) => (
                <VariableExpenseRow
                  key={`${activeMonth}-${item.id}`}
                  item={item}
                  onEdit={editVariable}
                  onDelete={() => deleteVariable(item)}
                  onAddExpense={addExpenseToVariable}
                />
              ))}
            </tbody>
          </table>
        </div>
        {variableExpenses.length > 0 && (
          <div className="px-5 py-3 bg-slate-50/60 border-t border-slate-100 flex justify-between text-sm font-bold text-slate-700">
            <span>סה"כ בפועל:</span>
            <span>₪{totalAct.toLocaleString()}</span>
          </div>
        )}
      </div>
    </div>
  );
};
