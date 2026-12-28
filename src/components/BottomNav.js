import React from "react";
import { Home, Wallet, ReceiptText, Clock } from "lucide-react";

export const BottomNav = ({ activeTab, setActiveTab }) => {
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
