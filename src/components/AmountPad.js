import React, { useRef, useState } from "react";
import { Delete } from "lucide-react";
import { cleanAmount, isSum, parseAmount, pressKey } from "../lib/amount";
import { Money } from "./ui";

const KEYS = ["1", "2", "3", "back", "4", "5", "6", "+", "7", "8", "9", "-", ".", "0", "clear"];
const LABELS = { back: "מחיקת ספרה", "+": "ועוד", "-": "פחות", clear: "ניקוי הסכום", ".": "נקודה" };

// The amount at the top and a keypad below it. The keypad saves opening the phone's own
// keyboard; a physical keyboard types straight into the field.
export const AmountPad = ({ label, value, onChange, onEnter, onActive, children, showKeys = true }) => {
  const input = useRef(null);
  const [fresh, setFresh] = useState(value !== "");
  const press = (key) => { onChange(pressKey(value, key, fresh)); setFresh(false); };
  const total = parseAmount(value);
  return (
    <>
      <div className="text-center">
        <div dir="ltr" className="flex items-center justify-center gap-1 text-slate-900">
          <span className="text-2xl font-medium text-slate-500">₪</span>
          <input ref={input} autoFocus aria-label={label} inputMode="none" autoComplete="off" placeholder="0" value={value}
            style={{ width: `${Math.max(1, value.length) + 0.2}ch` }}
            onFocus={(e) => { if (fresh) e.target.select(); onActive?.(); }}
            onChange={(e) => { onChange(cleanAmount(e.target.value)); setFresh(false); }}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onEnter(); } }}
            className={`bg-transparent max-w-[85%] font-bold placeholder:text-slate-300 focus:ring-0 focus:ring-offset-0 ${value.length > 9 ? "text-3xl" : "text-5xl"}`} />
        </div>
        <p className="h-5 text-sm text-slate-600" aria-live="polite">{isSum(value) && total !== null && <>סך הכול <Money value={total} className="font-bold" /></>}</p>
      </div>
      {children}
      {showKeys && (
        <div dir="ltr" className="grid grid-cols-4 gap-1.5">
          {KEYS.map((key) => (
            <button key={key} type="button" aria-label={LABELS[key]} onPointerDown={(e) => e.preventDefault()} onClick={() => press(key)}
              className={`h-12 rounded-xl flex items-center justify-center text-xl font-medium active:bg-indigo-100 ${key === "clear" ? "col-span-2 text-base" : ""} ${/[\d.]/.test(key) ? "bg-slate-100 text-slate-900" : "bg-indigo-50 text-indigo-700"}`}>
              {key === "back" ? <Delete className="w-5 h-5" /> : key === "clear" ? "ניקוי" : key === "-" ? "−" : key}
            </button>
          ))}
        </div>
      )}
    </>
  );
};
