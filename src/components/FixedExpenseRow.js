import React, { useState } from "react";
import { Pencil, Trash2, Check, X } from "lucide-react";
import { num } from "../lib/finance";
import { Money, inputCls } from "./ui";

export const FixedExpenseRow = ({ item, onEdit, onDelete }) => {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ category: item.category, amount: String(item.amount) });
  const commit = () => {
    if (!form.category.trim() || !form.amount) return;
    if (onEdit({ id: item.id, category: form.category.trim(), amount: parseFloat(form.amount) || 0 })) setEditing(false);
  };
  if (editing) return (
    <tr className="bg-indigo-50/40">
      <td className="pr-3 pl-1 py-2"><input className={inputCls} aria-label="שם ההוצאה הקבועה" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} onKeyDown={(e) => e.key === "Enter" && commit()} autoFocus /></td>
      <td className="pr-3 pl-1 py-2"><input className={`${inputCls} text-left`} type="number" inputMode="decimal" aria-label="סכום חודשי בשקלים" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} onKeyDown={(e) => e.key === "Enter" && commit()} placeholder="0" /></td>
      <td className="px-3 py-3"><div className="flex gap-1 justify-end"><button aria-label="שמירה" onClick={commit} className="w-11 h-11 flex items-center justify-center text-emerald-700"><Check className="w-4 h-4" /></button><button aria-label="ביטול" onClick={() => setEditing(false)} className="w-11 h-11 flex items-center justify-center text-slate-600"><X className="w-4 h-4" /></button></div></td>
    </tr>
  );
  return (
    <tr className="hover:bg-slate-50/50 transition-colors group">
      <td className="px-4 py-3.5"><p className="font-semibold text-slate-700 text-sm">{item.category}</p></td>
      <td className="px-4 py-3.5 text-left font-bold text-slate-900 text-sm"><Money value={num(item.amount)} /></td>
      <td className="px-1 py-1.5"><div className="flex justify-end"><button onClick={() => { setForm({ category: item.category, amount: String(item.amount) }); setEditing(true); }} aria-label={`עריכת ${item.category}`} className="w-11 h-11 flex items-center justify-center text-slate-600 hover:text-indigo-500"><Pencil className="w-4 h-4" /></button><button onClick={onDelete} aria-label={`מחיקת ${item.category}`} className="w-11 h-11 flex items-center justify-center text-slate-600 hover:text-red-600"><Trash2 className="w-4 h-4" /></button></div></td>
    </tr>
  );
};
