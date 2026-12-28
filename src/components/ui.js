import React, { cloneElement, useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { money } from "../lib/finance";

const FOCUSABLE = 'button:not([disabled]), input, select, textarea, a[href], [tabindex]:not([tabindex="-1"])';

// Escape and the phone's back button close the dialog, Tab stays inside it, and focus
// returns to where it was.
function useDialog(onClose) {
  const ref = useRef(null);
  const close = useRef(onClose);
  // Read while rendering: by the time effects run, a field inside may already have focus.
  const [opener] = useState(() => document.activeElement);
  close.current = onClose;
  useEffect(() => {
    const box = ref.current;
    if (!box.contains(opener)) box.focus();
    const onKey = (e) => {
      if (e.key === "Escape") { e.stopPropagation(); close.current(); }
      if (e.key !== "Tab") return;
      const items = [...box.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    const onBack = () => close.current();
    // Deferred so that React's development double-mount does not add and remove an entry.
    const timer = setTimeout(() => {
      window.history.pushState({ dialog: true }, "");
      window.addEventListener("popstate", onBack);
    });
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(timer);
      window.removeEventListener("popstate", onBack);
      if (window.history.state?.dialog) window.history.back();
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      opener?.focus?.({ preventScroll: true });
    };
  }, [opener]);
  return ref;
}

const Dialog = ({ title, onClose, children, sheet }) => {
  const ref = useDialog(onClose);
  const titleId = useId();
  return (
    <div className={`fixed inset-0 bg-slate-900/50 flex justify-center z-50 ${sheet ? "items-end" : "items-center p-4"}`}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} dir="rtl"
        className={`bg-white w-full max-h-full overflow-y-auto focus:ring-0 focus:ring-offset-0 ${sheet ? "max-w-lg rounded-t-3xl pb-safe motion-safe:animate-rise" : "max-w-sm rounded-2xl"}`}>
        <div className="flex items-center justify-between pr-5 pl-2 pt-2">
          <h2 id={titleId} className="font-bold text-slate-900">{title}</h2>
          <button onClick={onClose} aria-label="סגירה" className="w-11 h-11 flex items-center justify-center rounded-full text-slate-500"><X className="w-5 h-5" /></button>
        </div>
        <div className="px-5 pb-5 pt-1 space-y-4">{children}</div>
      </div>
    </div>
  );
};

export const Modal = (props) => <Dialog {...props} />;
export const Sheet = (props) => <Dialog {...props} sheet />;

// The label is tied to its input, so tapping it focuses the field and screen readers read it.
export const Field = ({ label, children }) => {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      {cloneElement(children, { id })}
    </div>
  );
};

export const Money = ({ value, className }) => <bdi dir="ltr" className={className}>{money(value)}</bdi>;

export const Card = ({ title, action, children, className = "" }) => (
  <section className={`bg-white rounded-2xl border border-slate-200/70 ${className}`}>
    {title && (
      <div className="flex items-center justify-between pr-4 pl-2 min-h-[48px]">
        <h2 className="font-bold text-slate-900">{title}</h2>
        {action}
      </div>
    )}
    {children}
  </section>
);

export const LinkButton = ({ children, ...props }) => (
  <button {...props} className="min-h-[44px] px-3 rounded-xl text-sm font-medium text-indigo-700">{children}</button>
);

export const primaryCls = "w-full min-h-[48px] rounded-xl bg-indigo-600 text-white font-bold disabled:bg-slate-200 disabled:text-slate-500";
export const secondaryCls = "w-full min-h-[48px] rounded-xl border border-slate-300 text-slate-700 font-medium";
export const inputCls = "w-full min-h-[44px] bg-white border border-slate-300 rounded-xl px-3 text-base text-slate-900";
export const cellInputCls = "w-24 min-h-[44px] border border-slate-300 rounded-lg px-2 text-base text-left text-slate-900";

export const CATEGORY_COLORS = {
  מזון: "#fbbf24",
  דלק: "#60a5fa",
  בילויים: "#f87171",
  קניות: "#a78bfa",
  בריאות: "#34d399",
  תחבורה: "#fb923c",
  אחר: "#94a3b8",
};
export const categoryColor = (name) => CATEGORY_COLORS[name] || CATEGORY_COLORS["אחר"];

export const Initial = ({ name, color }) => (
  <span aria-hidden="true" className="w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center font-bold text-slate-900" style={{ backgroundColor: `${color || categoryColor(name)}55` }}>
    {String(name || "?").charAt(0)}
  </span>
);

// The indigo area under the header. It carries the one figure a screen is about.
export const Band = ({ children }) => (
  <div className="on-brand bg-indigo-700 text-white rounded-b-3xl"><div className="max-w-lg mx-auto px-5 pt-4 pb-5">{children}</div></div>
);

// A big amount that shrinks before it can overflow a narrow phone.
export const Headline = ({ value, ...props }) => {
  const { length } = money(value);
  return (
    <p {...props} className={`font-bold leading-tight ${length > 10 ? "text-4xl" : length > 7 ? "text-5xl" : "text-6xl"} ${value < 0 ? "text-rose-200" : ""}`}><Money value={value} /></p>
  );
};
export const Page = ({ children }) => <div className="max-w-lg mx-auto px-4 pt-4 space-y-4">{children}</div>;
