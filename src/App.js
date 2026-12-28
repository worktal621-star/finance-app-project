import React, { useState, useEffect, useMemo, useRef } from "react";
import { X } from "lucide-react";
import { calcAutoEstimate, currentBillingMonth, formatMonthLabel, num } from "./lib/finance";
import {
  emptyStore, ensureMonth, isMonthKey, newMonth, putExpense, undoRemoval,
  updateMonth, updateRecurring, withItem, withoutItem,
} from "./lib/store";
import { KEYS, loadStore, readMain, replaceStore, saveChange } from "./lib/storage";
import { AmountSheet } from "./components/AmountSheet";
import { BottomNav } from "./components/BottomNav";
import { DataPanel, errorText } from "./components/DataPanel";
import { ExpenseSheet } from "./components/ExpenseSheet";
import { MonthHeader, TitleHeader } from "./components/MonthHeader";
import { ErrorBoundary, RecoveryScreen } from "./components/Recovery";
import { Field, Modal, inputCls, primaryCls, secondaryCls } from "./components/ui";
import { BudgetScreen } from "./screens/BudgetScreen";
import { ExpensesScreen } from "./screens/ExpensesScreen";
import { HomeScreen } from "./screens/HomeScreen";
import { InsightsScreen } from "./screens/InsightsScreen";

// Without preventDefault the same key press would also activate the button that gets focus back.
const onEnter = (e, action) => { if (e.key === "Enter") { e.preventDefault(); action(); } };

const newId = () => Date.now() + Math.random();

// Opens the stored data and makes sure the current month exists.
function openStore() {
  const loaded = loadStore();
  if (loaded.error) return loaded;
  const withCurrent = (s) => ensureMonth(s, currentBillingMonth());
  try {
    return { store: saveChange(withCurrent, loaded.store) };
  } catch (e) {
    return { store: withCurrent(loaded.store), saveError: errorText(e) };
  }
}

export default function App() {
  const [opened, setOpened] = useState(openStore);
  const [notice, setNotice] = useState("");
  const restore = (store) => {
    try { replaceStore(store, "restore"); setOpened(openStore()); } catch (e) { setNotice(`השחזור לא נשמר. ${errorText(e)}`); }
  };
  return (
    <ErrorBoundary>
      {opened.error
        ? <RecoveryScreen error={opened.error} raw={opened.raw} onRestore={restore} notice={notice} />
        : <BudgetApp initialStore={opened.store} initialError={opened.saveError} />}
    </ErrorBoundary>
  );
}

