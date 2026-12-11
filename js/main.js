// 進入點：啟動資料、畫面切換、事件、備份、主題、更新提示、拖曳排序
import * as store from "./store.js";
import { S } from "./store.js";
import { U } from "./state.js";
import { $, $$, today, thisMonth, addMonths, shiftD } from "./util.js";
import { ui } from "./icons.js";
import * as home from "./views/home.js";
import * as stats from "./views/stats.js";
import * as search from "./views/search.js";
import * as settings from "./views/settings.js";
import * as cats from "./views/cats.js";
import * as entry from "./views/entry.js";
import * as editor from "./views/editor.js";
import * as picker from "./views/picker.js";

const VIEWS = { home, stats, search, settings, cats };

// ---- 畫面 ----
function render() {
  $("#view").innerHTML = VIEWS[U.view].html();
  const tab = U.view === "cats" ? "settings" : U.view;
  $$(".tab[data-v]").forEach(t => t.setAttribute("aria-current", t.dataset.v === tab ? "page" : "false"));
  document.body.dataset.view = U.view;
}
let queued = false;
store.onChange(() => { if (queued) return; queued = true; queueMicrotask(() => { queued = false; render(); }); });

function tabs() {
  $("#tabs").innerHTML = [["home", "list", "明細"], ["stats", "chart", "統計"], null, ["search", "search", "搜尋"], ["settings", "gear", "設定"]]
    .map(t => t ? `<button class="tab" data-act="go" data-v="${t[0]}">${ui(t[1])}<span>${t[2]}</span></button>` : `<button class="tab add" data-act="add" aria-label="記一筆">${ui("plus")}</button>`).join("");
}

// ---- 下方面板（分類編輯、幣別） ----
function openSheet(html) {
  const s = $("#sheet"); $("#sheetc").innerHTML = html; s.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add("on")));
}
function closeSheet() {
  const s = $("#sheet"); s.classList.remove("on"); editor.reset(); picker.reset();
  setTimeout(() => { if (!s.classList.contains("on")) { s.hidden = true; $("#sheetc").innerHTML = ""; } }, 320);
}

// ---- 提示訊息 ----
let toastT = null;
function toast(msg, { action, act, sticky } = {}) {
  const t = $("#toast");
  t.innerHTML = `<span></span>${action ? `<button data-act="${act}">${action}</button>` : ""}`;
  t.firstChild.textContent = msg; t.hidden = false;
  clearTimeout(toastT); if (!sticky) toastT = setTimeout(() => { t.hidden = true; }, 2600);
}

// ---- 主題 ----
function applyTheme() {
  const th = S.settings.theme || "auto", r = document.documentElement;
  if (th === "auto") r.removeAttribute("data-theme"); else r.setAttribute("data-theme", th);
  try { if (th === "auto") localStorage.removeItem("bk-theme"); else localStorage.setItem("bk-theme", th); } catch (e) { }
  const ms = $$('meta[name="theme-color"]');
  if (ms.length > 1) { ms[0].content = th === "dark" ? "#0e0e0f" : "#f2f2f0"; ms[1].content = th === "light" ? "#f2f2f0" : "#0e0e0f"; }
}

// ---- 備份 ----
async function doExport() {
  const name = "記帳備份-" + today() + ".json", data = JSON.stringify(store.exportData());
  const file = new File([data], name, { type: "application/json" });
  let shared = false;
  if (navigator.canShare && navigator.share) {
    try { if (navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "記帳備份" }); shared = true; } }
    catch (e) { if (e && e.name === "AbortError") return; }
  }
  if (!shared) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  await store.saveSettings({ lastBackup: new Date().toISOString(), snooze: null });
  toast("已匯出備份");
}
function doImport(file) {
  const r = new FileReader();
  r.onload = async () => {
    let d;
    try { d = store.parseBackup(r.result); } catch (e) { toast("這個檔案不是有效的記帳備份"); return; }
    if (!confirm(`要用備份取代目前的資料嗎？\n備份內有 ${d.tx.length} 筆紀錄，目前的 ${S.tx.length} 筆會被覆蓋。`)) return;
    try { await store.applyImport(d); U.month = thisMonth(); U.view = "home"; render(); toast(`已匯入 ${d.tx.length} 筆紀錄`); }
    catch (e) { toast("匯入失敗：" + (e.message || e)); }
  };
  r.readAsText(file);
}

