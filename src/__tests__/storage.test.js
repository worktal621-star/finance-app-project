import { KEYS, createBackup, loadStore, readBackup, readReport, readSafetyCopy, replaceStore, saveChange } from "../lib/storage";
import { compareMigration, ensureMonth, monthTotals, restoreItem, toV3, undoRemoval, updateMonth, updateRecurring, withoutItem } from "../lib/store";
import { expense, v2Store } from "../testFixtures";

const put = (key, v) => localStorage.setItem(key, typeof v === "string" ? v : JSON.stringify(v));
const failWrites = () => jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("QuotaExceededError"); });
beforeEach(() => localStorage.clear());
afterEach(() => jest.restoreAllMocks());

describe("migration", () => {
  test("keeps every original value and balance, and leaves v2 untouched", () => {
    const raw = JSON.stringify(v2Store());
    put(KEYS.v2, raw);
    const { store, migrated } = loadStore();
    expect(migrated).toBe(true);
    expect(store).toMatchObject(v2Store());
    expect(Object.keys(store.months)).toEqual(["2026-09", "2026-10", "2026-12"]);
    expect(Object.values(store.months).map((m) => monthTotals(m).balance)).toEqual([4900, 4000, 4150]);
    expect(localStorage.getItem(KEYS.v2)).toBe(raw);
    expect(readReport()).toMatchObject({ differences: [], months: [{ month: "2026-09", expenses: 3 }, {}, {}] });
    expect(loadStore()).toEqual({ store, migrated: false });
  });

  test("does not invent a date or drop unknown fields", () => {
    const v2 = v2Store();
    v2.note = "x";
    v2.months["2026-09"] = { variableExpenses: [{ id: 5, category: "מזון", amount: 300 }] };
    const [item] = toV3(v2).months["2026-09"].variableExpenses;
    expect(item).toEqual({ id: 5, category: "מזון", amount: 300, estimated: 300, actual: 0, estimatedManual: false, description: "" });
    expect(toV3(v2).note).toBe("x");
  });

  test("the comparison notices a changed amount, date, id, order or month", () => {
    const changes = [
      (s) => { s.months["2026-12"].variableExpenses[0].actual = 801; },
      (s) => { s.months["2026-12"].variableExpenses[0].date = "2026-12-13T10:00:00.000Z"; },
      (s) => { s.months["2026-12"].variableExpenses[0].id = 99; },
      (s) => { s.months["2026-12"].variableExpenses.reverse(); },
      (s) => { delete s.months["2026-09"]; },
      (s) => { s.months["2026-11"] = s.months["2026-10"]; },
      (s) => { s.months["2026-09"].salary = 1; },
    ];
    changes.forEach((change) => {
      const after = toV3(v2Store());
      change(after);
      expect(compareMigration(v2Store(), after).differences).not.toEqual([]);
    });
  });

  test("a full device stops the migration without touching v2", () => {
    const raw = JSON.stringify(v2Store());
    put(KEYS.v2, raw);
    failWrites();
    expect(loadStore()).toEqual({ error: "write", raw });
    expect(localStorage.getItem(KEYS.v2)).toBe(raw);
    expect(localStorage.getItem(KEYS.main)).toBeNull();
  });
});

describe("damaged data", () => {
  test.each([
    ["cut JSON", '{"salary":1', "unreadable"],
    ["no months", '{"salary":5}', "invalid"],
    ["null", "null", "invalid"],
    ["empty text", "", "unreadable"],
    ["months as a list", '{"months":[]}', "invalid"],
    ["broken expense", '{"months":{"2026-01":{"variableExpenses":[null]}}}', "invalid"],
    ["newer version", '{"schemaVersion":4,"months":{}}', "newer"],
  ])("%s is reported and never overwritten", (_, raw, error) => {
    [KEYS.v2, KEYS.main].forEach((key) => {
      localStorage.clear();
      put(key, raw);
      expect(loadStore()).toEqual({ error, raw });
      expect(localStorage.getItem(key)).toBe(raw);
      expect(localStorage).toHaveLength(1);
    });
  });
});

