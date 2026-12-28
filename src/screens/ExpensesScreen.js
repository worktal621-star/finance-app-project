import React, { useState } from "react";
import { Search, X } from "lucide-react";
import { categoryTotals, sameCategory } from "../lib/budget";
import { newestFirst, num } from "../lib/finance";
import { ExpenseRow } from "../components/ExpenseRow";
import { Card, LinkButton, Money, Page, inputCls } from "../components/ui";

const matches = (e, query) => {
  const q = query.trim().toLowerCase();
  return !q || [e.description, e.category, String(num(e.actual))].some((v) => String(v ?? "").toLowerCase().includes(q));
};

export const ExpensesScreen = ({ variableExpenses, category, setCategory, onOpen, onAdd }) => {
  const [query, setQuery] = useState("");
  const shown = newestFirst(variableExpenses).filter((e) => (!category || sameCategory(e.category, category)) && matches(e, query));
  const filtered = category || query.trim();
  const clear = () => { setQuery(""); setCategory(""); };
  const chip = (on) => `flex-shrink-0 min-h-[44px] px-4 rounded-full border text-sm font-medium ${on ? "bg-indigo-600 border-indigo-600 text-white" : "bg-white border-slate-300 text-slate-700"}`;
  if (variableExpenses.length === 0) return (
    <Page><Card title="תנועות"><div className="px-4 pb-3"><p className="text-sm text-slate-600">עוד לא נרשמו הוצאות בחודש הזה.</p><LinkButton onClick={onAdd}>הוספת הוצאה</LinkButton></div></Card></Page>
  );
  return (
    <Page>
      <div className="relative">
        <Search aria-hidden="true" className="absolute right-3 top-3 w-5 h-5 text-slate-500" />
        <input type="text" enterKeyHint="search" aria-label="חיפוש בתנועות" placeholder="חיפוש לפי תיאור, קטגוריה או סכום" value={query} onChange={(e) => setQuery(e.target.value)} className={`${inputCls} pr-10 pl-11`} />
        {query && <button onClick={() => setQuery("")} aria-label="ניקוי החיפוש" className="absolute left-0 top-0 w-11 h-11 flex items-center justify-center text-slate-600"><X className="w-4 h-4" /></button>}
      </div>
      <div role="group" aria-label="סינון לפי קטגוריה" className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 py-0.5">
        <button aria-pressed={!category} onClick={() => setCategory("")} className={chip(!category)}>הכול</button>
        {categoryTotals(variableExpenses).map((c) => {
          const on = sameCategory(category, c.name) && !!category;
          return <button key={c.name} aria-pressed={on} onClick={() => setCategory(on ? "" : c.name)} className={chip(on)}>{c.name}</button>;
        })}
      </div>
      <Card title={filtered ? `נמצאו ${shown.length} מתוך ${variableExpenses.length}` : `תנועות (${variableExpenses.length})`} action={<Money value={shown.reduce((s, e) => s + num(e.actual), 0)} className="font-bold text-slate-900 pl-2" />}>
        {shown.length > 0
          ? <ul className="divide-y divide-slate-100 pb-2">{shown.map((item) => <ExpenseRow key={item.id} item={item} onOpen={onOpen} />)}</ul>
          : <div className="px-4 pb-3"><p className="text-sm text-slate-600">אין תנועות שמתאימות לחיפוש בחודש הזה.</p><LinkButton onClick={clear}>הצגת כל התנועות</LinkButton></div>}
      </Card>
    </Page>
  );
};
