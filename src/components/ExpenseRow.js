import React from "react";
import { num } from "../lib/finance";
import { Initial, Money } from "./ui";

export const ExpenseRow = ({ item, onOpen }) => {
  const day = item.date ? new Date(item.date).toLocaleDateString("he-IL") : "ללא תאריך";
  return (
    <li>
      <button onClick={() => onOpen(item)} className="w-full flex items-center gap-3 px-4 py-2.5 text-right active:bg-slate-50">
        <Initial name={item.category} />
        <span className="flex-1 min-w-0">
          <span className="block font-medium text-slate-900 truncate">{item.description || item.category}</span>
          <span className="block text-xs text-slate-600 truncate">{item.description ? `${item.category}, ${day}` : day}</span>
        </span>
        <Money value={num(item.actual)} className="font-bold text-slate-900" />
      </button>
    </li>
  );
};
