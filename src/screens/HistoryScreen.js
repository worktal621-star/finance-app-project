import React from "react";
import { Plus, ChevronDown, Calendar, History, ChevronLeft } from "lucide-react";
import { formatMonthLabel } from "../lib/finance";
import { monthTotals } from "../lib/store";
import { DataPanel } from "../components/DataPanel";

export const HistoryScreen = ({ store, activeMonth, setActiveMonth, currentMonth, sortedMonths, setNewMonthModal, setNewMonthVal, handleReset, handleRestore }) => {
  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4">
        <div className="flex items-center gap-3 mb-4"><Calendar className="w-4 h-4 text-slate-400" /><span className="text-sm font-semibold text-slate-700">בחר חודש לצפייה</span></div>
        <div className="relative">
          <select value={activeMonth} onChange={(e) => setActiveMonth(e.target.value)} className="appearance-none w-full bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold text-sm rounded-xl pr-4 pl-8 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-300 cursor-pointer">
            {sortedMonths.map((ym) => (<option key={ym} value={ym}>{formatMonthLabel(ym)}{ym === currentMonth ? " (נוכחי)" : ""}</option>))}
          </select>
          <ChevronDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400 pointer-events-none" />
        </div>
        <div className="flex gap-2 mt-3">
          {activeMonth === currentMonth ? (
            <span className="flex items-center gap-1 text-xs bg-emerald-50 text-emerald-600 border border-emerald-100 px-2.5 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" /> חודש נוכחי</span>
          ) : (
            <span className="flex items-center gap-1 text-xs bg-slate-100 text-slate-500 border border-slate-200 px-2.5 py-1 rounded-full"><History className="w-3 h-3" /> מציג חודש קודם</span>
          )}
          <button onClick={() => { setNewMonthVal(currentMonth); setNewMonthModal(true); }} className="flex items-center gap-1 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1 rounded-full transition-colors mr-auto">
            <Plus className="w-3 h-3" /> הוסף חודש
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/30">
          <h3 className="font-bold text-slate-800 flex items-center gap-2"><History className="w-4 h-4 text-slate-400" /> היסטוריית חודשים</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {sortedMonths.length === 0 ? (
            <p className="text-center text-slate-400 text-sm py-8">אין חודשים קודמים</p>
          ) : sortedMonths.map((ym) => {
            const { fixed, variable, balance: mRem } = monthTotals(store.months[ym]);
            const isActive = ym === activeMonth;
            return (
              <button key={ym} onClick={() => setActiveMonth(ym)} className={`w-full flex items-center px-5 py-4 transition-colors ${isActive ? "bg-indigo-50" : "hover:bg-slate-50"}`}>
                <div className="flex-1 text-right">
                  <p className={`font-semibold text-sm ${isActive ? "text-indigo-700" : "text-slate-700"}`}>
                    {formatMonthLabel(ym)}{ym === currentMonth && <span className="mr-2 text-[10px] bg-emerald-100 text-emerald-600 px-1.5 py-0.5 rounded-full">נוכחי</span>}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">הוצאות בפועל: ₪{(fixed + variable).toLocaleString()}</p>
                </div>
                <div className="text-left mr-3">
                  <p className={`text-base font-bold ${mRem >= 0 ? "text-emerald-600" : "text-red-500"}`}>{mRem >= 0 ? "+" : ""}₪{mRem.toLocaleString()}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">יתרה</p>
                </div>
                <ChevronLeft className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-indigo-400" : "text-slate-300"}`} />
              </button>
            );
          })}
        </div>
      </div>

      <DataPanel store={store} onRestore={handleRestore} onReset={handleReset} />
    </div>
  );
};
