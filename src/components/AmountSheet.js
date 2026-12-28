import React, { useState } from "react";
import { parseAmount } from "../lib/amount";
import { AmountPad } from "./AmountPad";
import { Sheet, primaryCls } from "./ui";

// One amount to set, such as the salary or the saving goal. An empty amount removes it.
export const AmountSheet = ({ title, hint, value, onSave, onClose }) => {
  const [text, setText] = useState(value ? String(value) : "");
  const submit = () => { if (onSave(parseAmount(text) || "")) onClose(); };
  return (
    <Sheet title={title} onClose={onClose}>
      <AmountPad label={title} value={text} onChange={setText} onEnter={submit}>
        <p className="text-sm text-slate-600 text-center">{hint}</p>
      </AmountPad>
      <button onClick={submit} className={primaryCls}>שמירה</button>
    </Sheet>
  );
};
