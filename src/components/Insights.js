import React, { useMemo } from "react";
import { PieChart as PieChartIcon, PiggyBank, Target, TrendingDown, TrendingUp, Lightbulb, AlertCircle, Sparkles } from "lucide-react";
import { generateInsights } from "../lib/insights";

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

export const AIInsights = ({ salaryNum, totalFixed, actualTotal, remainingActual, savingGoal, variableExpenses, store, activeMonth }) => {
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
