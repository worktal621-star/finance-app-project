import React from "react";
import { Home, Lightbulb, Plus, ReceiptText, Wallet } from "lucide-react";

const TABS = [
  { id: "home", label: "בית", icon: Home },
  { id: "expenses", label: "תנועות", icon: ReceiptText },
  null, // the add button
  { id: "budget", label: "תקציב", icon: Wallet },
  { id: "insights", label: "תובנות", icon: Lightbulb },
];

export const BottomNav = ({ activeTab, setActiveTab, onAdd }) => (
  <nav aria-label="ניווט ראשי" className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 pb-safe">
    <div className="max-w-lg mx-auto grid grid-cols-5 h-16">
      {TABS.map((tab) => {
        if (!tab) return (
          <div key="add" className="flex justify-center">
            <button onClick={onAdd} aria-label="הוספת הוצאה" className="w-14 h-14 -mt-4 rounded-full bg-indigo-600 text-white flex items-center justify-center ring-4 ring-white active:bg-indigo-800"><Plus className="w-7 h-7" /></button>
          </div>
        );
        const { id, label, icon: Icon } = tab;
        const active = activeTab === id;
        return (
          <button key={id} onClick={() => setActiveTab(id)} aria-current={active ? "page" : undefined} className={`flex flex-col items-center justify-center gap-1 ${active ? "text-indigo-700" : "text-slate-600"}`}>
            <Icon className="w-5 h-5" strokeWidth={active ? 2.5 : 2} />
            <span className={`text-xs ${active ? "font-bold" : ""}`}>{label}</span>
          </button>
        );
      })}
    </div>
  </nav>
);
