// 記帳面板：選分類、輸入金額（可加減乘除）、備註、日期、每月重複、外幣
import { S, cat, mains, subs, leaves, colorOf, firstLeaf, saveTx, deleteTx, addRule, rateOf, curSym, curInfo, CURRENCIES, saveSettings, round2 } from "../store.js";
import { $, esc, fmt, today, shiftD, wk, newTxId, dayDiff } from "../util.js";
import { ui, tile } from "../icons.js";
import { show, pressKey, finalValue, ev, OPS } from "../calc.js";

let F = null;
export const isOpen = () => !!F;
export const state = () => F;

export function openNew(t = "e", d, rep = false) {
  const c = firstLeaf(t);
  F = { t, cat: c ? c.id : null, expr: "", d: d || today(), note: "", cur: "TWD", rate: 1, rep, fresh: false };
  show_();
}
export function openEdit(x) {
  F = { id: x.id, t: x.t, cat: x.cat, expr: String(x.cur ? x.famt : x.amt), d: x.d, note: x.note || "", cur: x.cur || "TWD", rate: x.cur ? x.amt / x.famt : 1, rep: false, fresh: true, rec: x.rec };
  show_();
}
function show_() {
  render();
  const el = $("#ent"); el.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add("on")));
  document.body.classList.add("lock");
}
export function close() {
  const el = $("#ent"); el.classList.remove("on"); document.body.classList.remove("lock");
  setTimeout(() => { if (!el.classList.contains("on")) { el.hidden = true; el.innerHTML = ""; } }, 340);
  F = null;
}

// ---- 分類格 ----
const item = c => `<button class="ci" data-act="ecat" data-id="${c.id}" aria-pressed="${F.cat === c.id}">${tile(c.icon, c.color, { on: F.cat === c.id })}<span>${esc(c.name)}</span></button>`;
function grid() {
  let h = "";
  const all = leaves(F.t);
  if (all.length > 10) { // 常用：最近 90 天最常用的 5 個
    const since = shiftD(today(), -90), cnt = new Map();
    S.tx.forEach(x => { if (x.t === F.t && x.d >= since) cnt.set(x.cat, (cnt.get(x.cat) || 0) + 1); });
    const top = [...cnt].sort((a, b) => b[1] - a[1]).map(([id]) => cat(id)).filter(c => c && all.includes(c)).slice(0, 5);
    if (top.length >= 3) h += `<div class="gh">常用</div><div class="cg">${top.map(item).join("")}</div>`;
  }
  const solo = [];
  mains(F.t).forEach(m => { const s = subs(m.id); if (s.length) h += `<div class="gh">${esc(m.name)}</div><div class="cg">${s.map(item).join("")}</div>`; else solo.push(m); });
  if (solo.length) h += (h ? `<div class="gh">${F.t === "e" ? "其他分類" : "收入"}</div>` : "") + `<div class="cg">${solo.map(item).join("")}</div>`;
  return h + `<div class="cg"><button class="ci" data-act="emgr">${tile("其他", "#bbbbbb")}<span>編輯分類</span></button></div>`;
}

// ---- 金額、換算、常用備註 ----
const amtText = () => (F.cur === "TWD" ? "$" : curSym(F.cur)) + (show(F.expr) || "0");
function convText() {
  if (F.cur === "TWD") return "";
  const v = finalValue(F.expr || "0");
  return `≈ NT$${fmt(v > 0 ? v * F.rate : 0)} · <button data-act="ecur">匯率 ${+F.rate.toFixed(6)}</button>`;
}
function chips() {
  if (!F.cat) return "";
  let s = F.expr || ""; if (OPS.includes(s.slice(-1))) s = s.slice(0, -1);
  const v = s ? ev(s) : NaN, map = new Map();
  S.tx.filter(x => x.t === F.t && x.note && x.id !== F.id && x.cat === F.cat).sort((a, b) => b.d.localeCompare(a.d)).forEach(x => {
    const o = map.get(x.note) || { x, n: 0, hit: false };
    const xv = F.cur === "TWD" ? (x.cur ? NaN : x.amt) : (x.cur === F.cur ? x.famt : NaN);
    o.n++; if (v > 0 && xv === v) o.hit = true; map.set(x.note, o);
  });
  const all = [...map.values()], L = [...all.filter(o => o.hit), ...all.filter(o => !o.hit)].sort((p, q) => (q.hit - p.hit) || (q.n - p.n)).slice(0, 12);
  return L.length ? L.map(o => `<button data-act="esg" data-id="${o.x.id}">${esc(o.x.note)}${o.hit ? ` $${fmt(o.x.amt)}` : ""}</button>`).join("") : `<span class="none">這個分類還沒有常用備註</span>`;
}
const dateText = () => { const n = dayDiff(today(), F.d); return (n === 0 ? "今天 " : n === -1 ? "昨天 " : "") + F.d.slice(0, 4) + "/" + (+F.d.slice(5, 7)) + "/" + (+F.d.slice(8)) + " " + wk(F.d); };

