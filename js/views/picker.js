// 日期／月份選擇：先點選，按「確認」才套用
import { $, pad, daysIn, addMonths, today, thisMonth, shiftD, W, wk, monthNo, fmt } from "../util.js";
import { ui } from "../icons.js";
import { ofMonth, total } from "../stats.js";

let P = null; // { mode: "date" | "month", title, val, view, cb }
export const isOpen = () => !!P;
export const reset = () => { P = null; };

export function openDate(value, title, cb) { P = { mode: "date", title, val: value, view: value.slice(0, 7), cb }; return html(); }
export function openMonth(value, title, cb) { P = { mode: "month", title, val: value, view: value.slice(0, 4), cb }; return html(); }

const dLabel = d => d.slice(0, 4) + "/" + (+d.slice(5, 7)) + "/" + (+d.slice(8)) + " " + wk(d);

function dateBody() {
  const [y, m] = P.view.split("-").map(Number), first = new Date(y, m - 1, 1).getDay(), n = daysIn(P.view), td = today();
  let cells = "";
  for (let k = 0; k < first; k++) cells += "<span></span>";
  for (let d = 1; d <= n; d++) {
    const k = P.view + "-" + pad(d);
    cells += `<button class="${k === td ? "td" : ""}" data-act="pkday" data-d="${k}" aria-pressed="${P.val === k}" aria-label="${dLabel(k)}">${d}</button>`;
  }
  for (let k = first + n; k < 42; k++) cells += "<span></span>"; // 固定 6 列，換月時高度不跳
  const yd = shiftD(td, -1);
  return `<div class="pk-nav"><button class="ib" data-act="pknav" data-n="-1" aria-label="上個月">${ui("left")}</button><b>${y}年${m}月</b><button class="ib" data-act="pknav" data-n="1" aria-label="下個月">${ui("right")}</button></div>
  <div class="pk-cal">${[...W].map(w => `<span class="w">${w}</span>`).join("")}${cells}</div>
  <div class="pk-foot"><span>已選 <b>${dLabel(P.val)}</b></span><span class="chips"><button data-act="pkquick" data-v="${yd}">昨天</button><button data-act="pkquick" data-v="${td}">今天</button></span></div>`;
}

function monthBody() {
  const y = +P.view, cm = thisMonth();
  let cells = "";
  for (let m = 1; m <= 12; m++) {
    const k = y + "-" + pad(m), e = total(ofMonth(k, "e"));
    cells += `<button class="${k === cm ? "td" : ""}" data-act="pkmon" data-m="${k}" aria-pressed="${P.val === k}">${m}月<small class="num">${e ? "$" + fmt(e) : "—"}</small></button>`;
  }
  return `<div class="pk-nav"><button class="ib" data-act="pknav" data-n="-1" aria-label="上一年">${ui("left")}</button><b>${y}年</b><button class="ib" data-act="pknav" data-n="1" aria-label="下一年">${ui("right")}</button></div>
  <div class="pk-mon">${cells}</div>
  <div class="pk-foot"><span>已選 <b>${P.val.slice(0, 4)}年${monthNo(P.val)}月</b></span><span class="chips"><button data-act="pkquick" data-v="${cm}">本月</button></span></div>`;
}

export function html() {
  return `<div class="sh-h"><button class="tbtn" data-act="shclose">取消</button><b>${P.title}</b><button class="tbtn acc" data-act="pkok">確認</button></div>` + (P.mode === "date" ? dateBody() : monthBody());
}
const rerender = () => { $("#sheetc").innerHTML = html(); };

export const A = {
  pknav: el => { const n = +el.dataset.n; P.view = P.mode === "date" ? addMonths(P.view, n) : String(+P.view + n); rerender(); return false; },
  pkday: el => { P.val = el.dataset.d; rerender(); return false; },
  pkmon: el => { P.val = el.dataset.m; rerender(); return false; },
  pkquick: el => { P.val = el.dataset.v; P.view = P.mode === "date" ? P.val.slice(0, 7) : P.val.slice(0, 4); rerender(); return false; },
  pkok: () => { if (!P) return false; const cb = P.cb, v = P.val; P = null; cb(v); return "closesheet"; }
};
