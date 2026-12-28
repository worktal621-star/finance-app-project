// The amount field accepts a small sum such as "250+40-12.5".
export const cleanAmount = (text) => text.replace(/,/g, ".").replace(/−/g, "-").replace(/[^\d.+-]/g, "");

// -> number, or null when nothing usable was typed.
export function parseAmount(text) {
  const parts = cleanAmount(String(text ?? "")).match(/[+-]?(\d+\.?\d*|\.\d+)/g);
  if (!parts) return null;
  if (parts.length === 1) return parseFloat(parts[0]);
  return Math.round(parts.reduce((s, p) => s + parseFloat(p), 0) * 100) / 100;
}

export const isSum = (text) => /\d\s*[+-]/.test(text);

// What the field shows after a key press. `fresh`: the value was only just opened, so a
// digit replaces it, while + and - continue from it.
export function pressKey(text, key, fresh) {
  if (key === "clear") return "";
  if (key === "back") return text.slice(0, -1);
  if (key === "+" || key === "-") {
    if (!text) return key === "-" ? "-" : "";
    return /[+-]$/.test(text) ? text.slice(0, -1) + key : text + key;
  }
  const base = fresh ? "" : text;
  const last = base.split(/[+-]/).pop();
  if (key === ".") return last.includes(".") ? base : base + (last ? "." : "0.");
  if (/\.\d\d$/.test(last)) return base;
  return base + key;
}