function BudgetApp({ initialStore, initialError }) {
  const [store, setStore] = useState(initialStore);
  const storeRef = useRef(initialStore);
  const show = (next) => { storeRef.current = next; setStore(next); };
  const [saveError, setSaveError] = useState(initialError || "");
  const [toast, setToast] = useState(null); // { text, undo?, undoLabel? }
  const [currentMonth, setCurrentMonth] = useState(() => currentBillingMonth());
  const [activeMonth, setActiveMonth_] = useState(currentMonth);
  const [activeTab, setActiveTab_] = useState("home");
  const setActiveTab = (tab) => { setActiveTab_(tab); window.scrollTo(0, 0); };

  // The only way to change data. Returns false, with the screen unchanged, if saving failed.
  const save = (change) => {
    try {
      show(saveChange(change, storeRef.current));
      setSaveError("");
      return true;
    } catch (e) {
      setSaveError(`השינוי לא נשמר. ${errorText(e)}`);
      return false;
    }
  };

  // Another tab saved: show its data here too.
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== KEYS.main) return;
      const latest = readMain();
      if (latest) show(latest);
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Ask the browser not to clear the data when the device is low on space.
  useEffect(() => { navigator.storage?.persist?.().catch(() => {}); }, []);

  // The app may stay open across the 10th: move to the new month instead of recording into the old one.
  useEffect(() => {
    const check = () => {
      const now = currentBillingMonth();
      if (now === currentMonth) return;
      save((s) => ensureMonth(s, now));
      setCurrentMonth(now);
      if (activeMonth === currentMonth) {
        setActiveMonth(now);
        setToast({ text: `התחיל חודש חדש: ${formatMonthLabel(now)}` });
      }
    };
    const timer = setInterval(check, 30000);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  });

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(timer);
  }, [toast]);

  const isPastMonth = activeMonth < currentMonth;

  const monthData = store.months[activeMonth] || newMonth(store);
  const { salary, fixedExpenses, variableExpenses, savingGoal, categories } = monthData;

  const saveMonth = (change) => save((s) => updateMonth(s, activeMonth, change));
  const saveRecurring = (change) => save((s) => updateRecurring(s, activeMonth, change, currentMonth));

  // Delete with undo.
  const remove = (change, field, id, name) => {
    let before, after;
    if (!save((s) => { before = s; after = change(s); return after; })) return;
    setToast({ text: `"${name}" נמחק`, undo: () => save(undoRemoval(before, after, field, id)), undoLabel: "ביטול מחיקה" });
  };

  const totalFixed = fixedExpenses.reduce((s, i) => s + num(i.amount), 0);
  const totalVariable = variableExpenses.reduce((s, i) => s + num(i.estimated), 0);
  const totalExpenses = totalFixed + totalVariable;
  const salaryNum = num(salary);

  const actualTotal = useMemo(() => variableExpenses.reduce((s, i) => s + num(i.actual), 0), [variableExpenses]);
  const remainingActual = salaryNum - (totalFixed + actualTotal);
  const remainingAfterExpenses = salaryNum - totalExpenses;
  const remainingAfterGoal = remainingActual - num(savingGoal);
  const savingsPct = salaryNum > 0 ? ((num(savingGoal) / salaryNum) * 100).toFixed(1) : "0";
  const savingGoalPct = num(savingGoal) > 0 ? Math.max(0, Math.min(100, (remainingActual / num(savingGoal)) * 100)) : 0;
  const actualPct = salaryNum > 0 ? Math.min(100, ((totalFixed + actualTotal) / salaryNum) * 100) : 0;

  const sortedMonths = Object.keys(store.months).sort().reverse();

  const addNewMonth = (ym) => {
    if (!isMonthKey(ym)) return false;
    if (store.months[ym]) { setActiveMonth(ym); return true; }
    const templateVars = variableExpenses.map((item) => {
      const auto = calcAutoEstimate(item, store.months, ym);
      return { id: Date.now() + Math.random(), category: item.category, estimated: auto > 0 ? auto : item.estimated, actual: 0, estimatedManual: false, description: "", date: new Date().toISOString() };
    });
    const saved = save((s) => (s.months[ym] ? s : updateMonth(s, ym, () => ({ variableExpenses: templateVars }))));
    if (saved) setActiveMonth(ym);
    return saved;
  };

  // salary and saving goal: "salary" | "goal" | null
  const [amountSheet, setAmountSheet] = useState(null);
  const saveSalary = (value) => saveRecurring(() => ({ salary: value }));
  const saveGoal = (value) => saveMonth(() => ({ savingGoal: value }));

  // A half-typed salary or goal belongs to the month it was opened in.
  function setActiveMonth(ym) {
    setAmountSheet(null);
    setActiveMonth_(ym);
  }

  // add fixed
  const [addFixedModal, setAddFixedModal] = useState(false);
  const [addFixedForm, setAddFixedForm] = useState({ category: "", amount: "" });
  const openAddFixed = () => { setAddFixedForm({ category: "", amount: "" }); setAddFixedModal(true); };
  const commitAddFixed = () => {
    if (!addFixedForm.category.trim() || !addFixedForm.amount) return;
    const item = { id: newId(), category: addFixedForm.category.trim(), amount: parseFloat(addFixedForm.amount) || 0 };
    if (saveRecurring((m) => ({ fixedExpenses: [...(m.fixedExpenses || []), item] }))) setAddFixedModal(false);
  };

  // Expense sheet: null, or { item?, month }. The month is fixed when the sheet opens.
  const [expenseSheet, setExpenseSheet] = useState(null);
  const openAdd = () => setExpenseSheet({ month: activeMonth });
  const openExpense = (item) => setExpenseSheet({ item, month: activeMonth });
  const saveExpense = (fields, month) => {
    const { item: old, month: from } = expenseSheet;
    const item = old ? { ...old, ...fields } : {
      id: newId(),
      estimated: calcAutoEstimate({ category: fields.category, estimatedManual: false }, store.months, month) ?? 0,
      estimatedManual: false,
      date: new Date().toISOString(),
      ...fields,
    };
    let undo;
    const saved = save((s) => {
      const list = s.months[from]?.variableExpenses || [];
      const index = list.findIndex((i) => i.id === item.id);
      const before = list[index];
      undo = before
        ? (now) => putExpense(now, before, from, month, index)
        : (now) => updateMonth(now, month, (m) => ({ variableExpenses: withoutItem(m.variableExpenses, item.id) }));
      return putExpense(s, item, month, from);
    });
    if (saved) {
      setToast({ text: month === activeMonth ? "ההוצאה נשמרה" : `ההוצאה נשמרה ב${formatMonthLabel(month)}`, undo: () => save(undo), undoLabel: "ביטול" });
    }
    return saved;
  };

  const editFixed = (u) => saveRecurring((m) => ({ fixedExpenses: withItem(m.fixedExpenses || [], u) }));
  const deleteFixed = (item) => remove(
    (s) => updateRecurring(s, activeMonth, (m) => ({ fixedExpenses: withoutItem(m.fixedExpenses || [], item.id) }), currentMonth),
    "fixedExpenses", item.id, item.category);
  const deleteVariable = (item) => remove(
    (s) => updateMonth(s, expenseSheet.month, (m) => ({ variableExpenses: withoutItem(m.variableExpenses, item.id) })),
    "variableExpenses", item.id, item.description || item.category);

  // budget categories
  const [catModal, setCatModal] = useState(false);
  const [catForm, setCatForm] = useState({ name: "", budget: "" });
  const openAddCat = () => { setCatForm({ name: "", budget: "" }); setCatModal(true); };
  const commitAddCat = () => {
    if (!catForm.name.trim() || !catForm.budget) return;
    const item = { id: newId(), name: catForm.name.trim(), budget: parseFloat(catForm.budget) || 0, spent: 0 };
    if (saveMonth((m) => ({ categories: [...m.categories, item] }))) setCatModal(false);
  };
  const editCat = (u) => saveMonth((m) => ({ categories: withItem(m.categories, u) }));
  const deleteCat = (cat) => remove(
    (s) => updateMonth(s, activeMonth, (m) => ({ categories: withoutItem(m.categories, cat.id) })),
    "categories", cat.id, cat.name);

  // new month modal
  const [newMonthModal, setNewMonthModal] = useState(false);
  const [newMonthVal, setNewMonthVal] = useState(currentMonth);

  // restore and reset: both keep a safety copy of what they replace
  const replaceAll = (next, reason, text) => {
    try {
      show(replaceStore(ensureMonth(next, currentMonth), reason));
      setSaveError("");
      setActiveMonth(currentMonth);
      setToast({ text });
    } catch (e) {
      setSaveError(`הפעולה לא בוצעה. ${errorText(e)}`);
    }
  };
  const handleRestore = (next) => replaceAll(next, "restore", "הנתונים שוחזרו");
  const handleReset = () => {
    if (window.confirm("למחוק את כל הנתונים ולהתחיל מחדש? עותק של הנתונים הנוכחיים יישאר במכשיר, ואפשר יהיה לחזור אליו ממסך ההגדרות.")) {
      replaceAll(emptyStore(), "reset", "הנתונים אופסו");
    }
  };

  const totals = { salaryNum, totalFixed, actualTotal, remainingActual, savingGoal, variableExpenses };
  const modalButtons = (onCancel, onConfirm, label, disabled) => (
    <div className="flex gap-3 pt-1">
      <button onClick={onCancel} className={secondaryCls}>ביטול</button>
      <button onClick={onConfirm} disabled={disabled} className={primaryCls}>{label}</button>
    </div>
  );

  return (
    <div className="min-h-screen pb-28" dir="rtl">
      {activeTab === "settings"
        ? <TitleHeader title="הגדרות וגיבוי" onBack={() => setActiveTab("home")} />
        : <MonthHeader months={sortedMonths} activeMonth={activeMonth} currentMonth={currentMonth} onChange={setActiveMonth} onSettings={() => setActiveTab("settings")} />}

      <main>
        {activeTab === "home" ? (
          <HomeScreen
            {...totals} categories={categories} actualPct={actualPct}
            remainingAfterExpenses={remainingAfterExpenses} remainingAfterGoal={remainingAfterGoal}
            savingGoalPct={savingGoalPct} savingsPct={savingsPct}
            onSalary={() => setAmountSheet("salary")} onGoal={() => setAmountSheet("goal")}
            onOpenExpense={openExpense} onAdd={openAdd} setActiveTab={setActiveTab}
          />
        ) : (
          <div className="max-w-lg mx-auto px-4 pt-4">
            {activeTab === "budget" && (
              <BudgetScreen
                activeMonth={activeMonth} isPastMonth={isPastMonth}
                categories={categories} fixedExpenses={fixedExpenses}
                editCat={editCat} deleteCat={deleteCat} openAddCat={openAddCat}
                editFixed={editFixed} deleteFixed={deleteFixed} openAddFixed={openAddFixed}
                totalFixed={totalFixed} salaryNum={salaryNum}
              />
            )}
            {activeTab === "expenses" && (
              <ExpensesScreen variableExpenses={variableExpenses} actualTotal={actualTotal} onOpen={openExpense} onAdd={openAdd} />
            )}
            {activeTab === "insights" && (
              <InsightsScreen
                {...totals} store={store} activeMonth={activeMonth} setActiveMonth={setActiveMonth}
                currentMonth={currentMonth} sortedMonths={sortedMonths}
                onAddMonth={() => { setNewMonthVal(currentMonth); setNewMonthModal(true); }}
              />
            )}
            {activeTab === "settings" && <DataPanel store={store} onRestore={handleRestore} onReset={handleReset} />}
          </div>
        )}
      </main>

      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} onAdd={openAdd} />

      {saveError && (
        <div role="alert" className="fixed top-0 inset-x-0 z-[60] bg-red-600 text-white text-sm">
          <div className="max-w-lg mx-auto px-5 py-3 flex items-center gap-3">
            <span className="flex-1">{saveError}</span>
            <button onClick={() => setSaveError("")} aria-label="סגירת ההודעה" className="w-11 h-11 flex items-center justify-center"><X className="w-4 h-4" /></button>
          </div>
        </div>
      )}
      {toast && (
        <div role="status" className="fixed bottom-24 inset-x-0 z-40 px-4 pointer-events-none">
          <div className="max-w-lg mx-auto bg-slate-800 text-white text-sm rounded-2xl shadow-lg px-4 py-2 flex items-center gap-3 pointer-events-auto">
            <span className="flex-1 truncate">{toast.text}</span>
            {toast.undo && <button onClick={() => { if (toast.undo()) setToast(null); }} className="font-bold text-indigo-200 px-3 min-h-[44px]">{toast.undoLabel}</button>}
          </div>
        </div>
      )}

      {/* Modals */}
      {addFixedModal && (
        <Modal title="הוספת הוצאה קבועה" onClose={() => setAddFixedModal(false)}>
          <Field label="שם הקטגוריה"><input className={inputCls} value={addFixedForm.category} onChange={(e) => setAddFixedForm({ ...addFixedForm, category: e.target.value })} onKeyDown={(e) => onEnter(e, commitAddFixed)} placeholder="למשל: שכירות" autoFocus /></Field>
          <Field label="סכום חודשי (₪)"><input className={inputCls} type="number" inputMode="decimal" value={addFixedForm.amount} onChange={(e) => setAddFixedForm({ ...addFixedForm, amount: e.target.value })} onKeyDown={(e) => onEnter(e, commitAddFixed)} placeholder="0" /></Field>
          {modalButtons(() => setAddFixedModal(false), commitAddFixed, "הוספה", !addFixedForm.category.trim() || !addFixedForm.amount)}
        </Modal>
      )}

      {expenseSheet && (
        <ExpenseSheet item={expenseSheet.item} month={expenseSheet.month} months={store.months}
          onSave={saveExpense} onDelete={deleteVariable} onClose={() => setExpenseSheet(null)} />
      )}
      {amountSheet === "salary" && (
        <AmountSheet title="משכורת חודשית" value={salary} onSave={saveSalary} onClose={() => setAmountSheet(null)}
          hint={isPastMonth ? "השינוי יחול רק על החודש הזה" : "השינוי יחול מהחודש הזה והלאה"} />
      )}
      {amountSheet === "goal" && (
        <AmountSheet title="יעד חיסכון חודשי" value={savingGoal} onSave={saveGoal} onClose={() => setAmountSheet(null)}
          hint={`היעד נקבע לכל חודש בנפרד: ${formatMonthLabel(activeMonth)}`} />
      )}

      {catModal && (
        <Modal title="קטגוריית תקציב חדשה" onClose={() => setCatModal(false)}>
          <Field label="שם הקטגוריה"><input className={inputCls} value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} onKeyDown={(e) => onEnter(e, commitAddCat)} placeholder="למשל: בגדים" autoFocus /></Field>
          <Field label="תקציב חודשי (₪)"><input className={inputCls} type="number" inputMode="decimal" value={catForm.budget} onChange={(e) => setCatForm({ ...catForm, budget: e.target.value })} onKeyDown={(e) => onEnter(e, commitAddCat)} placeholder="0" /></Field>
          {modalButtons(() => setCatModal(false), commitAddCat, "הוספה", !catForm.name.trim() || !catForm.budget)}
        </Modal>
      )}

      {newMonthModal && (
        <Modal title="הוספת חודש" onClose={() => setNewMonthModal(false)}>
          <Field label="בחר חודש"><input className={inputCls} type="month" value={newMonthVal} onChange={(e) => setNewMonthVal(e.target.value)} /></Field>
          <p className="text-sm text-slate-600">הוצאות קבועות יועתקו אוטומטית לחודש החדש.</p>
          {modalButtons(() => setNewMonthModal(false), () => { if (addNewMonth(newMonthVal)) setNewMonthModal(false); }, "צור חודש", !isMonthKey(newMonthVal))}
        </Modal>
      )}
    </div>
  );
}
