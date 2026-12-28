import React, { useMemo } from "react";
import { num } from "../lib/finance";
import { Card, Money, categoryColor } from "./ui";

export const CategoryChart = ({ variableExpenses }) => {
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
        return { category, value, percent, startPercent: start, color: categoryColor(category) };
      });
  }, [variableExpenses]);

  const getCoords = (pct) => [Math.cos(2 * Math.PI * pct), Math.sin(2 * Math.PI * pct)];

  if (chartData.length === 0) return null;

  return (
    <Card title="התפלגות הוצאות">
          <div className="flex items-center gap-4 px-4 pb-4 pt-2">
            <div className="relative w-32 h-32 flex-shrink-0">
              <svg aria-hidden="true" viewBox="-1 -1 2 2" className="w-full h-full -rotate-90">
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
                <span className="text-[10px] text-slate-600">סה"כ</span>
                <Money value={totalAct} className="text-xs font-bold text-slate-900" />
              </div>
            </div>
            <div className="flex flex-col gap-2 flex-1 min-w-0">
              {chartData.map((slice, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: slice.color }} />
                  <span className="text-xs font-medium text-slate-700 min-w-0 truncate">{slice.category}</span>
                  <span className="text-xs text-slate-600 whitespace-nowrap">({Math.round(slice.percent)}%)</span>
                  <Money value={slice.value} className="text-xs text-slate-700 mr-auto" />
                </div>
              ))}
            </div>
          </div>
    </Card>
  );
};
