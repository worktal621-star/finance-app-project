import React from "react";
import { ArrowUpCircle, Target, Pencil, Check, X, LayoutList, ReceiptText } from "lucide-react";
import { formatMonthLabel, num } from "../lib/finance";
import { AIInsights } from "../components/Insights";

export const HomeScreen = ({ isPastMonth, salaryNum, totalFixed, actualTotal, remainingActual, actualPct, remainingAfterExpenses, remainingAfterGoal, savingGoal, savingGoalPct, savingsPct, categories, variableExpenses, fixedExpenses, isCurrentMonth, activeMonth, currentMonth, editingSalary, salaryDraft, setSalaryDraft, openSalaryEdit, commitSalary, setEditingSalary, editingGoal, goalDraft, setGoalDraft, openGoalEdit, commitGoal, setEditingGoal, setActiveTab, store }) => {
  const remainColor = (v) => v < 0 ? "text-red-500" : v === 0 ? "text-slate-500" : "text-emerald-600";
  const overBudgetCats = categories.filter((c) => c.spent > c.budget);

  return (
    <div className="space-y-5">
      {/* Hero card */}
      <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-3xl p-6 text-white shadow-xl">
        <div className="flex items-center justify-between mb-1">
          <p className="text-indigo-200 text-xs font-medium uppercase tracking-wide">
            {formatMonthLabel(activeMonth)} {!isCurrentMonth && "· חודש קודם"}
          </p>
          {editingSalary ? (
            <div className="flex items-center gap-1.5 bg-white/10 rounded-xl px-2.5 py-1">
              <span className="text-xs text-indigo-200">₪</span>
              <input className="w-24 bg-transparent border-0 outline-none text-sm font-bold text-white placeholder-indigo-300" type="number" value={salaryDraft} onChange={(e) => setSalaryDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && commitSalary()} autoFocus placeholder="משכורת" />
              <button onClick={commitSalary} className="text-emerald-300"><Check className="w-3.5 h-3.5" /></button>
              <button onClick={() => setEditingSalary(false)} className="text-indigo-300"><X className="w-3.5 h-3.5" /></button>
            </div>
          ) : (
            <button onClick={openSalaryEdit} className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 rounded-xl px-3 py-1.5 transition-colors">
              <ArrowUpCircle className="w-3.5 h-3.5 text-emerald-300" />
              <span className="text-xs font-semibold">{salaryNum > 0 ? `₪${salaryNum.toLocaleString()}` : "הגדר משכורת"}</span>
            </button>
          )}
        </div>
        {editingSalary && <p className="text-xs text-indigo-200 mb-1">{isPastMonth ? "השינוי יחול רק על החודש הזה" : "השינוי יחול מהחודש הזה והלאה"}</p>}
        <p className="text-indigo-100 text-sm mb-1">יתרה בפועל החודש</p>
        <h1 className={`text-5xl font-bold mb-4 ${remainingActual < 0 ? "text-red-300" : "text-white"}`}>₪{remainingActual.toLocaleString()}</h1>
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-indigo-200"><span>ניצול מהמשכורת</span><span>{actualPct.toFixed(0)}%</span></div>
          <div className="h-2 bg-white/20 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all ${actualPct > 90 ? "bg-red-400" : actualPct > 70 ? "bg-amber-300" : "bg-emerald-400"}`} style={{ width: `${actualPct}%` }} />
          </div>
        </div>
      </div>

      {/* Quick stats — הוצאות קבועות + בפועל בלבד */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
          <p className="text-[10px] text-slate-400 uppercase font-medium mb-1">הוצאות קבועות</p>
          <p className="text-lg font-bold text-slate-800">₪{totalFixed.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
          <p className="text-[10px] text-slate-400 uppercase font-medium mb-1">הוצאות בפועל</p>
          <p className="text-lg font-bold text-slate-800">₪{actualTotal.toLocaleString()}</p>
        </div>
      </div>

      {/* Saving goal */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-slate-800 flex items-center gap-2"><Target className="w-4 h-4 text-indigo-500" />יעד חיסכון חודשי</h3>
          {editingGoal ? (
            <div className="flex items-center gap-1">
              <span className="text-xs text-slate-400">₪</span>
              <input className="w-24 border border-indigo-200 rounded-lg px-2 py-1 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-300" type="number" value={goalDraft} onChange={(e) => setGoalDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && commitGoal()} autoFocus />
              <button onClick={commitGoal} className="text-emerald-600"><Check className="w-4 h-4" /></button>
              <button onClick={() => setEditingGoal(false)} className="text-slate-400"><X className="w-4 h-4" /></button>
            </div>
          ) : (
            <button onClick={openGoalEdit} className="flex items-center gap-1 text-sm font-bold text-indigo-600 hover:text-indigo-800">
              {num(savingGoal) > 0 ? `₪${num(savingGoal).toLocaleString()}` : "הגדר"} <Pencil className="w-3 h-3" />
            </button>
          )}
        </div>
        {num(savingGoal) > 0 ? (
          <>
            <div className="flex justify-between text-xs text-slate-500 mb-1.5"><span>התקדמות</span><span>{savingGoalPct.toFixed(0)}%</span></div>
            <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden mb-3">
              <div style={{ width: `${savingGoalPct}%` }} className={`h-full rounded-full transition-all ${savingGoalPct >= 100 ? "bg-emerald-500" : savingGoalPct >= 60 ? "bg-amber-400" : "bg-red-400"}`} />
            </div>
            <div className="flex justify-between">
              <span className="text-xs text-slate-500">נשאר אחרי יעד חיסכון:</span>
              <span className={`text-sm font-bold ${remainColor(remainingAfterGoal)}`}>₪{remainingAfterGoal.toLocaleString()}</span>
            </div>
            {salaryNum > 0 && <p className="text-[10px] text-slate-400 mt-1">{savingsPct}% מההכנסה לחיסכון</p>}
          </>
        ) : (
          <p className="text-sm text-slate-400 text-center py-2">לחץ "הגדר" להגדרת יעד חיסכון חודשי</p>
        )}
      </div>

      {/* Alerts */}
      {(overBudgetCats.length > 0 || (num(savingGoal) > 0 && num(savingGoal) > remainingAfterExpenses)) && (
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 space-y-2">
          <h4 className="text-xs font-bold text-amber-700 uppercase">התראות</h4>
          {overBudgetCats.length > 0 && (
            <div className="flex items-center gap-2 text-sm text-amber-700">
              <div className="w-1.5 h-1.5 rounded-full bg-red-400 flex-shrink-0" />
              <span>{overBudgetCats.length} קטגורי{overBudgetCats.length > 1 ? "ות" : "ה"} חרגו מהתקציב</span>
            </div>
          )}
          {num(savingGoal) > 0 && num(savingGoal) > remainingAfterExpenses && (
            <div className="flex items-center gap-2 text-sm text-amber-700">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" />
              <span>יעד החיסכון גבוה מהיתרה הפנויה</span>
            </div>
          )}
        </div>
      )}

      {/* Quick nav */}
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => setActiveTab("expenses")} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex items-center gap-3 hover:border-rose-200 transition-colors text-right">
          <div className="w-9 h-9 bg-rose-50 rounded-xl flex items-center justify-center flex-shrink-0"><ReceiptText className="w-4 h-4 text-rose-500" /></div>
          <div><p className="text-sm font-semibold text-slate-700">הוצאות</p><p className="text-xs text-slate-400">{variableExpenses.length} פריטים</p></div>
        </button>
        <button onClick={() => setActiveTab("budget")} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex items-center gap-3 hover:border-violet-200 transition-colors text-right">
          <div className="w-9 h-9 bg-violet-50 rounded-xl flex items-center justify-center flex-shrink-0"><LayoutList className="w-4 h-4 text-violet-500" /></div>
          <div><p className="text-sm font-semibold text-slate-700">תקציב</p><p className="text-xs text-slate-400">{categories.length} קטגוריות</p></div>
        </button>
      </div>

      {/* AI Insights */}
      <AIInsights
        salaryNum={salaryNum}
        totalFixed={totalFixed}
        actualTotal={actualTotal}
        remainingActual={remainingActual}
        savingGoal={savingGoal}
        variableExpenses={variableExpenses}
        store={store}
        activeMonth={activeMonth}
      />
    </div>
  );
};
