// 共用小工具：選取元素、跳脫、金額與日期格式
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const clean = s => String(s ?? "").replace(/[<>"'&]/g, "").trim();
export const fmt = n => Math.round(n).toLocaleString("zh-TW");
export const money = (n, plus) => (n < 0 ? "-" : plus && n > 0 ? "+" : "") + "$" + fmt(Math.abs(n));
export const round2 = n => Math.round(n * 100) / 100;

export const pad = n => String(n).padStart(2, "0");
export const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
export const today = () => iso(new Date());
export const thisMonth = () => today().slice(0, 7);
export const parseD = s => new Date(s + "T00:00:00");
export const shiftD = (s, n) => { const x = parseD(s); x.setDate(x.getDate() + n); return iso(x); };
export const addMonths = (ym, n) => { const [y, m] = ym.split("-").map(Number); const d = new Date(y, m - 1 + n, 1); return d.getFullYear() + "-" + pad(d.getMonth() + 1); };
export const daysIn = ym => { const [y, m] = ym.split("-").map(Number); return new Date(y, m, 0).getDate(); };
export const monthNo = ym => +ym.slice(5, 7);
export const ymLabel = ym => ym.slice(0, 4) + "年" + monthNo(ym) + "月";
export const W = "日一二三四五六";
export const wk = s => "星期" + W[parseD(s).getDay()];
export const dayDiff = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
let lastId = 0;
export const newTxId = () => { let t = Date.now(); if (t <= lastId) t = lastId + 1; lastId = t; return t; };

// 顏色加透明度（#rrggbb → #rrggbbaa）
export const tint = (hex, a) => /^#[0-9a-f]{6}$/i.test(hex) ? hex + Math.round(a * 255).toString(16).padStart(2, "0") : hex;