describe("saving", () => {
  const add = (id) => (s) => updateMonth(s, "2026-12", (m) => ({ variableExpenses: [...m.variableExpenses, expense(id, "אחר", id)] }));

  test("two tabs that loaded the same data both keep their expense", () => {
    const loaded = toV3(v2Store());
    put(KEYS.main, loaded);
    saveChange(add(111), loaded);
    saveChange(add(222), loaded);
    expect(loadStore().store.months["2026-12"].variableExpenses.map((e) => e.id)).toEqual([31, 32, 33, 111, 222]);
  });

  test("a failed save throws and keeps the stored data", () => {
    const loaded = toV3(v2Store());
    put(KEYS.main, loaded);
    failWrites();
    expect(() => saveChange(add(1), loaded)).toThrow("write");
    expect(JSON.parse(localStorage.getItem(KEYS.main))).toEqual(loaded);
  });
});

test("saving never overwrites data that became unreadable meanwhile", () => {
  put(KEYS.main, '{"schemaVersion":4,"months":{}}');
  expect(() => saveChange((s) => ({ ...s, salary: 1 }), toV3(v2Store()))).toThrow("newer");
  expect(localStorage.getItem(KEYS.main)).toBe('{"schemaVersion":4,"months":{}}');
});

test("undoing a fixed expense delete restores only the months it was removed from", () => {
  const before = toV3(v2Store());
  before.months["2026-09"].fixedExpenses = [];
  const after = updateRecurring(before, "2026-12", (m) => ({ fixedExpenses: withoutItem(m.fixedExpenses, 1) }), "2026-12");
  expect(after.months["2026-12"].fixedExpenses).toHaveLength(1);
  expect(after.months["2026-10"].fixedExpenses).toHaveLength(2);
  const undo = undoRemoval(before, after, "fixedExpenses", 1);
  expect(undo(after)).toEqual(before);
  expect(undo(undo(after))).toEqual(before);
});

describe("salary and fixed expenses", () => {
  const raise = () => ({ salary: 12000 });
  const salaries = (s) => Object.fromEntries(Object.entries(s.months).map(([k, m]) => [k, m.salary]));

  test("editing the current month leaves the past alone and sets new months", () => {
    let s = updateRecurring(toV3(v2Store()), "2026-12", raise, "2026-12");
    s = ensureMonth(s, "2027-01");
    expect(salaries(s)).toEqual({ "2026-09": 10000, "2026-10": 10000, "2026-12": 12000, "2027-01": 12000 });
  });

  test("a new month takes the limits of the month before it, and no saving goal", () => {
    const before = toV3(v2Store());
    const s = ensureMonth(before, "2027-02");
    expect(s.months["2027-02"].categories).toEqual([{ id: 41, name: "מזון", budget: 1000, spent: 0 }]);
    expect(s.months["2027-02"].savingGoal).toBe("");
    expect(s.months["2026-12"]).toEqual(before.months["2026-12"]);
    expect(ensureMonth(s, "2026-11").months["2026-11"].categories).toEqual([]); // the month before it had none
    expect(ensureMonth({ salary: "", fixedExpenses: [], months: {} }, "2026-12").months["2026-12"].categories).toEqual([]);
  });

  test("editing a past month changes only that month", () => {
    const s = updateRecurring(toV3(v2Store()), "2026-10", raise, "2026-12");
    expect(salaries(s)).toEqual({ "2026-09": 10000, "2026-10": 12000, "2026-12": 10000 });
    expect(s.salary).toBe(10000);
  });
});

test("an undone delete returns to its place, once", () => {
  const list = [{ id: 1 }, { id: 3 }];
  expect(restoreItem(list, { id: 2 }, 1)).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
  expect(restoreItem(list, { id: 3 }, 0)).toBe(list);
});

describe("backup", () => {
  test("export and import return identical data", () => {
    const store = toV3(v2Store());
    expect(readBackup(createBackup(store)).store).toEqual(store);
  });
  test("a plain v2 copy is accepted", () => {
    expect(readBackup(JSON.stringify(v2Store())).store).toEqual(toV3(v2Store()));
  });
  test("other files are refused", () => {
    expect(() => readBackup("שלום")).toThrow("unreadable");
    expect(() => readBackup('{"a":1}')).toThrow("invalid");
  });
  test("restoring keeps what was replaced", () => {
    const before = toV3(v2Store());
    put(KEYS.main, before);
    replaceStore({ ...before, salary: 1 }, "restore");
    expect(loadStore().store.salary).toBe(1);
    expect(readSafetyCopy().store).toEqual(before);
  });
});
