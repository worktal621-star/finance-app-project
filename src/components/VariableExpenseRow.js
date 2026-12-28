import React, { useState } from "react";
import { Trash2, Plus, Check, X } from "lucide-react";
import { num } from "../lib/finance";
import { CATEGORY_COLORS, cellInputCls } from "./ui";

export const VariableExpenseRow = ({ item, onEdit, onDelete, onAddExpense }) => {
  const [editField, setEditField] = useState(null);
  const [draft, setDraft] = useState("");
  const [addingExpense, setAddingExpense] = useState(false);
  const [expenseDraft, setExpenseDraft] = useState("");

  const startEdit = (field, currentVal) => { setDraft(String(currentVal)); setEditField(field); };

  const commit = () => {
    if (editField === "category") { if (draft.trim() && !onEdit({ id: item.id, category: draft.trim() })) return; }
    else if (editField === "actual" && !onEdit({ id: item.id, actual: parseFloat(draft) || 0 })) return;
    setEditField(null);
  };

  const handleKey = (e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") setEditField(null); };

  const commitExpense = () => {
    const n = parseFloat(expenseDraft);
    if (!isNaN(n) && n !== 0 && !onAddExpense(item.id, n)) return;
    setExpenseDraft(""); setAddingExpense(false);
  };

  const color = CATEGORY_COLORS[item.category] || "#94a3b8";
  const dateStr = item.date ? new Date(item.date).toLocaleDateString("he-IL") : "";

  return (
    <>
      <tr className="hover:bg-slate-50/50 transition-colors group">
        {/* קטגוריה + תיאור + תאריך */}
        <td className="pr-4 pl-1 py-3">
          <div className="flex items-center gap-2 min-[400px]:gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-white text-sm font-bold"
              style={{ backgroundColor: color }}
            >
              {String(item.category || "?").charAt(0)}
            </div>
            <div className="min-w-0">
              {editField === "category" ? (
                <div className="flex items-center gap-1">
                  <input className={cellInputCls + " w-28"} type="text" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={handleKey} autoFocus />
                  <button onClick={commit} className="p-1 text-emerald-600"><Check className="w-3.5 h-3.5" /></button>
                  <button onClick={() => setEditField(null)} className="p-1 text-slate-400"><X className="w-3.5 h-3.5" /></button>
                </div>
              ) : (
                <button onClick={() => startEdit("category", item.category)} className="font-semibold text-slate-800 text-sm hover:text-indigo-600 text-right block truncate max-w-[90px] min-[400px]:max-w-[150px]">
                  {item.description || item.category}
                </button>
              )}
              <p className="text-[10px] text-slate-400 mt-0.5 flex flex-wrap gap-x-1.5">
                <span>{item.category}</span>
                {dateStr && <><span>·</span><span>{dateStr}</span></>}
              </p>
            </div>
          </div>
        </td>

        {/* בפועל */}
        <td className="px-1 min-[400px]:px-3 py-3 text-left">
          <div className="flex items-center gap-1.5">
            {editField === "actual" ? (
              <div className="flex items-center gap-1">
                <input className={cellInputCls} type="number" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={handleKey} autoFocus />
                <button onClick={commit} className="p-1 text-emerald-600"><Check className="w-3.5 h-3.5" /></button>
                <button onClick={() => setEditField(null)} className="p-1 text-slate-400"><X className="w-3.5 h-3.5" /></button>
              </div>
            ) : (
              <button onClick={() => startEdit("actual", item.actual)} className="text-sm font-medium text-slate-700 hover:text-indigo-600">
                ₪{num(item.actual).toLocaleString()}
              </button>
            )}
            <button
              onClick={() => { setAddingExpense((v) => !v); setExpenseDraft(""); }}
              title="הוסף הוצאה"
              className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center transition-colors ${addingExpense ? "bg-rose-500 text-white" : "bg-slate-100 text-slate-400 hover:bg-rose-100 hover:text-rose-500"}`}
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </td>

        {/* מחיקה */}
        <td className="px-1 py-1.5">
          <div className="flex justify-end">
            <button onClick={onDelete} aria-label={`מחיקת ${item.description || item.category}`} className="p-3 text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
          </div>
        </td>
      </tr>

      {addingExpense && (
        <tr className="bg-rose-50/50 border-t border-rose-100">
          <td className="px-4 py-2 text-xs text-slate-500 text-right">הוסף ל<span className="font-semibold text-slate-700">{item.category}</span>:</td>
          <td className="px-3 py-2" colSpan={2}>
            <div className="flex items-center gap-2">
              <input
                className="w-24 border border-rose-200 rounded-lg px-2 py-1 text-sm text-left text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-300"
                type="number" placeholder="₪ סכום" value={expenseDraft}
                onChange={(e) => setExpenseDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") commitExpense(); if (e.key === "Escape") setAddingExpense(false); }}
                autoFocus
              />
              <button onClick={commitExpense} className="p-1 text-emerald-600"><Check className="w-4 h-4" /></button>
              <button onClick={() => setAddingExpense(false)} className="p-1 text-slate-400"><X className="w-4 h-4" /></button>
            </div>
          </td>
        </tr>
      )}
    </>
  );
};