// ---- 點擊動作 ----
let lastDrag = 0;
const A = {
  go: el => { U.view = el.dataset.v; if (U.view !== "home") U.cal = false; window.scrollTo(0, 0); },
  add: () => { entry.openNew("e", U.view === "home" && U.cal && U.sel ? U.sel : undefined); return false; },
  mprev: () => { U.month = addMonths(U.month, -1); U.sel = null; },
  mnext: () => { U.month = addMonths(U.month, 1); U.sel = null; },
  cal: () => { U.cal = !U.cal; },
  day: el => { U.cal = true; U.sel = el.dataset.d; },
  sel: el => { U.sel = U.sel === el.dataset.d ? null : el.dataset.d; },
  edit: el => { const x = S.tx.find(t => t.id === +el.dataset.id); if (x) entry.openEdit(x); return false; },
  sk: el => { U.ST.k = el.dataset.k; },
  pt: el => { U.ST.p = el.dataset.p; },
  ch: () => { U.ST.ch = U.ST.ch === "pie" ? "bar" : "pie"; },
  so: () => { U.ST.so = -U.ST.so; },
  nv: el => { U.month = addMonths(U.month, ({ y: 12, "6": 6 }[U.ST.p] || 1) * +el.dataset.n); },
  qset: el => { U.q = el.dataset.q; },
  theme: async el => { await store.saveSettings({ theme: el.dataset.th }); applyTheme(); return false; },
  rtog: async el => { await store.toggleRule(el.dataset.id); return false; },
  rdel: async el => {
    if (!el.dataset.arm) { el.dataset.arm = 1; el.innerHTML = "確定？"; el.classList.add("arm"); return false; }
    await store.deleteRule(el.dataset.id); toast("已刪除固定支出（已記的帳不受影響）"); return false;
  },
  ct: el => { U.catT = el.dataset.t; },
  cedit: el => { if (Date.now() - lastDrag < 450) return false; openSheet(editor.open(el.dataset.id)); return false; },
  cnew: el => { openSheet(editor.open(null, el.dataset.parent || null, U.catT)); setTimeout(() => { const i = $("#cname"); if (i) i.focus(); }, 350); return false; },
  addrule: () => { entry.openNew("e", undefined, true); return false; },
  pickmonth: () => { openSheet(picker.openMonth(U.month, "選擇月份", v => { U.month = v; U.sel = null; })); return false; },
  pickdate: () => { const F = entry.state(); if (!F) return false; entry.setNote($("#note").value); openSheet(picker.openDate(F.d, "記帳日期", v => entry.setDate(v))); return false; },
  pickfrom: el => { openSheet(picker.openDate(el.dataset.v, "起始日", v => { U.ST.from = v; if (U.ST.to && U.ST.to < v) U.ST.to = v; })); return false; },
  pickto: el => { openSheet(picker.openDate(el.dataset.v, "結束日", v => { U.ST.to = v; if (U.ST.from && U.ST.from > v) U.ST.from = v; })); return false; },
  ecur: () => { openSheet(entry.curSheet()); return false; },
  emgr: () => { entry.close(); U.view = "cats"; U.catT = "e"; },
  shclose: () => { closeSheet(); return false; },
  export: async () => { await doExport(); return false; },
  import: () => { const f = $("#impf"); f.value = ""; f.click(); return false; },
  snooze: async () => { await store.saveSettings({ snooze: shiftD(today(), 7) }); return false; },
  doupdate: () => { if (swReg && swReg.waiting) swReg.waiting.postMessage("skip"); else location.reload(); return false; }
};

document.addEventListener("click", async e => {
  const el = e.target.closest("[data-act]"); if (!el) return;
  const act = el.dataset.act, h = A[act] || entry.A[act] || editor.A[act] || picker.A[act];
  if (!h) return;
  if (el.tagName === "A") e.preventDefault();
  try {
    let r = await h(el, e);
    if (r === "save") { const x = await entry.save(); if (x) { if (U.view === "home" && !x.d.startsWith(U.month)) U.month = x.d.slice(0, 7); render(); } return; }
    if (r === "closesheet") { closeSheet(); render(); return; }
    if (r !== false) render();
  } catch (err) { console.error(err); toast("發生錯誤：" + (err && err.message || err)); }
});
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && e.target.matches("[role=button][data-act]")) e.target.click();
  if (e.key === "Escape") { if (!$("#sheet").hidden) closeSheet(); else if (entry.isOpen()) entry.close(); }
  if (e.key === "Enter" && e.target.id === "note") e.target.blur();
});
document.addEventListener("input", e => {
  const id = e.target.id;
  if (id === "q") { U.q = e.target.value; $("#sr").innerHTML = search.results(); }
  else if (id === "note") entry.setNote(e.target.value);
});
document.addEventListener("change", async e => {
  const t = e.target, id = t.id;
  try {
    if (id === "mp" && t.value) { U.month = t.value; U.sel = null; render(); }
    else if (id === "dpi" && t.value) entry.setDate(t.value);
    else if ((id === "cf" || id === "ct") && t.value) { U.ST[id === "cf" ? "from" : "to"] = t.value; render(); }
    else if (id === "budget") { const v = Math.max(0, Math.round(+String(t.value).replace(/[^\d.]/g, "")) || 0); await store.saveSettings({ budget: v }); toast(v ? "已設定每月預算" : "已取消預算"); }
    else if (t.dataset.rate) await entry.setRate(t.dataset.rate, +t.value);
    else if (id === "impf" && t.files[0]) doImport(t.files[0]);
  } catch (err) { toast("儲存失敗：" + (err.message || err)); }
});

