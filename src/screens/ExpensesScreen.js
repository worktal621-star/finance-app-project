import React from "react";
import { newestFirst } from "../lib/finance";
import { ExpenseRow } from "../components/ExpenseRow";
import { Card, LinkButton, Money } from "../components/ui";

export const ExpensesScreen = ({ variableExpenses, actualTotal, onOpen, onAdd }) => (
  <Card title={`תנועות (${variableExpenses.length})`} action={<Money value={actualTotal} className="font-bold text-slate-900 pl-2" />}>
    {variableExpenses.length > 0
      ? <ul className="divide-y divide-slate-100 pb-2">{newestFirst(variableExpenses).map((item) => <ExpenseRow key={item.id} item={item} onOpen={onOpen} />)}</ul>
      : <div className="px-4 pb-3"><p className="text-sm text-slate-600">עוד לא נרשמו הוצאות בחודש הזה.</p><LinkButton onClick={onAdd}>הוספת הוצאה</LinkButton></div>}
  </Card>
);
