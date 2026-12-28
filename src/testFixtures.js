// Made-up data only. This repository is public: never put real figures here.
export const expense = (id, category, actual, extra = {}) => ({
  id, category, date: "2026-12-12T10:00:00.000Z", description: "",
  estimated: 0, estimatedManual: false, actual, ...extra,
});

export const v2Store = () => ({
  salary: 10000,
  fixedExpenses: [{ id: 1, category: "שכירות", amount: 4000 }, { id: 2, category: "ביטוח", amount: 500 }],
  months: {
    "2026-09": { variableExpenses: [expense(11, "מזון", 100), expense(12, "מזון", 200), expense(13, "מזון", 300)], savingGoal: 1000, categories: [] },
    "2026-10": { variableExpenses: [expense(21, "מזון", 1500, { date: "2026-11-10T08:00:00.000Z" })], savingGoal: "", categories: [] },
    "2026-12": {
      variableExpenses: [expense(31, "מזון", 800, { description: "סופר", estimated: 525 }), expense(32, "אחר", 250.5), expense(33, "דלק", 299.5)],
      savingGoal: 1500, categories: [{ id: 41, name: "מזון", budget: 1000, spent: 400 }],
    },
  },
});
