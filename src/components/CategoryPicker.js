import React, { useState } from "react";
import { Field, categoryColor, inputCls } from "./ui";

const chip = (on) => `flex-shrink-0 min-h-[44px] px-3.5 rounded-full border text-sm font-medium flex items-center gap-2 disabled:opacity-40 ${on ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-slate-300 text-slate-700"}`;

// One tap for a known category, or a free name. `input` holds the text field's handlers.
export const CategoryPicker = ({ chips, value, onChange, input, isTaken = () => false }) => {
  const [custom, setCustom] = useState(false);
  return (
    <>
      <div role="group" aria-label="קטגוריה" className="flex gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 py-1">
        {chips.map((c) => (
          <button key={c} type="button" disabled={isTaken(c)} aria-pressed={!custom && value === c} onClick={() => { onChange(c); setCustom(false); }} className={chip(!custom && value === c)}>
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: categoryColor(c) }} />{c}
          </button>
        ))}
        <button type="button" aria-pressed={custom} onClick={() => { setCustom(true); onChange(""); }} className={chip(custom)}>קטגוריה אחרת</button>
      </div>
      {custom && <Field label="שם הקטגוריה"><input {...input} className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} placeholder="למשל: מסעדות" autoFocus /></Field>}
    </>
  );
};
