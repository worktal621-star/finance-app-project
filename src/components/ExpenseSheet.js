import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import { parseAmount } from "../lib/amount";
import { cycleRange, formatMonthLabel, num, suggestedCategories } from "../lib/finance";
import { AmountPad } from "./AmountPad";
import { Field, Sheet, categoryColor, inputCls, primaryCls } from "./ui";

const localDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// Adds an expense, or edits `item` when given. The date never decides the month: the month
// is chosen on its own and shown before saving.
export const ExpenseSheet = ({ item, month, months, onSave, onDelete, onClose }) => {
  const [amount, setAmount] = useState(item ? String(num(item.actual)) : "");
  const [category, setCategory] = useState(item?.category || "");
  const [description, setDescription] = useState(item?.description || "");
  const day0 = item ? (item.date ? localDay(new Date(item.date)) : "") : localDay(new Date());
  const [day, setDay] = useState(day0);
  const [target, setTarget] = useState(month);
  const [typing, setTyping] = useState(false); // a text field has the phone's keyboard open; tapping the amount brings the keypad back
  const [chips] = useState(() => {
    const list = suggestedCategories(months);
    return item?.category && !list.includes(item.category) ? [item.category, ...list] : list;
  });
  const [custom, setCustom] = useState(false);

  const value = parseAmount(amount);
  const missing = value === null ? "הקלד סכום" : !category.trim() ? "בחר קטגוריה" : "";
  const submit = () => {
    if (missing) return;
    const fields = { category: category.trim(), description: description.trim(), actual: value };
    // An untouched day keeps the exact original time (or, for a new expense, takes now).
    if (day !== day0) fields.date = day ? new Date(`${day}T12:00:00`).toISOString() : item?.date;
    if (onSave(fields, target)) onClose();
  };
  const text = { onFocus: () => setTyping(true), onKeyDown: (e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } } };
  const chip = (on) => `flex-shrink-0 min-h-[44px] px-3.5 rounded-full border text-sm font-medium flex items-center gap-2 ${on ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-slate-300 text-slate-700"}`;

  return (
    <Sheet title={item ? "עריכת הוצאה" : "הוצאה חדשה"} onClose={onClose}>
      <AmountPad label="סכום ההוצאה" value={amount} onChange={setAmount} onEnter={submit} onActive={() => setTyping(false)} showKeys={!typing}>
        <div role="group" aria-label="קטגוריה" className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 py-1">
          {chips.map((c) => (
            <button key={c} type="button" aria-pressed={!custom && category === c} onClick={() => { setCategory(c); setCustom(false); }} className={chip(!custom && category === c)}>
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: categoryColor(c) }} />{c}
            </button>
          ))}
          <button type="button" aria-pressed={custom} onClick={() => { setCustom(true); setCategory(""); }} className={chip(custom)}>קטגוריה אחרת</button>
        </div>
        {custom && <Field label="שם הקטגוריה"><input {...text} className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)} placeholder="למשל: מסעדות" autoFocus /></Field>}
      </AmountPad>
      <Field label="תיאור (לא חובה)"><input {...text} className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="למשל: קניות בסופר" /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="תאריך"><input type="date" className={`${inputCls} min-w-0`} value={day} onChange={(e) => setDay(e.target.value)} /></Field>
        <Field label={`נרשם בחודש (${cycleRange(target)})`}>
          <select className={inputCls} value={target} onChange={(e) => setTarget(e.target.value)}>
            {Object.keys(months).sort().reverse().map((ym) => <option key={ym} value={ym}>{formatMonthLabel(ym)}</option>)}
          </select>
        </Field>
      </div>
      <div className="flex gap-3 sticky bottom-0 bg-white pt-1 pb-2 -mb-2">
        {item && <button onClick={() => { onDelete(item); onClose(); }} aria-label="מחיקת ההוצאה" className="w-12 h-12 flex-shrink-0 flex items-center justify-center rounded-xl border border-slate-300 text-red-600"><Trash2 className="w-5 h-5" /></button>}
        <button onClick={submit} disabled={!!missing} className={primaryCls}>{missing || "שמירה"}</button>
      </div>
    </Sheet>
  );
};
