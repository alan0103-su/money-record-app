// 搜尋頁：找備註、分類名稱或金額，並統計總額
import { S, pathOf } from "../store.js";
import { U } from "../state.js";
import { total } from "../stats.js";
import { esc, money } from "../util.js";
import { ui } from "../icons.js";
import { dayList } from "./common.js";

const LIMIT = 300;

export function match(q) {
  q = q.trim().toLowerCase(); if (!q) return [];
  const num = /^\d+(\.\d+)?$/.test(q) ? +q : null;
  const pc = new Map();
  return S.tx.filter(x => {
    if (num !== null && (x.amt === num || x.famt === num)) return true;
    if (x.note && x.note.toLowerCase().includes(q)) return true;
    let p = pc.get(x.cat); if (p === undefined) { p = pathOf(x.cat).toLowerCase(); pc.set(x.cat, p); }
    return p.includes(q);
  });
}

function suggestions() {
  const c = new Map();
  S.tx.forEach(x => { if (x.note) c.set(x.note, (c.get(x.note) || 0) + 1); });
  const top = [...c].sort((a, b) => b[1] - a[1]).slice(0, 12);
  if (!top.length) return `<div class="empty">輸入關鍵字開始搜尋</div>`;
  return `<div class="dh"><span>常用備註</span></div><div class="chips wrap">${top.map(([n]) => `<button data-act="qset" data-q="${esc(n)}">${esc(n)}</button>`).join("")}</div>`;
}

export function results() {
  if (!U.q.trim()) return suggestions();
  const r = match(U.q);
  if (!r.length) return `<div class="empty">找不到「${esc(U.q.trim())}」</div>`;
  const e = total(r, "e"), i = total(r, "i"), ds = r.map(x => x.d).sort();
  const years = new Map(); r.forEach(x => { if (x.t === "e") years.set(x.d.slice(0, 4), (years.get(x.d.slice(0, 4)) || 0) + x.amt); });
  const yr = [...years].sort((a, b) => b[0].localeCompare(a[0]));
  return `<section class="card sres"><div class="lbl">共 ${r.length} 筆 · ${ds[0].replace(/-/g, "/")} – ${ds[ds.length - 1].replace(/-/g, "/")}</div>
    <div class="big num">${money(e)}</div>${i ? `<div class="incrow"><span>收入 <b class="num inc">${money(i)}</b></span></div>` : ""}
    ${yr.length > 1 ? `<div class="yrs">${yr.map(([y, v]) => `<span>${y}<b class="num">${money(v)}</b></span>`).join("")}</div>` : ""}</section>`
    + dayList(r.sort((a, b) => b.d.localeCompare(a.d)).slice(0, LIMIT), { year: true })
    + (r.length > LIMIT ? `<div class="empty small">只列出最近 ${LIMIT} 筆，總額已包含全部 ${r.length} 筆</div>` : "");
}

export function html() {
  return `<header class="top"><div class="sbar">${ui("search", "mut")}<input id="q" type="search" placeholder="搜尋備註、分類或金額" value="${esc(U.q)}" enterkeyhint="search" autocomplete="off" aria-label="搜尋"></div></header><div id="sr">${results()}</div>`;
}
