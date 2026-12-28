import React from "react";
import { money } from "../lib/finance";

const W = 340, H = 132, TOP = 14, BOTTOM = 22;

// The balance through the month, right to left. Solid until today, dashed for the forecast.
export const BalanceChart = ({ points, days, forecast, goal, labels }) => {
  const last = points.length - 1;
  const end = points[last];
  const values = [...points, forecast ?? end, goal, 0];
  const max = Math.max(...values), min = Math.min(...values);
  const x = (day) => W - 4 - (day / days) * (W - 8);
  const y = (v) => TOP + ((max - v) / (max - min || 1)) * (H - TOP - BOTTOM);
  // Steps: money leaves on the day it is spent, not gradually.
  const line = points.map((v, i) => (i === 0 ? `M${x(0)} ${y(v)}` : `H${x(i)}V${y(v)}`)).join("");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto mt-3" role="img"
      aria-label={`היתרה לאורך החודש: התחילה ב-${money(points[0])}, עכשיו ${money(end)}${forecast !== null ? `, תחזית לסוף החודש ${money(forecast)}` : ""}`}>
      <path d={`${line}V${y(Math.max(min, 0))}H${x(0)}Z`} fill="#fff" fillOpacity=".1" />
      <line x1="4" x2={W - 4} y1={y(0)} y2={y(0)} stroke="#fff" strokeOpacity=".35" />
      {goal > 0 && (
        <>
          <line x1="4" x2={W - 4} y1={y(goal)} y2={y(goal)} stroke="#34d399" strokeWidth="1.5" strokeDasharray="2 4" />
          <text x={W - 6} y={y(goal) - 5} fontSize="11" fill="#a7f3d0" textAnchor="start" direction="rtl">יעד חיסכון</text>
        </>
      )}
      <path d={line} fill="none" stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {forecast !== null && <line x1={x(last)} y1={y(end)} x2={x(days)} y2={y(forecast)} stroke="#fff" strokeWidth="2" strokeDasharray="5 5" strokeLinecap="round" />}
      <circle cx={x(last)} cy={y(end)} r="4.5" fill="#fff" stroke="#4338ca" strokeWidth="2" />
      <text x={W - 4} y={H - 4} fontSize="11" fill="#e0e7ff" textAnchor="end" direction="ltr">{labels[0]}</text>
      <text x="4" y={H - 4} fontSize="11" fill="#e0e7ff" direction="ltr">{labels[1]}</text>
    </svg>
  );
};
