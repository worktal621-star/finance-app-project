import { num } from "./finance";

// Rule-based insights: the three most important ones, in order.
export function generateInsights({ salaryNum, totalFixed, actualTotal, remainingActual, savingGoal, variableExpenses, store, activeMonth }) {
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
