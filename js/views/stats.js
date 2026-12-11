// 統計頁：支出／收入／結餘，月、近六個月、年、自訂期間；圓餅或長條，並和上一期比較
import { S, cat, subs, colorOf, iconOf, mainIdOf } from "../store.js";
import { U } from "../state.js";
import { inRange, total, byMain, byLeaf, sorted, period, mergeSmall } from "../stats.js";
import { esc, fmt, money, ymLabel } from "../util.js";
import { ui, tile } from "../icons.js";

const REST = "var(--rest)";
const nm = k => k.startsWith("__rest:") ? `其他 ${k.slice(7)} 項` : esc(cat(k) ? cat(k).name : "未分類");
const col = (k, m) => m ? REST : colorOf(cat(k));

function pieSvg(items, tot, word) {
  let a = -Math.PI / 2, s = "";
  const R = 20, r = 12.5, pt = (rad, an) => [(21 + rad * Math.cos(an)).toFixed(3), (21 + rad * Math.sin(an)).toFixed(3)];
  items.forEach(([k, v, m]) => {
    const sw = Math.min(v / tot, .99999) * 2 * Math.PI, a0 = a, a1 = a + sw; a = a1;
    const big = sw > Math.PI ? 1 : 0, [x0, y0] = pt(R, a0), [x1, y1] = pt(R, a1), [x2, y2] = pt(r, a1), [x3, y3] = pt(r, a0);
    s += `<path d="M${x0} ${y0}A${R} ${R} 0 ${big} 1 ${x1} ${y1}L${x2} ${y2}A${r} ${r} 0 ${big} 0 ${x3} ${y3}Z" fill="${col(k, m)}" stroke="var(--card)" stroke-width="${items.length > 1 ? .6 : 0}" stroke-linejoin="round"/>`;
  });
  return `<div class="pie"><svg viewBox="0 0 42 42" role="img" aria-label="${word}圓餅圖">${s}</svg><div class="ct"><small>總${word}</small><b class="num">${money(tot)}</b></div></div>`;
}
function legend(items, tot) {
  return `<div class="lg lg2">${items.map(([k, v, m]) => `<div><s style="background:${col(k, m)}"></s><span>${nm(k)}</span><b class="num">${Math.round(v / tot * 1000) / 10}%</b></div>`).join("")}</div>`;
}
function barSvg(items, tot) {
  const Wd = 340, H = 210, L = 34, B0 = 178, T = 18, ph = B0 - T, mx = Math.max(10, Math.ceil(Math.max(...items.map(([, v]) => v / tot * 100)) / 10) * 10), y = v => B0 - v / mx * ph, step = (Wd - L - 6) / items.length, bw = Math.min(30, step * .62);
  let s = "";
  for (let g = 0; g <= mx; g += mx > 50 ? 20 : 10) s += `<line x1="${L}" x2="${Wd - 6}" y1="${y(g)}" y2="${y(g)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(g) + 4}" text-anchor="end" class="ax">${g}%</text>`;
  items.forEach(([k, v], i) => {
    const p = v / tot * 100, x = L + step * i + (step - bw) / 2;
    s += `<rect x="${x}" y="${y(p)}" width="${bw}" height="${B0 - y(p)}" rx="4" fill="${col(k)}"/><text x="${x + bw / 2}" y="${y(p) - 5}" text-anchor="middle" class="ax b">${Math.round(p * 10) / 10}</text><text x="${x + bw / 2}" y="${B0 + 16}" text-anchor="middle" class="ax">${nm(k)}</text>`;
  });
  return `<svg class="bars" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="分類長條圖">${s}</svg>`;
}

function breakdown(t, r, rp) {
  const A = inRange(r[0], r[1], t), B = inRange(rp[0], rp[1], t), tot = total(A), word = t === "e" ? "支出" : "收入";
  if (!tot) return `<div class="empty">這段期間沒有${word}紀錄</div>`;
  const hp = B.length > 0, ia = sorted(byMain(A)), ib = byMain(B), la = byLeaf(A), lb = byLeaf(B);
  const df = (v, pv) => { if (!hp || v === pv) return ""; const up = v > pv; return `<small class="${up === (t === "e") ? "bad" : "good"}">${up ? "↑" : "↓"} ${money(Math.abs(v - pv))}</small>`; };
  const chart = U.ST.ch === "pie" ? pieSvg(mergeSmall(ia, tot), tot, word) + legend(mergeSmall(ia, tot), tot) : barSvg(ia, tot);
  const list = [...ia].sort((p, q) => (q[1] - p[1]) * U.ST.so).map(([k, v]) => {
    const c = cat(k), leafs = [...la].filter(([lk]) => mainIdOf(lk) === k && lk !== k).sort((p, q) => q[1] - p[1]);
    const own = la.get(k);
    const rows = leafs.length ? [...leafs, ...(own ? [[k, own]] : [])].map(([lk, lv]) => `<div class="sr"><span>${lk === k ? "（未分小項）" : nm(lk)}</span><span class="am num">${money(lv)}${df(lv, lb.get(lk) || 0)}</span></div>`).join("") : "";
    const head = `${tile(c ? c.icon : "雜項", colorOf(c), { size: "s" })}<span class="nm">${nm(k)}<small class="num">${Math.round(v / tot * 1000) / 10}%</small></span><span class="am num">${money(v)}${df(v, ib.get(k) || 0)}</span>`;
    return rows ? `<details class="row det"><summary>${head}</summary>${rows}</details>` : `<div class="row det">${head}</div>`;
  }).join("");
  return `<section class="card chartc"><button class="ib tg" data-act="ch" aria-label="切換圖表">${ui(U.ST.ch === "pie" ? "bars" : "pie")}</button>${chart}</section>
  <div class="dh"><span>${t === "e" ? "支出明細" : "收入明細"}${hp ? `<small> · 與上一期比較</small>` : ""}</span><button class="ib sm" data-act="so" aria-label="切換排序">${ui("sort")}</button></div><div class="card list">${list}</div>`;
}

