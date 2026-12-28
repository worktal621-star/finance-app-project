import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import { parseAmount } from "../lib/amount";
import { monthlyAverage, sameCategory, spentOn } from "../lib/budget";
import { num, suggestedCategories } from "../lib/finance";
import { AmountPad } from "./AmountPad";
import { CategoryPicker } from "./CategoryPicker";
import { Field, Money, Sheet, inputCls, primaryCls } from "./ui";

const Actions = ({ missing, onSubmit, onDelete, deleteLabel }) => (
  <div className="flex gap-3 sticky bottom-0 bg-white pt-1 pb-2 -mb-2">
    {onDelete && <button onClick={onDelete} aria-label={deleteLabel} className="w-12 h-12 flex-shrink-0 flex items-center justify-center rounded-xl border border-slate-300 text-red-600"><Trash2 className="w-5 h-5" /></button>}
    <button onClick={onSubmit} disabled={!!missing} className={primaryCls}>{missing || "שמירה"}</button>
  </div>
);

const textInput = (setTyping, submit) => ({
  onFocus: () => setTyping(true),
  onKeyDown: (e) => { if (e.key === "Enter") { e.preventDefault(); submit(); } },
});

// A monthly fixed expense.
export const FixedSheet = ({ item, hint, onSave, onDelete, onClose }) => {
  const [amount, setAmount] = useState(item ? String(num(item.amount)) : "");
  const [name, setName] = useState(item?.category || "");
  const [typing, setTyping] = useState(false);
  const value = parseAmount(amount);
  const missing = value === null ? "הקלד סכום" : !name.trim() ? "הקלד שם" : "";
  const submit = () => { if (!missing && onSave({ category: name.trim(), amount: value })) onClose(); };
  return (
    <Sheet title={item ? "עריכת הוצאה קבועה" : "הוצאה קבועה חדשה"} onClose={onClose}>
      <AmountPad label="סכום חודשי" value={amount} onChange={setAmount} onEnter={submit} onActive={() => setTyping(false)} showKeys={!typing}>
        <Field label="שם"><input {...textInput(setTyping, submit)} className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="למשל: שכירות" /></Field>
      </AmountPad>
      <p className="text-sm text-slate-600">{hint}</p>
      <Actions missing={missing} onSubmit={submit} deleteLabel="מחיקת ההוצאה הקבועה" onDelete={item && (() => { onDelete(item); onClose(); })} />
    </Sheet>
  );
};

// A spending limit for one expense category.
export const LimitSheet = ({ item, limits, months, month, onSave, onDelete, onShowExpenses, onClose }) => {
  const [amount, setAmount] = useState(item ? String(num(item.budget)) : "");
  const [name, setName] = useState(item?.name || "");
  const [typing, setTyping] = useState(false);
  const isTaken = (c) => limits.some((l) => l.id !== item?.id && sameCategory(l.name, c));
  const [chips] = useState(() => {
    const list = suggestedCategories(months);
    const free = list.filter((c) => c !== item?.name && !isTaken(c));
    return [...(item ? [item.name] : []), ...free, ...list.filter(isTaken)];
  });
  const value = parseAmount(amount);
  const missing = !name.trim() ? "בחר קטגוריה" : isTaken(name) ? "כבר יש תקרה לקטגוריה הזאת" : value === null || value <= 0 ? "הקלד תקרה" : "";
  const submit = () => { if (!missing && onSave({ name: name.trim(), budget: value })) onClose(); };

  const expenses = months[month]?.variableExpenses || [];
  const spent = spentOn(expenses, name);
  const average = name.trim() ? monthlyAverage(months, name, month) : 0;
  const keepsManual = item?.manual && sameCategory(name, item.name);
  return (
    <Sheet title={item ? "עריכת תקרה" : "תקרה חדשה"} onClose={onClose}>
      <AmountPad label="תקרה חודשית" value={amount} onChange={setAmount} onEnter={submit} onActive={() => setTyping(false)} showKeys={!typing}>
        <CategoryPicker chips={chips} value={name} onChange={setName} input={textInput(setTyping, submit)} isTaken={isTaken} />
        <p className="text-sm text-slate-600 min-h-[20px]">
          {!name.trim() ? "איזו קטגוריה מההוצאות להגביל?"
            : keepsManual ? <>אין החודש הוצאות בשם "{item.name}", ולכן מוצג הסכום שהוזן ידנית: <Money value={item.used} />. בחירה בקטגוריה מההוצאות תחשב אותו לבד.</>
            : <>הוצאת החודש <Money value={spent} className="font-bold text-slate-900" />{average > 0 && <>, ובממוצע <Money value={average} className="font-bold text-slate-900" /> בחודש</>}</>}
        </p>
      </AmountPad>
      {item && !keepsManual && expenses.some((e) => sameCategory(e.category, item.name)) && (
        <button onClick={() => onShowExpenses(item.name)} className="w-full min-h-[44px] text-sm font-medium text-indigo-700">לתנועות של {item.name}</button>
      )}
      <Actions missing={missing} onSubmit={submit} deleteLabel="מחיקת התקרה" onDelete={item && (() => { onDelete(item); onClose(); })} />
    </Sheet>
  );
};