export function render() {
  const keys = [["7"], ["8"], ["9"], ["/", "÷", "op"], ["ac", "AC", "op"], ["4"], ["5"], ["6"], ["*", "×", "op"], ["bk", "⌫", "op", "倒退"], ["1"], ["2"], ["3"], ["+", "+", "op"], ["ok", F.id ? "儲存" : "完成", "ok"], ["00"], ["0"], ["."], ["-", "−", "op"]];
  $("#ent").innerHTML = `<div class="etop"><button class="ib" data-act="eclose" aria-label="關閉">${ui("close")}</button><div class="seg">${[["e", "支出"], ["i", "收入"]].map(([k, t]) => `<button data-act="et" data-t="${k}" aria-pressed="${F.t === k}">${t}</button>`).join("")}</div><button class="tbtn del" data-act="edel" ${F.id ? "" : "style=\"visibility:hidden\""}>刪除</button></div>
  <div class="cgrid">${grid()}</div>
  <div class="epanel">
    <div class="arow"><button class="curb" data-act="ecur" aria-label="切換幣別">${F.cur}</button><div class="amt num" id="amt">${amtText()}</div><input id="note" class="notein" placeholder="備註" maxlength="30" value="${esc(F.note)}" autocomplete="off" enterkeyhint="done" aria-label="備註"></div>
    <div class="conv" id="conv">${convText()}</div>
    <div class="chips" id="cps">${chips()}</div>
    <div class="drow"><button class="ib sm" data-act="ed" data-n="-1" aria-label="前一天">${ui("left", "sm")}</button><button class="dlab" data-act="pickdate" aria-label="選擇日期，目前 ${dateText()}">${dateText()}</button><button class="ib sm" data-act="ed" data-n="1" aria-label="後一天">${ui("right", "sm")}</button>${F.id ? (F.rec ? `<span class="rtag">${ui("repeat", "tiny")}固定</span>` : "") : `<button class="rep" data-act="erep" aria-pressed="${F.rep}">${ui("repeat", "tiny")}每月</button>`}</div>
    <div class="kp num">${keys.map(([k, l, c, al]) => `<button class="${c || ""}" data-act="k" data-k="${k}"${al ? ` aria-label="${al}"` : ""}>${l || k}</button>`).join("")}</div>
  </div>`;
}
function drawAmt() {
  const a = $("#amt"); a.textContent = amtText(); a.classList.remove("err");
  $("#conv").innerHTML = convText(); $("#cps").innerHTML = chips();
}

// ---- 幣別選單 ----
export function curSheet() {
  return `<div class="sh-h"><span class="ib"></span><b>幣別與匯率</b><button class="ib" data-act="shclose" aria-label="關閉">${ui("close")}</button></div>
  <div class="card list">${CURRENCIES.map(([c, n]) => `<div class="row cur"><button class="nm" data-act="curpick" data-c="${c}"><b>${c}</b> ${n}</button>${c === "TWD" ? "" : `<label class="rate">1 = <input data-rate="${c}" inputmode="decimal" value="${F && F.cur === c ? +F.rate.toFixed(6) : rateOf(c)}" aria-label="${n}匯率"> 元</label>`}${F && F.cur === c ? ui("check", "acc") : `<span class="ib sm"></span>`}</div>`).join("")}</div>
  <p class="hint pad">輸入的是外幣金額，存檔時換算成台幣。匯率會記住，下次自動帶入；可以參考臺灣銀行牌告匯率。</p>`;
}
export async function setRate(c, v) {
  if (!(v > 0) || !curInfo(c)) return;
  await saveSettings({ rates: { ...S.settings.rates, [c]: v } });
  if (F && F.cur === c) { F.rate = v; drawAmt(); }
}

// ---- 動作 ----
export const A = {
  eclose: () => { close(); return false; },
  et: el => { if (F.t === el.dataset.t) return false; F.t = el.dataset.t; const c = firstLeaf(F.t); F.cat = c ? c.id : null; F.note = $("#note").value; render(); return false; },
  ecat: el => { F.cat = el.dataset.id; F.note = $("#note").value; render(); return false; },
  k: el => {
    const k = el.dataset.k;
    if (k === "ok") return "save";
    const n = pressKey(F.expr, k, F.fresh); F.fresh = false;
    if (n !== null) { F.expr = n; drawAmt(); }
    return false;
  },
  ed: el => { F.d = shiftD(F.d, +el.dataset.n); F.note = $("#note").value; render(); return false; },
  erep: () => { F.rep = !F.rep; F.note = $("#note").value; render(); return false; },
  esg: el => {
    const x = S.tx.find(v => String(v.id) === el.dataset.id); if (!x) return false;
    $("#note").value = F.note = x.note;
    if (!F.expr) { F.expr = String(F.cur === "TWD" ? x.amt : (x.famt || x.amt)); F.fresh = false; }
    drawAmt(); return false;
  },
  edel: async el => {
    if (!el.dataset.arm) { el.dataset.arm = 1; el.textContent = "確定刪除？"; return false; }
    await deleteTx(F.id); close(); return false;
  },
  curpick: el => { const c = el.dataset.c; F.cur = c; F.rate = rateOf(c); F.note = $("#note").value; render(); return "closesheet"; }
};

// 存檔；回傳存好的帳目（失敗回傳 null）
export async function save() {
  const v = finalValue(F.expr);
  if (!(v > 0)) { const a = $("#amt"); a.textContent = "請輸入金額"; a.classList.add("err"); return null; }
  if (!F.cat) return null;
  const famt = round2(v), amt = F.cur === "TWD" ? famt : round2(famt * F.rate);
  const x = { id: F.id || newTxId(), t: F.t, amt, cat: F.cat, note: $("#note").value.trim().slice(0, 30), d: F.d };
  if (F.cur !== "TWD") { x.cur = F.cur; x.famt = famt; }
  if (F.rec) x.rec = F.rec;
  if (!F.id && F.rep) { const r = await addRule(x); x.rec = r.id; } // 第一筆也標成固定支出
  await saveTx(x);
  close();
  return x;
}
export const setNote = v => { if (F) F.note = v; };
export const setDate = v => { if (F && /^\d{4}-\d\d-\d\d$/.test(v)) { F.d = v; F.note = $("#note").value; render(); } };