function balance(r) {
  const A = inRange(r[0], r[1]), inc = total(A, "i"), ex = total(A, "e"), n = inc - ex;
  if (!A.length) return `<div class="empty">這段期間沒有紀錄</div>`;
  const mo = U.ST.p === "6" || U.ST.p === "y", bk = {}, lab = {};
  A.forEach(x => {
    const k = mo ? x.d.slice(0, 7) : Math.floor((new Date(x.d) - new Date(r[0])) / 6048e5);
    (bk[k] = bk[k] || { i: 0, e: 0 })[x.t] += x.amt;
    lab[k] = mo ? (+x.d.slice(5, 7)) + "月" : "第" + (k + 1) + "週";
  });
  const ks = Object.keys(bk).sort((a, b) => mo ? a.localeCompare(b) : a - b), mx = Math.max(1, ...ks.flatMap(k => [bk[k].i, bk[k].e]));
  const Wd = 340, H = 210, L = 46, B0 = 180, T = 14, y = v => B0 - v / mx * (B0 - T), step = (Wd - L - 6) / ks.length, bw = Math.min(16, step * .36);
  let s = "";
  [0, .5, 1].forEach(f => { const v = mx * f; s += `<line x1="${L}" x2="${Wd - 6}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" class="ax">${fmt(v)}</text>`; });
  ks.forEach((k, j) => {
    const x = L + step * j + step / 2;
    [["i", "var(--good)", -bw - 1], ["e", "var(--bad)", 1]].forEach(([t, c, o]) => { const yy = y(bk[k][t]); s += `<rect x="${x + o}" y="${yy}" width="${bw}" height="${B0 - yy}" rx="3" style="fill:${c}"/>`; });
    s += `<text x="${x}" y="${B0 + 16}" text-anchor="middle" class="ax">${lab[k]}</text>`;
  });
  return `<section class="tri"><div class="card"><small>收入</small><b class="num inc">${money(inc)}</b></div><div class="card"><small>支出</small><b class="num">${money(ex)}</b></div><div class="card"><small>結餘</small><b class="num ${n < 0 ? "bad" : ""}">${money(n)}</b></div></section>
  <section class="card chartc"><svg class="bars" viewBox="0 0 ${Wd} ${H}" role="img" aria-label="收支長條圖">${s}</svg><div class="lg inline"><div><s style="background:var(--good)"></s>收入</div><div><s style="background:var(--bad)"></s>支出</div></div></section>
  <div class="card list">${ks.map(k => { const nt = bk[k].i - bk[k].e; return `<div class="row"><span class="nm">${lab[k]}<small>收入 ${fmt(bk[k].i)}　支出 ${fmt(bk[k].e)}</small></span><span class="am num ${nt < 0 ? "" : "inc"}">${money(nt, true)}</span></div>`; }).join("")}</div>`;
}

export function html() {
  const ST = U.ST, p = ST.p, r = period(ST, U.month, 0), rp = period(ST, U.month, -1);
  const seg = [["e", "支出"], ["i", "收入"], ["b", "結餘"]].map(([k, t]) => `<button data-act="sk" data-k="${k}" aria-pressed="${ST.k === k}">${t}</button>`).join("");
  const tabs = [["m", "月"], ["6", "近六個月"], ["y", "年"], ["c", "自訂"]].map(([v, t]) => `<button data-act="pt" data-p="${v}" aria-pressed="${p === v}">${t}</button>`).join("");
  const sl = s => s.replace(/-/g, "/").slice(0, p === "6" ? 7 : 10);
  const lab = p === "m" ? ymLabel(U.month) : p === "y" ? U.month.slice(0, 4) + "年" : sl(r[0]) + " – " + sl(r[1]);
  const nav = p === "c" ? `<div class="range"><button data-act="pickfrom" data-v="${r[0]}" aria-label="起始日">${r[0].replace(/-/g, "/")}</button><span>–</span><button data-act="pickto" data-v="${r[1]}" aria-label="結束日">${r[1].replace(/-/g, "/")}</button></div>`
    : `<div class="mnav"><button class="ib" data-act="nv" data-n="-1" aria-label="上一期">${ui("left")}</button><span class="mon">${lab}</span><button class="ib" data-act="nv" data-n="1" aria-label="下一期">${ui("right")}</button></div>`;
  return `<header class="top center"><div class="seg">${seg}</div></header><div class="ptabs">${tabs}</div><div class="navrow">${nav}</div>` + (ST.k === "b" ? balance(r) : breakdown(ST.k, r, rp));
}
