// Everything that touches localStorage. Rules:
//  * the v2 key is read, never written, so the previous version can still open it;
//  * data that cannot be understood is reported, never overwritten;
//  * every edit starts from what is stored now, so two open tabs do not erase each other.
import { DataError, SCHEMA_VERSION, assertStoreShape, compareMigration, emptyStore, toV3 } from "./store";

export const KEYS = {
  v2: "budget-app-v2",
  main: "budget-app-v3",
  lastGood: "budget-app-v3-last-good",
  safety: "budget-app-v3-safety-copy",
  report: "budget-app-v3-migration-report",
};

export function parseStore(raw) {
  let data;
  try { data = JSON.parse(raw); } catch { throw new DataError("unreadable"); }
  assertStoreShape(data);
  return data;
}

function write(key, value) {
  try { localStorage.setItem(key, value); } catch { throw new DataError("write"); }
}

const readable = (raw) => {
  try { return raw ? toV3(parseStore(raw)) : null; } catch { return null; }
};

function migrate(raw) {
  const v2 = parseStore(raw);
  const serialized = JSON.stringify(toV3(v2));
  const report = { at: new Date().toISOString(), ...compareMigration(v2, JSON.parse(serialized)) };
  if (report.differences.length) throw new DataError("mismatch", report.differences.slice(0, 3).join(", "));
  write(KEYS.report, JSON.stringify(report));
  write(KEYS.main, serialized);
  return JSON.parse(serialized);
}

// -> { store, migrated } or { error, raw }. Never replaces data it could not read.
export function loadStore() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEYS.main);
    if (raw !== null) {
      const store = toV3(parseStore(raw));
      try { localStorage.setItem(KEYS.lastGood, raw); } catch { /* the spare copy is optional */ }
      return { store, migrated: false };
    }
    raw = localStorage.getItem(KEYS.v2);
    if (raw !== null) return { store: migrate(raw), migrated: true };
    return { store: emptyStore(), migrated: false };
  } catch (e) {
    return { error: e instanceof DataError ? e.code : "blocked", raw };
  }
}

// Applies `change` to the latest stored data (another tab may have saved since) and saves
// it. Throws DataError when saving fails or the stored data cannot be read; stored data is
// then unchanged.
export function saveChange(change, fallback) {
  const raw = localStorage.getItem(KEYS.main);
  const latest = raw === null ? fallback : toV3(parseStore(raw));
  const next = change(latest);
  if (next !== latest || raw === null) write(KEYS.main, JSON.stringify(next));
  return next;
}

export const readMain = () => readable(localStorage.getItem(KEYS.main));
export const readLastGood = () => readable(localStorage.getItem(KEYS.lastGood));

export function readReport() {
  try { return JSON.parse(localStorage.getItem(KEYS.report)); } catch { return null; }
}

// Replaces everything (restore or reset), keeping the replaced data as a safety copy.
export function replaceStore(store, reason) {
  const serialized = JSON.stringify(store);
  const current = localStorage.getItem(KEYS.main) ?? localStorage.getItem(KEYS.v2);
  // The spare copy is no longer needed once the current data is kept as the safety copy.
  localStorage.removeItem(KEYS.lastGood);
  if (current !== null) write(KEYS.safety, JSON.stringify({ at: new Date().toISOString(), reason, raw: current }));
  write(KEYS.main, serialized);
  return JSON.parse(serialized);
}

export function readSafetyCopy() {
  try {
    const copy = JSON.parse(localStorage.getItem(KEYS.safety));
    const store = readable(copy.raw);
    return store && { at: copy.at, reason: copy.reason, store };
  } catch { return null; }
}

// ─── backup files ────────────────────────────────────────────────────────────

export const BACKUP_FORMAT = "tazrim-backup";

export const createBackup = (store) =>
  JSON.stringify({ format: BACKUP_FORMAT, schemaVersion: SCHEMA_VERSION, exportedAt: new Date().toISOString(), data: store }, null, 2);

// Accepts our backup files and also a plain copy of the v2 or v3 data.
export function readBackup(text) {
  let file;
  try { file = JSON.parse(text.replace(/^\uFEFF/, "")); } catch { throw new DataError("unreadable"); }
  const wrapped = file?.format === BACKUP_FORMAT;
  const data = wrapped ? file.data : file;
  assertStoreShape(data);
  const store = toV3(data);
  if (!data.schemaVersion || data.schemaVersion < SCHEMA_VERSION) {
    if (compareMigration(data, store).differences.length) throw new DataError("mismatch");
  }
  return { store, exportedAt: wrapped ? file.exportedAt : null };
}
