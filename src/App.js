import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  PieChart as PieChartIcon,
  Banknote,
  PiggyBank,
  ArrowUpCircle,
  Target,
  Pencil,
  Trash2,
  Plus,
  Check,
  X,
  ChevronDown,
  Calendar,
  History,
  LayoutList,
  Home,
  Wallet,
  ReceiptText,
  Clock,
  TrendingDown,
  TrendingUp,
  ChevronLeft,
  Lightbulb,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import {
  SYSTEM_CATEGORIES,
  calcAutoEstimate,
  currentBillingMonth,
  formatMonthLabel,
  num,
} from "./lib/finance";
import {
  emptyStore, ensureMonth, isMonthKey, monthTotals, newMonth, undoRemoval,
  updateMonth, updateRecurring, withItem, withoutItem,
} from "./lib/store";
import { KEYS, loadStore, readMain, replaceStore, saveChange } from "./lib/storage";
import { DataPanel, errorText } from "./components/DataPanel";
import { ErrorBoundary, RecoveryScreen } from "./components/Recovery";
import { Field, Modal, inputCls } from "./components/ui";

// ─── constants ────────────────────────────────────────────────────────────────

const CATEGORY_COLORS = {
  מזון: "#fbbf24",
  דלק: "#60a5fa",
  בילויים: "#f87171",
  קניות: "#a78bfa",
  בריאות: "#34d399",
  תחבורה: "#fb923c",
  אחר: "#94a3b8",
};

// ─── shared UI primitives ─────────────────────────────────────────────────────

const cellInputCls = "w-20 border border-indigo-200 rounded-lg px-2 py-1 text-sm text-left text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-300";

// ── Fixed expense row ──
const FixedExpenseRow = ({ item, onEdit, onDelete }) => {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ category: item.category, amount: String(item.amount) });
  const commit = () => {
    if (!form.category.trim() || !form.amount) return;
    if (onEdit({ id: item.id, category: form.category.trim(), amount: parseFloat(form.amount) || 0 })) setEditing(false);
  };
  if (editing) return (
    <tr className="bg-indigo-50/40">
      <td className="px-4 py-3"><input className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} onKeyDown={(e) => e.key === "Enter" && commit()} autoFocus /></td>
      <td className="px-4 py-3"><input className={`${inputCls} text-left`} type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} onKeyDown={(e) => e.key === "Enter" && commit()} placeholder="0" /></td>
      <td className="px-3 py-3"><div className="flex gap-1 justify-end"><button onClick={commit} className="p-1 text-emerald-600"><Check className="w-4 h-4" /></button><button onClick={() => setEditing(false)} className="p-1 text-slate-400"><X className="w-4 h-4" /></button></div></td>
    </tr>
  );
  return (
    <tr className="hover:bg-slate-50/50 transition-colors group">
      <td className="px-4 py-3.5"><p className="font-semibold text-slate-700 text-sm">{item.category}</p></td>
      <td className="px-4 py-3.5 text-left font-bold text-slate-900 text-sm">₪{num(item.amount).toLocaleString()}</td>
      <td className="px-1 py-1.5"><div className="flex justify-end"><button onClick={() => { setForm({ category: item.category, amount: String(item.amount) }); setEditing(true); }} aria-label={`עריכת ${item.category}`} className="p-3 text-slate-400 hover:text-indigo-500"><Pencil className="w-4 h-4" /></button><button onClick={onDelete} aria-label={`מחיקת ${item.category}`} className="p-3 text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button></div></td>
    </tr>
  );
};