// ---- 長按拖曳排序（分類管理） ----
(function drag() {
  let st = null, busy = false;
  const pt = e => e.touches && e.touches[0] ? e.touches[0] : e;
  const follow = p => { const el = st.el; el.style.transform = "none"; const r = el.getBoundingClientRect(); el.style.transform = `translate(${p.clientX - st.ox - r.left}px,${p.clientY - st.oy - r.top}px) scale(1.03)`; };
  const flip = (sibs, fn) => {
    const a = new Map(sibs.map(s => [s, s.getBoundingClientRect()])); fn();
    sibs.forEach(s => { const b = s.getBoundingClientRect(), o = a.get(s), dx = o.left - b.left, dy = o.top - b.top; if (!dx && !dy) return; s.style.transition = "none"; s.style.transform = `translate(${dx}px,${dy}px)`; s.getBoundingClientRect(); s.style.transition = "transform .18s ease"; s.style.transform = ""; });
  };
  const down = e => {
    if (busy || U.view !== "cats" || (e.type === "mousedown" && e.button !== 0)) return;
    const h = e.target.closest("[data-drag]"); if (!h || !h.closest("#ml")) return;
    const p = pt(e), el = h.dataset.drag === "m" ? h.closest(".mc") : h;
    st = { el, k: h.dataset.drag, x: p.clientX, y: p.clientY, on: false };
    st.t = setTimeout(() => {
      if (!st) return; st.on = true; const r = el.getBoundingClientRect(); st.ox = st.x - r.left; st.oy = st.y - r.top;
      el.classList.add("dragging"); follow({ clientX: st.x, clientY: st.y }); if (navigator.vibrate) navigator.vibrate(12);
    }, h.dataset.drag === "m" ? 180 : 320);
  };
  const move = e => {
    if (!st) return; const p = pt(e);
    if (!st.on) { if (Math.hypot(p.clientX - st.x, p.clientY - st.y) > 10) { clearTimeout(st.t); st = null; } return; }
    if (e.cancelable) e.preventDefault();
    if (p.clientY < 90) window.scrollBy(0, -10); else if (p.clientY > innerHeight - 110) window.scrollBy(0, 10);
    const under = document.elementFromPoint(p.clientX, p.clientY), el = st.el;
    if (under) {
      if (st.k === "m") { const o = under.closest(".mc"); if (o && o !== el) { const b = o.getBoundingClientRect(); flip($$("#ml .mc").filter(c => c !== el), () => o.parentNode.insertBefore(el, p.clientY < b.top + b.height / 2 ? o : o.nextSibling)); } }
      else { const o = under.closest(".sc[data-id]"); if (o && o !== el && o.parentNode === el.parentNode) { const b = o.getBoundingClientRect(); flip([...el.parentNode.children].filter(c => c !== el), () => o.parentNode.insertBefore(el, p.clientX < b.left + b.width / 2 ? o : o.nextSibling)); } }
    }
    follow(p);
  };
  const up = () => {
    if (!st) return; clearTimeout(st.t); const s = st; st = null;
    if (!s.on) return;
    busy = true; lastDrag = Date.now(); s.el.classList.remove("dragging"); s.el.style.transition = "transform .18s ease"; s.el.style.transform = "";
    setTimeout(async () => {
      const ids = s.k === "m" ? $$("#ml .mc").map(c => c.dataset.id) : [...s.el.parentNode.querySelectorAll(".sc[data-id]")].map(c => c.dataset.id);
      try { await store.reorder(ids); } catch (e) { toast("排序儲存失敗"); }
      busy = false;
    }, 200);
  };
  document.addEventListener("touchstart", down, { passive: true });
  document.addEventListener("touchmove", move, { passive: false });
  document.addEventListener("touchend", up); document.addEventListener("touchcancel", up);
  document.addEventListener("mousedown", down); document.addEventListener("mousemove", move); document.addEventListener("mouseup", up);
  document.addEventListener("contextmenu", e => { if (e.target.closest("[data-drag]")) e.preventDefault(); });
})();

// ---- 新版本提示 ----
let swReg = null;
function setupSW() {
  if (!("serviceWorker" in navigator) || !(location.protocol === "https:" || location.hostname === "localhost")) return;
  const hadCtrl = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!hadCtrl || reloading) return; reloading = true; location.reload(); });
  navigator.serviceWorker.register("sw.js").then(r => {
    swReg = r;
    const check = () => { if (r.waiting && navigator.serviceWorker.controller) toast("有新版本可以用了", { action: "更新", act: "doupdate", sticky: true }); };
    check();
    r.addEventListener("updatefound", () => { const w = r.installing; if (w) w.addEventListener("statechange", () => { if (w.state === "installed") check(); }); });
  }).catch(() => { });
}

// ---- 啟動 ----
async function boot() {
  tabs();
  try {
    await store.init();
  } catch (e) {
    $("#view").innerHTML = `<div class="empty">資料庫開啟失敗：${String(e && e.message || e).replace(/</g, "&lt;")}<br>請關掉 App 重開；如果一直發生，請到「設定」匯出備份後告訴我。</div>`;
    return;
  }
  applyTheme();
  render();
  setupSW();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState !== "visible") return;
    if (swReg) swReg.update().catch(() => { });
    try { const n = await store.runRecurring(); if (n) toast(`已自動記上 ${n} 筆固定支出`); } catch (e) { }
  });
}
boot();
