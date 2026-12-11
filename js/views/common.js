// 各頁共用的元件：一筆帳目、按日分組的列表
import { cat, mainOf, colorOf, iconOf, curSym } from "../store.js";
import { total } from "../stats.js";
import { esc, fmt, money, wk, today } from "../util.js";
import { ui, tile } from "../icons.js";

const fmtF = n => (+n).toLocaleString("zh-TW", { maximumFractionDigits: 2 });

export function txRow(x) {
  const c = cat(x.cat), m = mainOf(c);
  const name = c ? c.name : "未分類";
  const sub = [c && m !== c ? esc(m.name) : "", x.note ? esc(x.note) : "", x.cur ? esc(curSym(x.cur) + fmtF(x.famt)) : ""].filter(Boolean).join(" · ");
  return `<div class="row" role="button" tabindex="0" data-act="edit" data-id="${x.id}">${tile(iconOf(c), colorOf(c))}<span class="nm">${esc(name)}${x.rec ? `<span class="rtag2">${ui("repeat", "tiny")}每月</span>` : ""}${sub ? `<small>${sub}</small>` : ""}</span><span class="am num${x.t === "i" ? " inc" : ""}">${x.t === "i" ? "+" : "-"}$${fmt(x.amt)}</span></div>`;
}

export function dayList(arr, { empty = "這個月還沒有紀錄<br>按下 ＋ 記下第一筆", year = false } = {}) {
  if (!arr.length) return `<div class="empty">${empty}</div>`;
  const g = new Map();
  [...arr].sort((a, b) => b.d.localeCompare(a.d) || b.id - a.id).forEach(x => { if (!g.has(x.d)) g.set(x.d, []); g.get(x.d).push(x); });
  const td = today(), ty = td.slice(0, 4);
  return [...g].map(([d, xs]) => {
    const net = total(xs, "i") - total(xs, "e");
    const lab = (year || d.slice(0, 4) !== ty ? d.slice(0, 4) + "/" : "") + (+d.slice(5, 7)) + "/" + (+d.slice(8)) + " " + wk(d) + (d === td ? " · 今天" : "");
    return `<div class="dh"><span>${lab}</span><span class="num">${money(net, true)}</span></div><div class="card list">${xs.map(txRow).join("")}</div>`;
  }).join("");
}