// ── Variable expense row ──
const VariableExpenseRow = ({ item, onEdit, onDelete, onAddExpense }) => {
  const [editField, setEditField] = useState(null);
  const [draft, setDraft] = useState("");
  const [addingExpense, setAddingExpense] = useState(false);
  const [expenseDraft, setExpenseDraft] = useState("");

  const startEdit = (field, currentVal) => { setDraft(String(currentVal)); setEditField(field); };

  const commit = () => {
    if (editField === "category") { if (draft.trim() && !onEdit({ id: item.id, category: draft.trim() })) return; }
    else if (editField === "actual" && !onEdit({ id: item.id, actual: parseFloat(draft) || 0 })) return;
    setEditField(null);
  };

  const handleKey = (e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") setEditField(null); };

  const commitExpense = () => {
    const n = parseFloat(expenseDraft);
    if (!isNaN(n) && n !== 0 && !onAddExpense(item.id, n)) return;
    setExpenseDraft(""); setAddingExpense(false);
  };

  const color = CATEGORY_COLORS[item.category] || "#94a3b8";
  const dateStr = item.date ? new Date(item.date).toLocaleDateString("he-IL") : "";

  return (
    <>
      <tr className="hover:bg-slate-50/50 transition-colors group">
        {/* קטגוריה + תיאור + תאריך */}
        <td className="pr-4 pl-1 py-3">
          <div className="flex items-center gap-2 min-[400px]:gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-white text-sm font-bold"
              style={{ backgroundColor: color }}
            >
              {String(item.category || "?").charAt(0)}
            </div>
            <div className="min-w-0">
              {editField === "category" ? (
                <div className="flex items-center gap-1">
                  <input className={cellInputCls + " w-28"} type="text" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={handleKey} autoFocus />
                  <button onClick={commit} className="p-1 text-emerald-600"><Check className="w-3.5 h-3.5" /></button>
                  <button onClick={() => setEditField(null)} className="p-1 text-slate-400"><X className="w-3.5 h-3.5" /></button>
                </div>
              ) : (
                <button onClick={() => startEdit("category", item.category)} className="font-semibold text-slate-800 text-sm hover:text-indigo-600 text-right block truncate max-w-[90px] min-[400px]:max-w-[150px]">
                  {item.description || item.category}
                </button>
              )}
              <p className="text-[10px] text-slate-400 mt-0.5 flex flex-wrap gap-x-1.5">
                <span>{item.category}</span>
                {dateStr && <><span>·</span><span>{dateStr}</span></>}
              </p>
            </div>
          </div>
        </td>

        {/* בפועל */}
        <td className="px-1 min-[400px]:px-3 py-3 text-left">
          <div className="flex items-center gap-1.5">
            {editField === "actual" ? (
              <div className="flex items-center gap-1">
                <input className={cellInputCls} type="number" value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={handleKey} autoFocus />
                <button onClick={commit} className="p-1 text-emerald-600"><Check className="w-3.5 h-3.5" /></button>
                <button onClick={() => setEditField(null)} className="p-1 text-slate-400"><X className="w-3.5 h-3.5" /></button>
              </div>
            ) : (
              <button onClick={() => startEdit("actual", item.actual)} className="text-sm font-medium text-slate-700 hover:text-indigo-600">
                ₪{num(item.actual).toLocaleString()}
              </button>
            )}
            <button
              onClick={() => { setAddingExpense((v) => !v); setExpenseDraft(""); }}
              title="הוסף הוצאה"
              className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center transition-colors ${addingExpense ? "bg-rose-500 text-white" : "bg-slate-100 text-slate-400 hover:bg-rose-100 hover:text-rose-500"}`}
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </td>

        {/* מחיקה */}
        <td className="px-1 py-1.5">
          <div className="flex justify-end">
            <button onClick={onDelete} aria-label={`מחיקת ${item.description || item.category}`} className="p-3 text-slate-400 hover:text-red-500"><Trash2 className="w-4 h-4" /></button>
          </div>
        </td>
      </tr>

      {addingExpense && (
        <tr className="bg-rose-50/50 border-t border-rose-100">
          <td className="px-4 py-2 text-xs text-slate-500 text-right">הוסף ל<span className="font-semibold text-slate-700">{item.category}</span>:</td>
          <td className="px-3 py-2" colSpan={2}>
            <div className="flex items-center gap-2">
              <input
                className="w-24 border border-rose-200 rounded-lg px-2 py-1 text-sm text-left text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-300"
                type="number" placeholder="₪ סכום" value={expenseDraft}
                onChange={(e) => setExpenseDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") commitExpense(); if (e.key === "Escape") setAddingExpense(false); }}
                autoFocus
              />
              <button onClick={commitExpense} className="p-1 text-emerald-600"><Check className="w-4 h-4" /></button>
              <button onClick={() => setAddingExpense(false)} className="p-1 text-slate-400"><X className="w-4 h-4" /></button>
            </div>
          </td>
        </tr>
      )}
    </>
  );
};

// ── Budget category card ──
const CategoryCard = ({ cat, onEdit, onDelete }) => {
  const [editingSpent, setEditingSpent] = useState(false);
  const [spentDraft, setSpentDraft] = useState(String(cat.spent));
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState({ name: cat.name, budget: String(cat.budget) });

  const pct = cat.budget > 0 ? (cat.spent / cat.budget) * 100 : 0;
  const remaining = cat.budget - cat.spent;
  const barColor = pct > 100 ? "bg-red-400" : pct > 80 ? "bg-amber-400" : "bg-emerald-500";
  const badgeCls = pct > 100 ? "bg-red-50 text-red-600 border-red-100" : pct > 80 ? "bg-amber-50 text-amber-700 border-amber-100" : "bg-emerald-50 text-emerald-700 border-emerald-100";

  const commitSpent = () => { if (onEdit({ id: cat.id, spent: parseFloat(spentDraft) || 0 })) setEditingSpent(false); };
  const commitName = () => {
    if (!nameDraft.name.trim()) return;
    if (onEdit({ id: cat.id, name: nameDraft.name.trim(), budget: parseFloat(nameDraft.budget) || 0 })) setEditingName(false);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex-1 min-w-0">
            {editingName ? (
              <div className="space-y-2">
                <input className={inputCls} value={nameDraft.name} onChange={(e) => setNameDraft({ ...nameDraft, name: e.target.value })} placeholder="שם קטגוריה" autoFocus />
                <input className={inputCls} type="number" value={nameDraft.budget} onChange={(e) => setNameDraft({ ...nameDraft, budget: e.target.value })} placeholder="תקציב (₪)" />
                <div className="flex gap-2">
                  <button onClick={commitName} className="flex-1 py-1.5 bg-indigo-600 text-white text-xs rounded-lg">שמור</button>
                  <button onClick={() => setEditingName(false)} className="flex-1 py-1.5 border border-slate-200 text-slate-500 text-xs rounded-lg">ביטול</button>
                </div>
              </div>
            ) : (
              <><p className="font-bold text-slate-800 text-sm truncate">{cat.name}</p><p className="text-xs text-slate-400 mt-0.5">תקציב: ₪{num(cat.budget).toLocaleString()}</p></>
            )}
          </div>
          {!editingName && (
            <div className="flex gap-1 flex-shrink-0">
              <button onClick={() => { setNameDraft({ name: cat.name, budget: String(cat.budget) }); setEditingName(true); }} className="p-1 text-slate-300 hover:text-indigo-500"><Pencil className="w-3.5 h-3.5" /></button>
              <button onClick={onDelete} aria-label={`מחיקת ${cat.name}`} className="p-1 text-slate-300 hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
            </div>
          )}
        </div>
        {!editingName && (
          <>
            <div className="mb-2"><div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden"><div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${Math.min(100, pct)}%` }} /></div></div>
            <div className="flex items-center justify-between gap-2">
              <div className="text-right">
                <p className="text-[10px] text-slate-400 mb-0.5">בפועל</p>
                {editingSpent ? (
                  <div className="flex items-center gap-1">
                    <input className="w-20 border border-indigo-200 rounded-lg px-2 py-1 text-sm text-left font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-300" type="number" value={spentDraft} onChange={(e) => setSpentDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && commitSpent()} autoFocus />
                    <button onClick={commitSpent} className="p-1 text-emerald-600"><Check className="w-3.5 h-3.5" /></button>
                    <button onClick={() => setEditingSpent(false)} className="p-1 text-slate-400"><X className="w-3.5 h-3.5" /></button>
                  </div>
                ) : (
                  <button onClick={() => { setSpentDraft(String(cat.spent)); setEditingSpent(true); }} className="text-sm font-bold text-slate-700 hover:text-indigo-600">
                    ₪{num(cat.spent).toLocaleString()} <span className="text-indigo-300 text-xs">✏️</span>
                  </button>
                )}
              </div>
              <span className={`text-xs font-semibold px-2 py-1 rounded-full border ${badgeCls}`}>{pct.toFixed(0)}%</span>
              <div className="text-left">
                <p className="text-[10px] text-slate-400 mb-0.5">יתרה</p>
                <p className={`text-sm font-bold ${remaining < 0 ? "text-red-500" : "text-emerald-600"}`}>{remaining < 0 ? "-" : ""}₪{Math.abs(remaining).toLocaleString()}</p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// ─── insights engine (rule-based) ────────────────────────────────────────────

function generateInsights({ salaryNum, totalFixed, actualTotal, remainingActual, savingGoal, variableExpenses, store, activeMonth }) {
  const insights = [];
  const totalActual = totalFixed + actualTotal;
  const savingGoalNum = num(savingGoal);

  const prevMonths = Object.keys(store.months)
    .filter((ym) => ym < activeMonth)
    .sort()
    .reverse()
    .slice(0, 3);

  const prevAvgTotal = prevMonths.length > 0
    ? prevMonths.reduce((s, ym) => {
        const mv = (store.months[ym].variableExpenses || []).reduce((a, i) => a + num(i.actual), 0);
        return s + mv;
      }, 0) / prevMonths.length
    : null;

  // תחזית לסוף חודש
  if (salaryNum > 0) {
    const pct = (totalActual / salaryNum) * 100;
    if (remainingActual > 0) {
      insights.push({
        id: "forecast-positive",
        type: "forecast",
        priority: pct > 80 ? 1 : 3,
        icon: "trending-up",
        color: pct > 80 ? "amber" : "emerald",
        text: `בקצב הנוכחי תסיים את החודש עם ₪${remainingActual.toLocaleString()} פנויים`,
      });
    } else {
      insights.push({
        id: "forecast-negative",
        type: "forecast",
        priority: 0,
        icon: "alert",
        color: "red",
        text: `ההוצאות עברו את ההכנסה ב-₪${Math.abs(remainingActual).toLocaleString()} החודש`,
      });
    }
  }

  // השוואה לחודשים קודמים
  if (prevAvgTotal !== null && actualTotal > 0) {
    const diff = actualTotal - prevAvgTotal;
    const diffPct = Math.abs(Math.round((diff / prevAvgTotal) * 100));
    if (diff > 0 && diffPct > 10) {
      insights.push({
        id: "vs-prev-higher",
        type: "behavior",
        priority: 1,
        icon: "trending-up",
        color: "red",
        text: `ההוצאות המשתנות גבוהות ב-${diffPct}% לעומת הממוצע האחרון`,
      });
    } else if (diff < 0 && diffPct > 10) {
      insights.push({
        id: "vs-prev-lower",
        type: "behavior",
        priority: 2,
        icon: "trending-down",
        color: "emerald",
        text: `הצלחת לצמצם הוצאות ב-${diffPct}% לעומת הממוצע — כל הכבוד!`,
      });
    }
  }

  // קטגוריה הכי יקרה
  if (variableExpenses.length > 0) {
    const sorted = [...variableExpenses].sort((a, b) => num(b.actual) - num(a.actual));
    const top = sorted[0];
    if (num(top.actual) > 0) {
      const topPct = actualTotal > 0 ? Math.round((num(top.actual) / actualTotal) * 100) : 0;
      insights.push({
        id: "top-category",
        type: "behavior",
        priority: 2,
        icon: "pie",
        color: "violet",
        text: `${top.category} היא ההוצאה הגבוהה ביותר — ₪${num(top.actual).toLocaleString()} (${topPct}% מסך ההוצאות)`,
      });
    }
  }

  // יעד חיסכון
  if (savingGoalNum > 0 && salaryNum > 0) {
    if (remainingActual >= savingGoalNum) {
      insights.push({
        id: "goal-ok",
        type: "saving",
        priority: 2,
        icon: "piggy",
        color: "emerald",
        text: `נראה שתעמוד ביעד החיסכון של ₪${savingGoalNum.toLocaleString()} החודש`,
      });
    } else if (remainingActual > 0) {
      const gap = savingGoalNum - remainingActual;
      insights.push({
        id: "goal-gap",
        type: "saving",
        priority: 1,
        icon: "target",
        color: "amber",
        text: `חסרים ₪${gap.toLocaleString()} להשגת יעד החיסכון החודשי`,
      });
    }
  }

  // המלצת חיסכון
  if (variableExpenses.length > 0 && actualTotal > 0) {
    const sorted = [...variableExpenses].sort((a, b) => num(b.actual) - num(a.actual));
    const top = sorted[0];
    const saving10 = Math.round(num(top.actual) * 0.1);
    if (saving10 > 0) {
      insights.push({
        id: "save-tip",
        type: "saving",
        priority: 3,
        icon: "lightbulb",
        color: "indigo",
        text: `צמצום של 10% ב${top.category} יחסוך לך ₪${saving10.toLocaleString()} בחודש`,
      });
    }
  }

  // יתרה פנויה לחיסכון
  if (remainingActual > 500 && savingGoalNum === 0) {
    insights.push({
      id: "free-to-save",
      type: "saving",
      priority: 3,
      icon: "piggy",
      color: "emerald",
      text: `נשאר לך ₪${remainingActual.toLocaleString()} פנויים — שקול להעביר חלק לחיסכון`,
    });
  }

  return insights.sort((a, b) => a.priority - b.priority).slice(0, 3);
}

const INSIGHT_STYLES = {
  emerald: { bg: "bg-emerald-50", border: "border-emerald-100", icon: "text-emerald-500", text: "text-emerald-800" },
  amber:   { bg: "bg-amber-50",   border: "border-amber-100",   icon: "text-amber-500",   text: "text-amber-800"   },
  red:     { bg: "bg-red-50",     border: "border-red-100",     icon: "text-red-500",     text: "text-red-800"     },
  violet:  { bg: "bg-violet-50",  border: "border-violet-100",  icon: "text-violet-500",  text: "text-violet-800"  },
  indigo:  { bg: "bg-indigo-50",  border: "border-indigo-100",  icon: "text-indigo-500",  text: "text-indigo-800"  },
};

const InsightIcon = ({ type, cls }) => {
  if (type === "trending-up")   return <TrendingUp className={`w-4 h-4 ${cls}`} />;
  if (type === "trending-down") return <TrendingDown className={`w-4 h-4 ${cls}`} />;
  if (type === "alert")         return <AlertCircle className={`w-4 h-4 ${cls}`} />;
  if (type === "pie")           return <PieChartIcon className={`w-4 h-4 ${cls}`} />;
  if (type === "piggy")         return <PiggyBank className={`w-4 h-4 ${cls}`} />;
  if (type === "target")        return <Target className={`w-4 h-4 ${cls}`} />;
  if (type === "lightbulb")     return <Lightbulb className={`w-4 h-4 ${cls}`} />;
  return <Sparkles className={`w-4 h-4 ${cls}`} />;
};

const AIInsights = ({ salaryNum, totalFixed, actualTotal, remainingActual, savingGoal, variableExpenses, store, activeMonth }) => {
  const insights = useMemo(
    () => generateInsights({ salaryNum, totalFixed, actualTotal, remainingActual, savingGoal, variableExpenses, store, activeMonth }),
    [salaryNum, totalFixed, actualTotal, remainingActual, savingGoal, variableExpenses, store, activeMonth]
  );

  if (insights.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-l from-indigo-50/50 to-white">
        <h3 className="font-bold text-slate-800 flex items-center gap-2 text-sm">
          <Sparkles className="w-4 h-4 text-indigo-500" />
          תובנות פיננסיות
        </h3>
        <p className="text-[10px] text-slate-400 mt-0.5">מבוסס על הנתונים שלך</p>
      </div>
      <div className="p-4 space-y-2.5">
        {insights.map((insight) => {
          const style = INSIGHT_STYLES[insight.color] || INSIGHT_STYLES.indigo;
          return (
            <div key={insight.id} className={`flex items-start gap-3 p-3.5 rounded-xl border ${style.bg} ${style.border} transition-all hover:shadow-sm`}>
              <div className={`flex-shrink-0 mt-0.5`}>
                <InsightIcon type={insight.icon} cls={style.icon} />
              </div>
              <p className={`text-sm leading-relaxed ${style.text}`}>{insight.text}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── screen components ────────────────────────────────────────────────────────

// ── HomeScreen ──
const HomeScreen = ({ isPastMonth, salaryNum, totalFixed, actualTotal, remainingActual, actualPct, remainingAfterExpenses, remainingAfterGoal, savingGoal, savingGoalPct, savingsPct, categories, variableExpenses, fixedExpenses, isCurrentMonth, activeMonth, currentMonth, editingSalary, salaryDraft, setSalaryDraft, openSalaryEdit, commitSalary, setEditingSalary, editingGoal, goalDraft, setGoalDraft, openGoalEdit, commitGoal, setEditingGoal, setActiveTab, store }) => {
  const remainColor = (v) => v < 0 ? "text-red-500" : v === 0 ? "text-slate-500" : "text-emerald-600";
  const overBudgetCats = categories.filter((c) => c.spent > c.budget);

  return (
    <div className="space-y-5">
      {/* Hero card */}
      <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-3xl p-6 text-white shadow-xl">
        <div className="flex items-center justify-between mb-1">
          <p className="text-indigo-200 text-xs font-medium uppercase tracking-wide">
            {formatMonthLabel(activeMonth)} {!isCurrentMonth && "· חודש קודם"}
          </p>
          {editingSalary ? (
            <div className="flex items-center gap-1.5 bg-white/10 rounded-xl px-2.5 py-1">
              <span className="text-xs text-indigo-200">₪</span>
              <input className="w-24 bg-transparent border-0 outline-none text-sm font-bold text-white placeholder-indigo-300" type="number" value={salaryDraft} onChange={(e) => setSalaryDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && commitSalary()} autoFocus placeholder="משכורת" />
              <button onClick={commitSalary} className="text-emerald-300"><Check className="w-3.5 h-3.5" /></button>
              <button onClick={() => setEditingSalary(false)} className="text-indigo-300"><X className="w-3.5 h-3.5" /></button>
            </div>
          ) : (
            <button onClick={openSalaryEdit} className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 rounded-xl px-3 py-1.5 transition-colors">
              <ArrowUpCircle className="w-3.5 h-3.5 text-emerald-300" />
              <span className="text-xs font-semibold">{salaryNum > 0 ? `₪${salaryNum.toLocaleString()}` : "הגדר משכורת"}</span>
            </button>
          )}
        </div>
        {editingSalary && <p className="text-xs text-indigo-200 mb-1">{isPastMonth ? "השינוי יחול רק על החודש הזה" : "השינוי יחול מהחודש הזה והלאה"}</p>}
        <p className="text-indigo-100 text-sm mb-1">יתרה בפועל החודש</p>
        <h1 className={`text-5xl font-bold mb-4 ${remainingActual < 0 ? "text-red-300" : "text-white"}`}>₪{remainingActual.toLocaleString()}</h1>
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-indigo-200"><span>ניצול מהמשכורת</span><span>{actualPct.toFixed(0)}%</span></div>
          <div className="h-2 bg-white/20 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all ${actualPct > 90 ? "bg-red-400" : actualPct > 70 ? "bg-amber-300" : "bg-emerald-400"}`} style={{ width: `${actualPct}%` }} />
          </div>
        </div>
      </div>

      {/* Quick stats — הוצאות קבועות + בפועל בלבד */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
          <p className="text-[10px] text-slate-400 uppercase font-medium mb-1">הוצאות קבועות</p>
          <p className="text-lg font-bold text-slate-800">₪{totalFixed.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
          <p className="text-[10px] text-slate-400 uppercase font-medium mb-1">הוצאות בפועל</p>
          <p className="text-lg font-bold text-slate-800">₪{actualTotal.toLocaleString()}</p>
        </div>
      </div>

      {/* Saving goal */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-bold text-slate-800 flex items-center gap-2"><Target className="w-4 h-4 text-indigo-500" />יעד חיסכון חודשי</h3>
          {editingGoal ? (
            <div className="flex items-center gap-1">
              <span className="text-xs text-slate-400">₪</span>
              <input className="w-24 border border-indigo-200 rounded-lg px-2 py-1 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-300" type="number" value={goalDraft} onChange={(e) => setGoalDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && commitGoal()} autoFocus />
              <button onClick={commitGoal} className="text-emerald-600"><Check className="w-4 h-4" /></button>
              <button onClick={() => setEditingGoal(false)} className="text-slate-400"><X className="w-4 h-4" /></button>
            </div>
          ) : (
            <button onClick={openGoalEdit} className="flex items-center gap-1 text-sm font-bold text-indigo-600 hover:text-indigo-800">
              {num(savingGoal) > 0 ? `₪${num(savingGoal).toLocaleString()}` : "הגדר"} <Pencil className="w-3 h-3" />
            </button>
          )}
        </div>
        {num(savingGoal) > 0 ? (
          <>
            <div className="flex justify-between text-xs text-slate-500 mb-1.5"><span>התקדמות</span><span>{savingGoalPct.toFixed(0)}%</span></div>
            <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden mb-3">
              <div style={{ width: `${savingGoalPct}%` }} className={`h-full rounded-full transition-all ${savingGoalPct >= 100 ? "bg-emerald-500" : savingGoalPct >= 60 ? "bg-amber-400" : "bg-red-400"}`} />
            </div>
            <div className="flex justify-between">
              <span className="text-xs text-slate-500">נשאר אחרי יעד חיסכון:</span>
              <span className={`text-sm font-bold ${remainColor(remainingAfterGoal)}`}>₪{remainingAfterGoal.toLocaleString()}</span>
            </div>
            {salaryNum > 0 && <p className="text-[10px] text-slate-400 mt-1">{savingsPct}% מההכנסה לחיסכון</p>}
          </>
        ) : (
          <p className="text-sm text-slate-400 text-center py-2">לחץ "הגדר" להגדרת יעד חיסכון חודשי</p>
        )}
      </div>

      {/* Alerts */}
      {(overBudgetCats.length > 0 || (num(savingGoal) > 0 && num(savingGoal) > remainingAfterExpenses)) && (
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 space-y-2">
          <h4 className="text-xs font-bold text-amber-700 uppercase">התראות</h4>
          {overBudgetCats.length > 0 && (
            <div className="flex items-center gap-2 text-sm text-amber-700">
              <div className="w-1.5 h-1.5 rounded-full bg-red-400 flex-shrink-0" />
              <span>{overBudgetCats.length} קטגורי{overBudgetCats.length > 1 ? "ות" : "ה"} חרגו מהתקציב</span>
            </div>
          )}
          {num(savingGoal) > 0 && num(savingGoal) > remainingAfterExpenses && (
            <div className="flex items-center gap-2 text-sm text-amber-700">
              <div className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0" />
              <span>יעד החיסכון גבוה מהיתרה הפנויה</span>
            </div>
          )}
        </div>
      )}

      {/* Quick nav */}
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => setActiveTab("expenses")} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex items-center gap-3 hover:border-rose-200 transition-colors text-right">
          <div className="w-9 h-9 bg-rose-50 rounded-xl flex items-center justify-center flex-shrink-0"><ReceiptText className="w-4 h-4 text-rose-500" /></div>
          <div><p className="text-sm font-semibold text-slate-700">הוצאות</p><p className="text-xs text-slate-400">{variableExpenses.length} פריטים</p></div>
        </button>
        <button onClick={() => setActiveTab("budget")} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 flex items-center gap-3 hover:border-violet-200 transition-colors text-right">
          <div className="w-9 h-9 bg-violet-50 rounded-xl flex items-center justify-center flex-shrink-0"><LayoutList className="w-4 h-4 text-violet-500" /></div>
          <div><p className="text-sm font-semibold text-slate-700">תקציב</p><p className="text-xs text-slate-400">{categories.length} קטגוריות</p></div>
        </button>
      </div>

      {/* AI Insights */}
      <AIInsights
        salaryNum={salaryNum}
        totalFixed={totalFixed}
        actualTotal={actualTotal}
        remainingActual={remainingActual}
        savingGoal={savingGoal}
        variableExpenses={variableExpenses}
        store={store}
        activeMonth={activeMonth}
      />
    </div>
  );
};

// ── BudgetScreen ──
const BudgetScreen = ({ activeMonth, isPastMonth, categories, fixedExpenses, editCat, deleteCat, openAddCat, editFixed, deleteFixed, openAddFixed, totalFixed, salaryNum }) => {
  const totalBudget = categories.reduce((s, c) => s + num(c.budget), 0);
  const totalSpent  = categories.reduce((s, c) => s + num(c.spent), 0);

  return (
    <div className="space-y-5">
      {(categories.length > 0 || fixedExpenses.length > 0) && (
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
            <p className="text-[10px] text-slate-400 uppercase font-medium mb-1">קבועות</p>
            <p className="text-lg font-bold text-slate-800">₪{totalFixed.toLocaleString()}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
            <p className="text-[10px] text-slate-400 uppercase font-medium mb-1">תקציב</p>
            <p className="text-lg font-bold text-slate-800">₪{totalBudget.toLocaleString()}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
            <p className="text-[10px] text-slate-400 uppercase font-medium mb-1">נוצל</p>
            <p className={`text-lg font-bold ${totalBudget - totalSpent < 0 ? "text-red-500" : "text-emerald-600"}`}>₪{totalSpent.toLocaleString()}</p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/30 flex justify-between items-center">
          <h3 className="font-bold text-slate-800 flex items-center gap-2"><Banknote className="w-4 h-4 text-slate-400" /> הוצאות קבועות</h3>
          <button onClick={openAddFixed} className="flex items-center gap-1 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-lg transition-colors"><Plus className="w-3.5 h-3.5" /> הוסף</button>
        </div>
        <p className="px-5 py-2 text-xs text-slate-400 border-b border-slate-100">{isPastMonth ? "שינויים כאן יחולו רק על החודש הזה" : "שינויים כאן יחולו מהחודש הזה והלאה"}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            <tbody className="divide-y divide-slate-100">
              {fixedExpenses.length === 0 ? (
                <tr><td colSpan={3} className="px-5 py-8 text-center text-slate-400 text-sm">אין הוצאות קבועות — לחץ + להוספה</td></tr>
              ) : fixedExpenses.map((item) => <FixedExpenseRow key={`${activeMonth}-${item.id}`} item={item} onEdit={editFixed} onDelete={() => deleteFixed(item)} />)}
            </tbody>
          </table>
        </div>
        {fixedExpenses.length > 0 && (
          <div className="px-5 py-3 bg-slate-50/60 border-t border-slate-100 text-left text-sm font-bold text-slate-700">סה"כ: ₪{totalFixed.toLocaleString()}</div>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 bg-violet-50/30 flex justify-between items-center">
          <h3 className="font-bold text-slate-800 flex items-center gap-2"><LayoutList className="w-4 h-4 text-violet-400" /> קטגוריות תקציב</h3>
          <button onClick={openAddCat} className="flex items-center gap-1 text-xs font-medium text-violet-600 bg-violet-50 hover:bg-violet-100 px-3 py-1.5 rounded-lg transition-colors"><Plus className="w-3.5 h-3.5" /> הוסף</button>
        </div>
        {categories.length === 0 ? (
          <p className="text-center text-slate-400 text-sm py-8">אין קטגוריות תקציב — לחץ + להוספה</p>
        ) : (
          <>
            <div className="px-5 py-2.5 bg-slate-50/40 border-b border-slate-100 flex gap-6 text-xs text-slate-500">
              <span>תקציב: <span className="font-semibold text-slate-700">₪{totalBudget.toLocaleString()}</span></span>
              <span>הוצאתי: <span className="font-semibold text-slate-700">₪{totalSpent.toLocaleString()}</span></span>
              <span>נותר: <span className={`font-semibold ${totalBudget - totalSpent < 0 ? "text-red-500" : "text-emerald-600"}`}>₪{(totalBudget - totalSpent).toLocaleString()}</span></span>
            </div>
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {categories.map((cat) => <CategoryCard key={`${activeMonth}-${cat.id}`} cat={cat} onEdit={editCat} onDelete={() => deleteCat(cat)} />)}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

// ── ExpensesScreen ──
const ExpensesScreen = ({ variableExpenses, editVariable, deleteVariable, addExpenseToVariable, openAddVar, activeMonth }) => {
  const totalAct = variableExpenses.reduce((s, i) => s + num(i.actual), 0);

  const chartData = useMemo(() => {
    const totals = variableExpenses.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + num(item.actual);
      return acc;
    }, {});
    const totalSum = Object.values(totals).reduce((s, v) => s + v, 0);
    let cumulative = 0;
    return Object.entries(totals)
      .filter(([, v]) => v > 0)
      .map(([category, value]) => {
        const percent = totalSum > 0 ? (value / totalSum) * 100 : 0;
        const start = cumulative;
        cumulative += percent;
        return { category, value, percent, startPercent: start, color: CATEGORY_COLORS[category] || "#94a3b8" };
      });
  }, [variableExpenses]);

  const getCoords = (pct) => [Math.cos(2 * Math.PI * pct), Math.sin(2 * Math.PI * pct)];

  return (
    <div className="space-y-4">
      {/* סטטיסטיקות */}
      {variableExpenses.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
            <p className="text-[10px] text-slate-400 uppercase font-medium mb-1">בפועל</p>
            <p className="text-lg font-bold text-slate-800">₪{totalAct.toLocaleString()}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
            <p className="text-[10px] text-slate-400 uppercase font-medium mb-1">פריטים</p>
            <p className="text-lg font-bold text-slate-800">{variableExpenses.length}</p>
          </div>
        </div>
      )}

      {/* גרף עוגה */}
      {chartData.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 bg-indigo-50/30">
            <h3 className="font-bold text-slate-800 flex items-center gap-2 text-sm">
              <PieChartIcon className="w-4 h-4 text-indigo-500" /> התפלגות הוצאות
            </h3>
          </div>
          <div className="flex items-center gap-6 px-5 py-5">
            <div className="relative w-32 h-32 flex-shrink-0">
              <svg viewBox="-1 -1 2 2" className="w-full h-full -rotate-90">
                {chartData.map((slice, i) => {
                  if (slice.percent >= 99.9) return <circle key={i} r="1" cx="0" cy="0" fill={slice.color} />;
                  const [sx, sy] = getCoords(slice.startPercent / 100);
                  const [ex, ey] = getCoords((slice.startPercent + slice.percent) / 100);
                  return (
                    <path key={i} d={`M ${sx} ${sy} A 1 1 0 ${slice.percent > 50 ? 1 : 0} 1 ${ex} ${ey} L 0 0`} fill={slice.color} />
                  );
                })}
                <circle r="0.58" cx="0" cy="0" fill="white" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[9px] text-slate-400">סה"כ</span>
                <span className="text-xs font-bold text-slate-800">₪{totalAct.toLocaleString()}</span>
              </div>
            </div>
            {/* מקרא — ללא truncate */}
            <div className="flex flex-col gap-2 flex-1">
              {chartData.map((slice, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: slice.color }} />
                  <span className="text-xs font-medium text-slate-700 whitespace-nowrap">{slice.category}</span>
                  <span className="text-xs text-slate-400 whitespace-nowrap">({Math.round(slice.percent)}%)</span>
                  <span className="text-xs text-slate-500 mr-auto whitespace-nowrap">₪{slice.value.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* טבלת הוצאות */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 bg-rose-50/20 flex justify-between items-center">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <PieChartIcon className="w-4 h-4 text-rose-400" /> הוצאות משתנות
            <span className="text-xs font-normal text-slate-400">({formatMonthLabel(activeMonth)})</span>
          </h3>
          <button onClick={openAddVar} className="flex items-center gap-1 text-xs font-medium text-rose-600 bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg transition-colors">
            <Plus className="w-3.5 h-3.5" /> הוסף
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-right">
            {variableExpenses.length > 0 && (
              <thead>
                <tr className="bg-slate-50/50 text-xs text-slate-400 font-medium">
                  <th className="px-4 py-2 text-right">קטגוריה / תיאור</th>
                  <th className="px-3 py-2 text-left">בפועל</th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
            )}
            <tbody className="divide-y divide-slate-100">
              {variableExpenses.length === 0 ? (
                <tr><td colSpan={3} className="px-5 py-8 text-center text-slate-400 text-sm">אין הוצאות משתנות — לחץ + להוספה</td></tr>
              ) : variableExpenses.map((item) => (
                <VariableExpenseRow
                  key={`${activeMonth}-${item.id}`}
                  item={item}
                  onEdit={editVariable}
                  onDelete={() => deleteVariable(item)}
                  onAddExpense={addExpenseToVariable}
                />
              ))}
            </tbody>
          </table>
        </div>
        {variableExpenses.length > 0 && (
          <div className="px-5 py-3 bg-slate-50/60 border-t border-slate-100 flex justify-between text-sm font-bold text-slate-700">
            <span>סה"כ בפועל:</span>
            <span>₪{totalAct.toLocaleString()}</span>
          </div>
        )}
      </div>
    </div>
  );
};

// ── HistoryScreen ──
const HistoryScreen = ({ store, activeMonth, setActiveMonth, currentMonth, sortedMonths, setNewMonthModal, setNewMonthVal, handleReset, handleRestore }) => {
  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-5 py-4">
        <div className="flex items-center gap-3 mb-4"><Calendar className="w-4 h-4 text-slate-400" /><span className="text-sm font-semibold text-slate-700">בחר חודש לצפייה</span></div>
        <div className="relative">
          <select value={activeMonth} onChange={(e) => setActiveMonth(e.target.value)} className="appearance-none w-full bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold text-sm rounded-xl pr-4 pl-8 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-300 cursor-pointer">
            {sortedMonths.map((ym) => (<option key={ym} value={ym}>{formatMonthLabel(ym)}{ym === currentMonth ? " (נוכחי)" : ""}</option>))}
          </select>
          <ChevronDown className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400 pointer-events-none" />
        </div>
        <div className="flex gap-2 mt-3">
          {activeMonth === currentMonth ? (
            <span className="flex items-center gap-1 text-xs bg-emerald-50 text-emerald-600 border border-emerald-100 px-2.5 py-1 rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" /> חודש נוכחי</span>
          ) : (
            <span className="flex items-center gap-1 text-xs bg-slate-100 text-slate-500 border border-slate-200 px-2.5 py-1 rounded-full"><History className="w-3 h-3" /> מציג חודש קודם</span>
          )}
          <button onClick={() => { setNewMonthVal(currentMonth); setNewMonthModal(true); }} className="flex items-center gap-1 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-3 py-1 rounded-full transition-colors mr-auto">
            <Plus className="w-3 h-3" /> הוסף חודש
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/30">
          <h3 className="font-bold text-slate-800 flex items-center gap-2"><History className="w-4 h-4 text-slate-400" /> היסטוריית חודשים</h3>
        </div>
        <div className="divide-y divide-slate-100">
          {sortedMonths.length === 0 ? (
            <p className="text-center text-slate-400 text-sm py-8">אין חודשים קודמים</p>
          ) : sortedMonths.map((ym) => {
            const { fixed, variable, balance: mRem } = monthTotals(store.months[ym]);
            const isActive = ym === activeMonth;
            return (
              <button key={ym} onClick={() => setActiveMonth(ym)} className={`w-full flex items-center px-5 py-4 transition-colors ${isActive ? "bg-indigo-50" : "hover:bg-slate-50"}`}>
                <div className="flex-1 text-right">
                  <p className={`font-semibold text-sm ${isActive ? "text-indigo-700" : "text-slate-700"}`}>
                    {formatMonthLabel(ym)}{ym === currentMonth && <span className="mr-2 text-[10px] bg-emerald-100 text-emerald-600 px-1.5 py-0.5 rounded-full">נוכחי</span>}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">הוצאות בפועל: ₪{(fixed + variable).toLocaleString()}</p>
                </div>
                <div className="text-left mr-3">
                  <p className={`text-base font-bold ${mRem >= 0 ? "text-emerald-600" : "text-red-500"}`}>{mRem >= 0 ? "+" : ""}₪{mRem.toLocaleString()}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">יתרה</p>
                </div>
                <ChevronLeft className={`w-4 h-4 flex-shrink-0 ${isActive ? "text-indigo-400" : "text-slate-300"}`} />
              </button>
            );
          })}
        </div>
      </div>

      <DataPanel store={store} onRestore={handleRestore} onReset={handleReset} />
    </div>
  );
};

// ─── Bottom Navigation ────────────────────────────────────────────────────────

const BottomNav = ({ activeTab, setActiveTab }) => {
  const tabs = [
    { id: "home", label: "בית", icon: Home },
    { id: "budget", label: "תקציב", icon: Wallet },
    { id: "expenses", label: "הוצאות", icon: ReceiptText },
    { id: "history", label: "היסטוריה", icon: Clock },
  ];
  return (
    <div className="fixed bottom-0 right-0 left-0 z-40 bg-white border-t border-slate-100 shadow-lg" dir="rtl">
      <div className="max-w-lg mx-auto px-2 py-2 flex items-center justify-around">
        {tabs.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button key={id} onClick={() => setActiveTab(id)} className={`flex flex-col items-center gap-1 px-4 py-2 rounded-2xl transition-all ${isActive ? "bg-indigo-50 text-indigo-600" : "text-slate-400 hover:text-slate-600"}`}>
              <Icon className={`w-5 h-5 ${isActive ? "stroke-2" : "stroke-1.5"}`} />
              <span className={`text-[10px] font-medium ${isActive ? "text-indigo-600" : "text-slate-400"}`}>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ─── App ──────────────────────────────────────────────────────────────────────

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
