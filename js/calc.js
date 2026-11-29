// 計算機：支援 + − × ÷，先乘除後加減
export const OPS = "+-*/";
export const show = s => s.replace(/\*/g, "×").replace(/\//g, "÷").replace(/-/g, "−");

export function ev(s) {
  const t = s.match(/\d+\.?\d*|\.\d+|[+\-*\/]/g) || [];
  const a = t.map(k => /[+\-*\/]/.test(k) ? k : parseFloat(k));
  if (typeof a[0] !== "number") return NaN;
  const b = [a[0]];
  for (let j = 1; j < a.length; j += 2) {
    const op = a[j], v = a[j + 1];
    if (typeof v !== "number") return NaN;
    if (op === "*") b[b.length - 1] *= v;
    else if (op === "/") b[b.length - 1] /= v;
    else b.push(op, v);
  }
  let r = b[0];
  for (let j = 1; j < b.length; j += 2) r = b[j] === "+" ? r + b[j + 1] : r - b[j + 1];
  return r;
}

// 按一個鍵後的新算式；回傳 null 代表不變
export function pressKey(s, k, fresh) {
  if (k === "ac") return "";
  if (k === "bk") return s.slice(0, -1);
  if (OPS.includes(k)) { if (!s) return null; return OPS.includes(s.slice(-1)) ? s.slice(0, -1) + k : s + k; }
  if (fresh) s = "";
  if (k === "." && s.split(/[+\-*\/]/).pop().includes(".")) return null;
  if (s.length >= 20) return null;
  return s + (k === "." && (!s || OPS.includes(s.slice(-1))) ? "0." : k);
}

export function finalValue(s) {
  if (OPS.includes(s.slice(-1))) s = s.slice(0, -1);
  return ev(s);
}
