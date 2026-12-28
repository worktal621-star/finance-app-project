import React, { useState } from "react";
import { Pencil, Trash2, Check, X } from "lucide-react";
import { num } from "../lib/finance";
import { Money, inputCls } from "./ui";

export const CategoryCard = ({ cat, onEdit, onDelete }) => {
  const [editingSpent, setEditingSpent] = useState(false);
  const [spentDraft, setSpentDraft] = useState(String(cat.spent));
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState({ name: cat.name, budget: String(cat.budget) });

  const pct = cat.budget > 0 ? (cat.spent / cat.budget) * 100 : 0;
  const remaining = cat.budget - cat.spent;
  const barColor = pct > 100 ? "bg-red-400" : pct > 80 ? "bg-amber-400" : "bg-emerald-500";
  const badgeCls = pct > 100 ? "bg-red-50 text-red-600 border-red-100" : pct > 80 ? "bg-amber-50 text-amber-700 border-amber-100" : "bg-emerald-50 text-emerald-700 border-emerald-100";

  const commitSpent = () => { if (onEdit({ id: cat.id, spent: parseFloat(spentDraft) || 0 })) setEditingSpent(false); };
  const commitName = () => {
    if (!nameDraft.name.trim()) return;
    if (onEdit({ id: cat.id, name: nameDraft.name.trim(), budget: parseFloat(nameDraft.budget) || 0 })) setEditingName(false);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200/70 overflow-hidden hover:shadow-md transition-shadow">
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex-1 min-w-0">
            {editingName ? (
              <div className="space-y-2">
                <input className={inputCls} value={nameDraft.name} onChange={(e) => setNameDraft({ ...nameDraft, name: e.target.value })} aria-label="שם הקטגוריה" placeholder="שם קטגוריה" autoFocus />
                <input className={inputCls} type="number" inputMode="decimal" value={nameDraft.budget} onChange={(e) => setNameDraft({ ...nameDraft, budget: e.target.value })} aria-label="תקציב חודשי בשקלים" placeholder="תקציב (₪)" />
                <div className="flex gap-2">
                  <button onClick={commitName} className="flex-1 min-h-[44px] bg-indigo-600 text-white text-sm rounded-lg">שמור</button>
                  <button onClick={() => setEditingName(false)} className="flex-1 min-h-[44px] border border-slate-300 text-slate-700 text-sm rounded-lg">ביטול</button>
                </div>
              </div>
            ) : (
              <><p className="font-bold text-slate-800 text-sm truncate">{cat.name}</p><p className="text-xs text-slate-600 mt-0.5">תקציב: <Money value={num(cat.budget)} /></p></>
            )}
          </div>
          {!editingName && (
            <div className="flex gap-1 flex-shrink-0">
              <button onClick={() => { setNameDraft({ name: cat.name, budget: String(cat.budget) }); setEditingName(true); }} aria-label={`עריכת ${cat.name}`} className="w-11 h-11 flex items-center justify-center text-slate-500 hover:text-indigo-500"><Pencil className="w-4 h-4" /></button>
              <button onClick={onDelete} aria-label={`מחיקת ${cat.name}`} className="w-11 h-11 flex items-center justify-center text-slate-500 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
            </div>
          )}
        </div>
        {!editingName && (
          <>
            <div className="mb-2"><div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden"><div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${Math.min(100, pct)}%` }} /></div></div>
            <div className="flex items-center justify-between gap-2">
              <div className="text-right">
                <p className="text-xs text-slate-600 mb-0.5">בפועל</p>
                {editingSpent ? (
                  <div className="flex items-center gap-1">
                    <input className="w-20 min-h-[44px] border border-slate-300 rounded-lg px-2 text-base text-left font-bold text-slate-900" type="number" inputMode="decimal" aria-label={`בפועל, ${cat.name}`} value={spentDraft} onChange={(e) => setSpentDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && commitSpent()} autoFocus />
                    <button aria-label="שמירה" onClick={commitSpent} className="w-11 h-11 flex items-center justify-center text-emerald-700"><Check className="w-4 h-4" /></button>
                    <button aria-label="ביטול" onClick={() => setEditingSpent(false)} className="w-11 h-11 flex items-center justify-center text-slate-600"><X className="w-4 h-4" /></button>
                  </div>
                ) : (
                  <button onClick={() => { setSpentDraft(String(cat.spent)); setEditingSpent(true); }} aria-label={`עדכון ההוצאה בפועל של ${cat.name}`} className="min-h-[44px] text-sm font-bold text-slate-700 hover:text-indigo-700">
                    <Money value={num(cat.spent)} /> <Pencil aria-hidden="true" className="inline w-3.5 h-3.5 text-indigo-700" />
                  </button>
                )}
              </div>
              <span className={`text-xs font-semibold px-2 py-1 rounded-full border ${badgeCls}`}>{pct.toFixed(0)}%</span>
              <div className="text-left">
                <p className="text-xs text-slate-600 mb-0.5">יתרה</p>
                <p className={`text-sm font-bold ${remaining < 0 ? "text-red-600" : "text-emerald-700"}`}><Money value={remaining} /></p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
