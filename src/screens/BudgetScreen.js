import React from "react";
import { Banknote, Plus, LayoutList } from "lucide-react";
import { num } from "../lib/finance";
import { FixedExpenseRow } from "../components/FixedExpenseRow";
import { CategoryCard } from "../components/CategoryCard";

export const BudgetScreen = ({ activeMonth, isPastMonth, categories, fixedExpenses, editCat, deleteCat, openAddCat, editFixed, deleteFixed, openAddFixed, totalFixed, salaryNum }) => {
  const totalBudget = categories.reduce((s, c) => s + num(c.budget), 0);
  const totalSpent  = categories.reduce((s, c) => s + num(c.spent), 0);

  return (
    <div className="space-y-5">
      {(categories.length > 0 || fixedExpenses.length > 0) && (
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
            <p className="text-[10px] text-slate-400 uppercase font-medium mb-1">קבועות</p>
            <p className="text-lg font-bold text-slate-800">₪{totalFixed.toLocaleString()}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
            <p className="text-[10px] text-slate-400 uppercase font-medium mb-1">תקציב</p>
            <p className="text-lg font-bold text-slate-800">₪{totalBudget.toLocaleString()}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
            <p className="text-[10px] text-slate-400 uppercase font-medium mb-1">נוצל</p>
            <p className={`text-lg font-bold ${totalBudget - totalSpent < 0 ? "text-red-500" : "text-emerald-600"}`}>₪{totalSpent.toLocaleString()}</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/30 flex justify-between items-center">
          <h3 className="font-bold text-slate-800 flex items-center gap-2"><Banknote className="w-4 h-4 text-slate-400" /> הוצאות קבועות</h3>
          <button onClick={openAddFixed} className="flex items-center gap-1 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors"><Plus className="w-3.5 h-3.5" /> הוסף</button>
        </div>
        <p className="px-5 py-2 text-xs text-slate-400 border-b border-slate-100">{isPastMonth ? "שינויים כאן יחולו רק על החודש הזה" : "שינויים כאן יחולו מהחודש הזה והלאה"}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <tbody className="divide-y divide-slate-100">
              {fixedExpenses.length === 0 ? (
                <tr><td colSpan={3} className="px-5 py-8 text-center text-slate-400 text-sm">אין הוצאות קבועות — לחץ + להוספה</td></tr>
              ) : fixedExpenses.map((item) => <FixedExpenseRow key={`${activeMonth}-${item.id}`} item={item} onEdit={editFixed} onDelete={() => deleteFixed(item)} />)}
            </tbody>
          </table>
        </div>
        {fixedExpenses.length > 0 && (
          <div className="px-5 py-3 bg-slate-50/60 border-t border-slate-100 text-left text-sm font-bold text-slate-700">סה"כ: ₪{totalFixed.toLocaleString()}</div>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 bg-violet-50/30 flex justify-between items-center">
          <h3 className="font-bold text-slate-800 flex items-center gap-2"><LayoutList className="w-4 h-4 text-violet-400" /> קטגוריות תקציב</h3>
          <button onClick={openAddCat} className="flex items-center gap-1 text-xs font-medium text-violet-600 bg-violet-50 hover:bg-violet-100 px-3 py-1.5 rounded-lg transition-colors"><Plus className="w-3.5 h-3.5" /> הוסף</button>
        </div>
        {categories.length === 0 ? (
          <p className="text-center text-slate-400 text-sm py-8">אין קטגוריות תקציב — לחץ + להוספה</p>
        ) : (
          <>
            <div className="px-5 py-2.5 bg-slate-50/40 border-b border-slate-100 flex gap-6 text-xs text-slate-500">
              <span>תקציב: <span className="font-semibold text-slate-700">₪{totalBudget.toLocaleString()}</span></span>
              <span>הוצאתי: <span className="font-semibold text-slate-700">₪{totalSpent.toLocaleString()}</span></span>
              <span>נותר: <span className={`font-semibold ${totalBudget - totalSpent < 0 ? "text-red-500" : "text-emerald-600"}`}>₪{(totalBudget - totalSpent).toLocaleString()}</span></span>
            </div>
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {categories.map((cat) => <CategoryCard key={`${activeMonth}-${cat.id}`} cat={cat} onEdit={editCat} onDelete={() => deleteCat(cat)} />)}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
