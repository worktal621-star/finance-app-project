import React, { useState } from "react";
import { Pencil, Trash2, Check, X } from "lucide-react";
import { num } from "../lib/finance";
import { inputCls } from "./ui";

export const FixedExpenseRow = ({ item, onEdit, onDelete }) => {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ category: item.category, amount: String(item.amount) });
  const commit = () => {
    if (!form.category.trim() || !form.amount) return;
    if (onEdit({ id: item.id, category: form.category.trim(), amount: parseFloat(form.amount) || 0 })) setEditing(false);
  };
  if (editing) return (
    <tr className="bg-indigo-50/40">
      <td className="px-4 py-3"><input className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} onKeyDown={(e) => e.key === "Enter" && commit()} autoFocus /></td>
      <td className="px-4 py-3"><input className={`${inputCls} text-left`} type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} onKeyDown={(e) => e.key === "Enter" && commit()} placeholder="0" /></td>
      <td className="px-3 py-3"><div className="flex gap-1 justify-end"><button onClick={commit} className="p-1 text-emerald-600"><Check className="w-4 h-4" /></button><button onClick={() => setEditing(false)} className="p-1 text-slate-400"><X className="w-4 h-4" /></button></div></td>
    </tr>
  );
  return (
    <tr className="hover:bg-slate-50/50 transition-colors group">
      <td className="px-4 py-3.5"><p className="font-semibold text-slate-700 text-sm">{item.category}</p></td>
      <td className="px-4 py-3.5 text-left font-bold text-slate-900 text-sm">₪{num(item.amount).toLocaleString()}</td>
      <td className="px-1 py-1.5"><div className="flex justify-end"><button onClick={() => { setForm({ category: item.category, amount: String(item.amount) }); setEditing(true); }} aria-label={`עריכת ${item.category}`} className="p-3 text-slate-400 hover:text-indigo-500"><Pencil className="w-4 h-4" /></button><button onClick={onDelete} aria-label={`מחיקת ${item.category}`} className="p-3 text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button></div></td>
    </tr>
  );
};
