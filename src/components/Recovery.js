import React from "react";
import { downloadJSON, fileStamp } from "../lib/files";
import { KEYS, readLastGood } from "../lib/storage";
import { ERROR_TEXT, RestoreFromFile } from "./DataPanel";

const button = "w-full py-3 bg-white border border-slate-200 rounded-2xl text-slate-700 text-sm font-medium";

const Screen = ({ title, children }) => (
  <div className="min-h-screen bg-slate-50 font-sans" dir="rtl">
    <div role="alert" className="max-w-lg mx-auto px-5 py-10 space-y-4">
      <h1 className="text-xl font-bold text-slate-900">{title}</h1>
      {children}
    </div>
  </div>
);

// Shown instead of the app when stored data cannot be opened. Nothing is overwritten
// unless the person picks a restore, and then the old data is kept as a safety copy.
export const RecoveryScreen = ({ error, raw, onRestore, notice }) => {
  const canRestore = error === "unreadable" || error === "invalid";
  const lastGood = canRestore ? readLastGood() : null;
  return (
    <Screen title="לא הצלחתי לפתוח את הנתונים">
      <p className="text-sm text-slate-600">{ERROR_TEXT[error]}</p>
      <p className="text-sm text-slate-600">הנתונים השמורים לא נמחקו ולא השתנו. כדאי להוריד עותק שלהם לפני כל דבר אחר.</p>
      {notice && <p className="text-sm text-red-600">{notice}</p>}
      {raw && <button onClick={() => downloadJSON(`tazrim-raw-${fileStamp()}.json`, raw)} className={button}>הורדת הנתונים כמו שהם</button>}
      <button onClick={() => window.location.reload()} className={button}>ניסיון נוסף</button>
      {lastGood && <button onClick={() => onRestore(lastGood)} className={button}>חזרה לעותק התקין האחרון במכשיר</button>}
      {canRestore && <RestoreFromFile onRestore={onRestore} className={button}>שחזור מקובץ גיבוי</RestoreFromFile>}
    </Screen>
  );
};

export class ErrorBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    let raw = null;
    try { raw = localStorage.getItem(KEYS.main) ?? localStorage.getItem(KEYS.v2); } catch { /* nothing to offer */ }
    return (
      <Screen title="משהו השתבש בתצוגה">
        <p className="text-sm text-slate-600">הנתונים השמורים לא נמחקו. אפשר להוריד עותק שלהם ולרענן את הדף.</p>
        {raw && <button onClick={() => downloadJSON(`tazrim-raw-${fileStamp()}.json`, raw)} className={button}>הורדת הנתונים כמו שהם</button>}
        <button onClick={() => window.location.reload()} className={button}>רענון</button>
      </Screen>
    );
  }
}
