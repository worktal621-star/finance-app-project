import React, { useRef, useState, useSyncExternalStore } from "react";
import { ChevronDown, Download, ShieldCheck, Smartphone, Upload } from "lucide-react";
import { formatMonthLabel, num } from "../lib/finance";
import { buildCSV, download, downloadJSON, fileStamp } from "../lib/files";
import { install, installPrompt } from "../lib/pwa";
import { createBackup, readBackup, readReport, readSafetyCopy } from "../lib/storage";
import { Modal } from "./ui";

export const ERROR_TEXT = {
  unreadable: "הקובץ או הנתונים פגומים ואי אפשר לקרוא אותם.",
  invalid: "המבנה לא מתאים לנתונים של האפליקציה.",
  newer: "הנתונים נשמרו בגרסה חדשה יותר של האפליקציה. רענן את הדף, ואם מופיעה הודעה על גרסה חדשה לחץ על עדכון.",
  mismatch: "ההשוואה בין הנתונים המקוריים לחדשים מצאה הבדל, ולכן ההעברה נעצרה.",
  write: "אין מקום פנוי בדפדפן, או שהשמירה בו חסומה.",
  blocked: "הדפדפן חוסם גישה לנתונים השמורים.",
};
export const errorText = (e) => ERROR_TEXT[e?.code] || "אירעה שגיאה לא צפויה.";

const dateTime = (iso) => (iso ? new Date(iso).toLocaleString("he-IL", { dateStyle: "short", timeStyle: "short" }) : "לא ידוע");

// Shows what is in the file before anything is replaced.
export const RestorePreview = ({ store, takenAt, onConfirm, onClose }) => {
  const months = Object.keys(store.months).sort();
  const items = months.flatMap((ym) => store.months[ym].variableExpenses);
  return (
    <Modal title="שחזור נתונים" onClose={onClose}>
      <ul className="text-sm text-slate-700 space-y-1">
        <li>תאריך הגיבוי: {dateTime(takenAt)}</li>
        <li>חודשים: {months.length}{months.length > 0 && ` (${formatMonthLabel(months[0])} עד ${formatMonthLabel(months[months.length - 1])})`}</li>
        <li>הוצאות משתנות: {items.length}, בסך ₪{items.reduce((s, i) => s + num(i.actual), 0).toLocaleString()}</li>
      </ul>
      <p className="text-sm text-slate-500">הנתונים האלה יחליפו את כל מה ששמור עכשיו. עותק של הנתונים הנוכחיים יישמר במכשיר.</p>
      <div className="flex gap-3 pt-1">
        <button onClick={onClose} className="flex-1 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-500">ביטול</button>
        <button onClick={onConfirm} className="flex-1 py-2.5 bg-indigo-600 rounded-xl text-sm text-white font-medium">שחזר</button>
      </div>
    </Modal>
  );
};

export const RestoreFromFile = ({ onRestore, className, children }) => {
  const input = useRef(null);
  const [picked, setPicked] = useState(null);
  const [error, setError] = useState("");
  const pick = async (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    try {
      setPicked(readBackup(await file.text()));
    } catch (err) {
      setError(`הקובץ לא שוחזר ולא השתנה כלום. ${errorText(err)}`);
    }
  };
  return (
    <>
      <input ref={input} type="file" accept=".json,application/json,text/plain" onChange={pick} className="hidden" aria-label="בחירת קובץ גיבוי" />
      <button onClick={() => input.current.click()} className={className}>{children}</button>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {picked && (
        <RestorePreview store={picked.store} takenAt={picked.exportedAt} onClose={() => setPicked(null)}
          onConfirm={() => { onRestore(picked.store); setPicked(null); }} />
      )}
    </>
  );
};

const MigrationReport = ({ report }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="border border-emerald-100 bg-emerald-50/50 rounded-xl">
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="w-full flex items-center gap-2 px-4 py-3 text-sm text-emerald-700 text-right">
        <ShieldCheck className="w-4 h-4 flex-shrink-0" />
        <span className="flex-1">הנתונים הועברו לגרסה החדשה ללא הבדלים</span>
        <ChevronDown className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <table className="w-full text-xs text-slate-600 border-t border-emerald-100">
          <thead><tr className="text-slate-400">{["חודש", "הוצאות", "יתרה לפני", "יתרה אחרי"].map((h) => <th key={h} className="px-2 py-2 font-medium text-right">{h}</th>)}</tr></thead>
          <tbody>
            {report.months.map((m) => (
              <tr key={m.month} className="border-t border-emerald-100/60">
                <td className="px-2 py-2">{formatMonthLabel(m.month)}</td>
                <td className="px-2 py-2">{m.expenses}</td>
                <td className="px-2 py-2" dir="ltr">₪{m.balanceBefore.toLocaleString()}</td>
                <td className="px-2 py-2" dir="ltr">₪{m.balanceAfter.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

const button = "w-full flex items-center justify-center gap-2 bg-white border border-slate-200 py-3 rounded-2xl text-slate-600 hover:border-indigo-300 hover:text-indigo-600 transition-colors text-sm font-medium";

export const DataPanel = ({ store, onRestore, onReset }) => {
  const [showCopy, setShowCopy] = useState(false);
  const canInstall = useSyncExternalStore(installPrompt.subscribe, installPrompt.get);
  const report = readReport();
  const copy = readSafetyCopy();
  return (
    <div className="space-y-3">
      {canInstall && <button onClick={install} className={button}><Smartphone className="w-4 h-4" /> התקנה במסך הבית</button>}
      <button onClick={() => downloadJSON(`tazrim-backup-${fileStamp()}.json`, createBackup(store))} className={button}>
        <Download className="w-4 h-4" /> גיבוי מלא לקובץ
      </button>
      <RestoreFromFile onRestore={onRestore} className={button}><Upload className="w-4 h-4" /> שחזור מקובץ גיבוי</RestoreFromFile>
      {copy && (
        <button onClick={() => setShowCopy(true)} className={button}>חזרה לנתונים שלפני {copy.reason === "reset" ? "האיפוס" : "השחזור"} ({dateTime(copy.at)})</button>
      )}
      {showCopy && copy && (
        <RestorePreview store={copy.store} takenAt={copy.at} onClose={() => setShowCopy(false)}
          onConfirm={() => { onRestore(copy.store); setShowCopy(false); }} />
      )}
      <button onClick={() => download(`budget-export-${fileStamp()}.csv`, buildCSV(store.months), "text/csv;charset=utf-8")} className={button}>
        <Download className="w-4 h-4" /> ייצוא כל הנתונים ל-CSV
      </button>
      {report && <MigrationReport report={report} />}
      <button onClick={onReset} className="w-full py-3 bg-white border border-slate-200 rounded-2xl text-slate-400 text-xs hover:border-red-300 hover:text-red-400 transition-all">איפוס כל הנתונים</button>
    </div>
  );
};
