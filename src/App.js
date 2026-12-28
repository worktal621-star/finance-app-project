import React, { useState, useEffect, useMemo, useRef } from "react";
import { X, ChevronDown } from "lucide-react";
import { SYSTEM_CATEGORIES, calcAutoEstimate, currentBillingMonth, formatMonthLabel, num } from "./lib/finance";
import {
  emptyStore, ensureMonth, isMonthKey, newMonth, undoRemoval,
  updateMonth, updateRecurring, withItem, withoutItem,
} from "./lib/store";
import { KEYS, loadStore, readMain, replaceStore, saveChange } from "./lib/storage";
import { BottomNav } from "./components/BottomNav";
import { errorText } from "./components/DataPanel";
import { ErrorBoundary, RecoveryScreen } from "./components/Recovery";
import { Field, Modal, inputCls } from "./components/ui";
import { BudgetScreen } from "./screens/BudgetScreen";
import { ExpensesScreen } from "./screens/ExpensesScreen";
import { HistoryScreen } from "./screens/HistoryScreen";
import { HomeScreen } from "./screens/HomeScreen";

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
  const [toast, setToast] = useState(null); // { text, undo? }
  const [currentMonth, setCurrentMonth] = useState(() => currentBillingMonth());
  const [activeMonth, setActiveMonth_] = useState(currentMonth);
  const [activeTab, setActiveTab] = useState("home");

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

  const isCurrentMonth = activeMonth === currentMonth;
  const isPastMonth = activeMonth < currentMonth;

  const monthData = store.months[activeMonth] || newMonth(store);
  const { salary, fixedExpenses, variableExpenses, savingGoal, categories } = monthData;

  const saveMonth = (change) => save((s) => updateMonth(s, activeMonth, change));
  const saveRecurring = (change) => save((s) => updateRecurring(s, activeMonth, change, currentMonth));

  // Delete with undo.
  const remove = (change, field, id, name) => {
    let before, after;
    if (!save((s) => { before = s; after = change(s); return after; })) return;
    setToast({ text: `"${name}" נמחק`, undo: () => save(undoRemoval(before, after, field, id)) });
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

  // salary
  const [editingSalary, setEditingSalary] = useState(false);
  const [salaryDraft, setSalaryDraft] = useState("");
  const openSalaryEdit = () => { setSalaryDraft(salary); setEditingSalary(true); };
  const commitSalary = () => { const value = parseFloat(salaryDraft) || ""; if (saveRecurring(() => ({ salary: value }))) setEditingSalary(false); };

  // saving goal
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState("");
  const openGoalEdit = () => { setGoalDraft(savingGoal); setEditingGoal(true); };
  const commitGoal = () => { const value = parseFloat(goalDraft) || ""; if (saveMonth(() => ({ savingGoal: value }))) setEditingGoal(false); };

  // A half-typed salary or goal belongs to the month it was opened in.
  function setActiveMonth(ym) {
    setEditingSalary(false);
    setEditingGoal(false);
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

  // add variable
  const [addVarModal, setAddVarModal] = useState(false);
  const [addVarForm, setAddVarForm] = useState({ category: "", actual: "", description: "" });
  const openAddVar = () => { setAddVarForm({ category: "", actual: "", description: "" }); setAddVarModal(true); };
  const commitAddVar = () => {
    if (!addVarForm.category.trim()) return;
    const auto = calcAutoEstimate({ category: addVarForm.category, estimatedManual: false }, store.months, activeMonth);
    const item = {
      id: newId(),
      category: addVarForm.category.trim(),
      estimated: auto ?? 0,
      actual: parseFloat(addVarForm.actual) || 0,
      estimatedManual: false,
      description: addVarForm.description || "",
      date: new Date().toISOString(),
    };
    if (saveMonth((m) => ({ variableExpenses: [...m.variableExpenses, item] }))) setAddVarModal(false);
  };

  const editFixed = (u) => saveRecurring((m) => ({ fixedExpenses: withItem(m.fixedExpenses || [], u) }));
  const deleteFixed = (item) => remove(
    (s) => updateRecurring(s, activeMonth, (m) => ({ fixedExpenses: withoutItem(m.fixedExpenses || [], item.id) }), currentMonth),
    "fixedExpenses", item.id, item.category);
  const editVariable = (u) => saveMonth((m) => ({ variableExpenses: withItem(m.variableExpenses, u) }));
  const deleteVariable = (item) => remove(
    (s) => updateMonth(s, activeMonth, (m) => ({ variableExpenses: withoutItem(m.variableExpenses, item.id) })),
    "variableExpenses", item.id, item.description || item.category);
  const addExpenseToVariable = (id, amount) =>
    saveMonth((m) => ({ variableExpenses: m.variableExpenses.map((i) => (i.id === id ? { ...i, actual: num(i.actual) + amount } : i)) }));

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
    if (window.confirm("למחוק את כל הנתונים ולהתחיל מחדש? עותק של הנתונים הנוכחיים יישאר במכשיר, ואפשר יהיה לחזור אליו ממסך ההיסטוריה.")) {
      replaceAll(emptyStore(), "reset", "הנתונים אופסו");
    }
  };

  const sharedProps = {
    activeMonth, currentMonth, isCurrentMonth, isPastMonth,
    salaryNum, totalFixed, actualTotal, remainingActual, actualPct,
    remainingAfterExpenses, remainingAfterGoal,
    savingGoal, savingGoalPct, savingsPct,
    categories, variableExpenses, fixedExpenses,
    store,
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-24" dir="rtl">
      <header className="bg-white border-b border-slate-100 shadow-sm sticky top-0 z-30">
        <div className="max-w-lg mx-auto px-5 py-3.5 flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-slate-900">תזרים מזומנים</h1>
            <p className="text-[11px] text-slate-400">{formatMonthLabel(activeMonth)}{!isCurrentMonth && " · היסטוריה"}</p>
          </div>
          <div className="relative">
            <select value={activeMonth} onChange={(e) => setActiveMonth(e.target.value)} className="appearance-none bg-slate-50 border border-slate-200 text-slate-600 text-xs font-medium rounded-xl pr-2.5 pl-6 py-1.5 focus:outline-none cursor-pointer">
              {sortedMonths.map((ym) => (<option key={ym} value={ym}>{formatMonthLabel(ym)}{ym === currentMonth ? " ●" : ""}</option>))}
            </select>
            <ChevronDown className="absolute left-1.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </header>

      <main className="max-w-lg mx-auto px-4 pt-5">
        {activeTab === "home" && (
          <HomeScreen
            {...sharedProps}
            editingSalary={editingSalary} salaryDraft={salaryDraft} setSalaryDraft={setSalaryDraft}
            openSalaryEdit={openSalaryEdit} commitSalary={commitSalary} setEditingSalary={setEditingSalary}
            editingGoal={editingGoal} goalDraft={goalDraft} setGoalDraft={setGoalDraft}
            openGoalEdit={openGoalEdit} commitGoal={commitGoal} setEditingGoal={setEditingGoal}
            setActiveTab={setActiveTab}
          />
        )}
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
          <ExpensesScreen
            variableExpenses={variableExpenses} editVariable={editVariable}
            deleteVariable={deleteVariable} addExpenseToVariable={addExpenseToVariable}
            openAddVar={openAddVar} activeMonth={activeMonth}
          />
        )}
        {activeTab === "history" && (
          <HistoryScreen
            store={store} activeMonth={activeMonth} setActiveMonth={setActiveMonth}
            currentMonth={currentMonth} sortedMonths={sortedMonths}
            setNewMonthModal={setNewMonthModal} setNewMonthVal={setNewMonthVal}
            handleReset={handleReset} handleRestore={handleRestore}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />

      {saveError && (
        <div role="alert" className="fixed top-0 inset-x-0 z-[60] bg-red-600 text-white text-sm">
          <div className="max-w-lg mx-auto px-5 py-3 flex items-center gap-3">
            <span className="flex-1">{saveError}</span>
            <button onClick={() => setSaveError("")} aria-label="סגירת ההודעה" className="p-2"><X className="w-4 h-4" /></button>
          </div>
        </div>
      )}
      {toast && (
        <div role="status" className="fixed bottom-20 inset-x-0 z-40 px-4 pointer-events-none">
          <div className="max-w-lg mx-auto bg-slate-800 text-white text-sm rounded-2xl shadow-lg px-4 py-2 flex items-center gap-3 pointer-events-auto">
            <span className="flex-1 truncate">{toast.text}</span>
            {toast.undo && <button onClick={() => { if (toast.undo()) setToast(null); }} className="font-bold text-indigo-200 px-3 py-2">ביטול מחיקה</button>}
          </div>
        </div>
      )}

      {/* Modals */}
      {addFixedModal && (
        <Modal title="הוספת הוצאה קבועה" onClose={() => setAddFixedModal(false)}>
          <Field label="שם הקטגוריה"><input className={inputCls} value={addFixedForm.category} onChange={(e) => setAddFixedForm({ ...addFixedForm, category: e.target.value })} onKeyDown={(e) => e.key === "Enter" && commitAddFixed()} placeholder="למשל: שכירות" autoFocus /></Field>
          <Field label="סכום חודשי (₪)"><input className={inputCls} type="number" value={addFixedForm.amount} onChange={(e) => setAddFixedForm({ ...addFixedForm, amount: e.target.value })} onKeyDown={(e) => e.key === "Enter" && commitAddFixed()} placeholder="0" /></Field>
          <div className="flex gap-3 pt-1">
            <button onClick={() => setAddFixedModal(false)} className="flex-1 py-2 border border-slate-200 rounded-xl text-sm text-slate-500 hover:bg-slate-50">ביטול</button>
            <button onClick={commitAddFixed} className="flex-1 py-2 bg-indigo-600 rounded-xl text-sm text-white font-medium hover:bg-indigo-700">הוסף</button>
          </div>
        </Modal>
      )}

      {addVarModal && (
        <Modal title="הוספת הוצאה משתנה" onClose={() => setAddVarModal(false)}>
          <Field label="שם הקטגוריה">
            <input className={inputCls} value={addVarForm.category} onChange={(e) => setAddVarForm({ ...addVarForm, category: e.target.value })} placeholder="למשל: מסעדות" autoFocus />
          </Field>
          <div className="flex flex-wrap gap-1.5">
            {SYSTEM_CATEGORIES.map((sc) => (
              <button key={sc} onClick={() => setAddVarForm((f) => ({ ...f, category: sc }))}
                className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${addVarForm.category === sc ? "bg-indigo-600 text-white border-indigo-600" : "bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-300 hover:text-indigo-600"}`}>
                {sc}
              </button>
            ))}
          </div>
          <Field label="תיאור (אופציונלי)">
            <input className={inputCls} value={addVarForm.description} onChange={(e) => setAddVarForm({ ...addVarForm, description: e.target.value })} placeholder="למשל: קניות בסופר" />
          </Field>
          <Field label="סכום (₪)">
            <input className={inputCls} type="number" value={addVarForm.actual} onChange={(e) => setAddVarForm({ ...addVarForm, actual: e.target.value })} placeholder="0" />
          </Field>
          <div className="flex gap-3 pt-1">
            <button onClick={() => setAddVarModal(false)} className="flex-1 py-2 border border-slate-200 rounded-xl text-sm text-slate-500 hover:bg-slate-50">ביטול</button>
            <button onClick={commitAddVar} className="flex-1 py-2 bg-rose-600 rounded-xl text-sm text-white font-medium hover:bg-rose-700">הוסף</button>
          </div>
        </Modal>
      )}

      {catModal && (
        <Modal title="קטגוריית תקציב חדשה" onClose={() => setCatModal(false)}>
          <Field label="שם הקטגוריה"><input className={inputCls} value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} onKeyDown={(e) => e.key === "Enter" && commitAddCat()} placeholder="למשל: בגדים" autoFocus /></Field>
          <Field label="תקציב חודשי (₪)"><input className={inputCls} type="number" value={catForm.budget} onChange={(e) => setCatForm({ ...catForm, budget: e.target.value })} onKeyDown={(e) => e.key === "Enter" && commitAddCat()} placeholder="0" /></Field>
          <div className="flex gap-3 pt-1">
            <button onClick={() => setCatModal(false)} className="flex-1 py-2 border border-slate-200 rounded-xl text-sm text-slate-500 hover:bg-slate-50">ביטול</button>
            <button onClick={commitAddCat} className="flex-1 py-2 bg-violet-600 rounded-xl text-sm text-white font-medium hover:bg-violet-700">הוסף</button>
          </div>
        </Modal>
      )}

      {newMonthModal && (
        <Modal title="הוספת חודש" onClose={() => setNewMonthModal(false)}>
          <Field label="בחר חודש"><input className={inputCls} type="month" value={newMonthVal} onChange={(e) => setNewMonthVal(e.target.value)} /></Field>
          <p className="text-xs text-slate-400">הוצאות קבועות יועתקו אוטומטית לחודש החדש.</p>
          <div className="flex gap-3 pt-1">
            <button onClick={() => setNewMonthModal(false)} className="flex-1 py-2 border border-slate-200 rounded-xl text-sm text-slate-500 hover:bg-slate-50">ביטול</button>
            <button disabled={!isMonthKey(newMonthVal)} onClick={() => { if (addNewMonth(newMonthVal)) setNewMonthModal(false); }} className="disabled:opacity-40 flex-1 py-2 bg-indigo-600 rounded-xl text-sm text-white font-medium hover:bg-indigo-700">צור חודש</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
