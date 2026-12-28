import React from "react";
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Settings } from "lucide-react";
import { cycleRange, formatMonthLabel } from "../lib/finance";

const iconCls = "w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-full disabled:opacity-30 active:bg-white/10";

// Month choice, shared by all screens. In Hebrew the past is to the right.
export const MonthHeader = ({ months, activeMonth, currentMonth, onChange, onSettings }) => {
  const list = [...months].sort();
  const at = list.indexOf(activeMonth);
  return (
    <header className="on-brand bg-indigo-700 text-white sticky top-0 z-30 pt-safe">
      <div className="max-w-lg mx-auto px-2 h-14 flex items-center">
        {activeMonth === currentMonth
          ? <span className="w-16" />
          : <button onClick={() => onChange(currentMonth)} className="w-16 min-h-[44px] rounded-xl text-sm font-medium">לנוכחי</button>}
        <div className="flex-1 flex items-center justify-center">
          <button onClick={() => onChange(list[at - 1])} disabled={at <= 0} aria-label="לחודש הקודם" className={iconCls}><ChevronRight className="w-5 h-5" /></button>
          <div className="relative text-center px-1 min-h-[44px] flex flex-col justify-center">
            <p aria-hidden="true" className="font-bold flex items-center justify-center gap-1 whitespace-nowrap">{formatMonthLabel(activeMonth)}<ChevronDown className="w-3.5 h-3.5" /></p>
            <p className="text-xs text-indigo-100">{cycleRange(activeMonth)}</p>
            <select aria-label="בחירת חודש" value={activeMonth} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 w-full opacity-0 cursor-pointer text-slate-900">
              {[...list].reverse().map((ym) => <option key={ym} value={ym}>{formatMonthLabel(ym)}{ym === currentMonth ? " (נוכחי)" : ""}</option>)}
            </select>
          </div>
          <button onClick={() => onChange(list[at + 1])} disabled={at < 0 || at >= list.length - 1} aria-label="לחודש הבא" className={iconCls}><ChevronLeft className="w-5 h-5" /></button>
        </div>
        <div className="w-16 flex justify-end"><button onClick={onSettings} aria-label="הגדרות" className={iconCls}><Settings className="w-5 h-5" /></button></div>
      </div>
    </header>
  );
};

export const TitleHeader = ({ title, onBack }) => (
  <header className="on-brand bg-indigo-700 text-white sticky top-0 z-30 pt-safe">
    <div className="max-w-lg mx-auto px-2 h-14 flex items-center gap-1">
      <button onClick={onBack} aria-label="חזרה" className={iconCls}><ArrowRight className="w-5 h-5" /></button>
      <h1 className="font-bold">{title}</h1>
    </div>
  </header>
);
