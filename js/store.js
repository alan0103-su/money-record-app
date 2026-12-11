// 資料模型與商業邏輯：分類（有固定 ID）、帳目、固定支出、設定、備份
import * as db from "./db.js";
import { clean, uid, newTxId, today, addMonths, daysIn, pad, round2 } from "./util.js";
import { hasIcon } from "./icons.js";

export const COLORS = ["#d9897a", "#8fb3c9", "#e3c07e", "#a89bc4", "#8fbf9f", "#e0a77a", "#8c9bb8", "#b5b0a6", "#c9a0b4", "#7fa7a0", "#c7b48a", "#9db0c9"];
// [代碼, 名稱, 符號, 預設匯率（約略值，記帳時可改）]
export const CURRENCIES = [["TWD", "新台幣", "NT$", 1], ["JPY", "日圓", "¥", 0.21], ["USD", "美元", "US$", 32], ["EUR", "歐元", "€", 35], ["KRW", "韓元", "₩", 0.023], ["CNY", "人民幣", "CN¥", 4.4], ["HKD", "港幣", "HK$", 4.1], ["THB", "泰銖", "฿", 0.95], ["GBP", "英鎊", "£", 41], ["SGD", "新加坡幣", "S$", 24], ["AUD", "澳幣", "A$", 21], ["VND", "越南盾", "₫", 0.0013]];
export const curInfo = c => CURRENCIES.find(x => x[0] === c);
export const curSym = c => (curInfo(c) || [c, c, c + " "])[2];
export const rateOf = c => c === "TWD" ? 1 : (S.settings.rates && S.settings.rates[c]) || (curInfo(c) || [])[3] || 1;

const V1_DEFAULT = { e: [["飲食", "", ["早餐", "午餐", "晚餐", "水果", "點心", "飲品", "宵夜"]], ["交通", "", ["捷運公車", "計程車", "油資", "停車", "高鐵火車"]], ["購物", "", ["衣物", "日用品", "3C", "美妝"]], ["娛樂", "", ["電影", "遊戲", "旅遊", "聚會"]], ["居家", "", ["房租", "水電瓦斯", "網路電話", "家具家電"]], ["醫療", "", ["看診", "藥品", "保健"]], ["學習", "", ["書籍", "課程"]], ["其他", "", ["雜項"]]], i: [["薪水", "", []], ["獎金", "", []], ["投資", "", []], ["其他", "", []]] };
const MAIN_ICON = { 飲食: "晚餐", 交通: "捷運公車", 購物: "購物袋", 娛樂: "遊戲", 居家: "房租", 生活: "房租", 醫療: "看診", 學習: "書籍", 數位: "3C", 社交: "聚會", 禮物: "獎金" };
const defSettings = () => ({ theme: "auto", budget: 0, lastBackup: null, since: today(), rates: {}, lastCur: "TWD", snooze: null });

export const S = { tx: [], cats: [], settings: defSettings(), rules: [] };
let byId = new Map();
const listeners = [];
export const onChange = f => listeners.push(f);
const emit = () => listeners.forEach(f => f());
const reindex = () => { byId = new Map(S.cats.map(c => [c.id, c])); };

// ---- 分類查詢 ----
export const cat = id => byId.get(id);
export const mains = t => S.cats.filter(c => c.t === t && !c.parent).sort((a, b) => a.ord - b.ord);
export const subs = id => S.cats.filter(c => c.parent === id).sort((a, b) => a.ord - b.ord);
export const mainOf = c => c && c.parent ? byId.get(c.parent) || c : c;
export const hasSubs = c => !!c && S.cats.some(x => x.parent === c.id);
export const leaves = t => mains(t).flatMap(m => { const s = subs(m.id); return s.length ? s : [m]; });
export const firstLeaf = t => leaves(t)[0];
export const colorOf = c => { const m = mainOf(c); return m ? m.color : "#b5b0a6"; };
export const iconOf = c => c ? c.icon : "雜項";
export const nameOf = id => { const c = cat(id); return c ? c.name : "未分類"; };
export const mainIdOf = id => { const m = mainOf(cat(id)); return m ? m.id : id; };
export const pathOf = id => { const c = cat(id); if (!c) return "未分類"; const m = mainOf(c); return m !== c ? m.name + " · " + c.name : c.name; };

// ---- 舊版（v1）資料轉換：分類從名字變成 ID ----
function cleanTx(x) {
  if (!x || (x.t !== "e" && x.t !== "i") || !(+x.amt > 0) || typeof x.d !== "string" || !/^\d{4}-\d\d-\d\d$/.test(x.d)) return null;
  return { id: Number.isFinite(+x.id) ? +x.id : newTxId(), t: x.t, amt: +x.amt, note: String(x.note || "").slice(0, 30), d: x.d };
}

export function fromV1(z) {
  const C = (z.cats && z.cats.C && Array.isArray(z.cats.C.e) && Array.isArray(z.cats.C.i)) ? z.cats.C : V1_DEFAULT;
  const M = (z.cats && z.cats.M && typeof z.cats.M === "object") ? z.cats.M : {};
  const cats = [], find = new Map();
  const iconFor = (name, fb) => { const m = M[name]; if (m && hasIcon(m)) return m; if (hasIcon(name)) return name; return fb; };
  const addMain = (t, name, i) => {
    const c = { id: "c" + uid(), t, name, parent: null, icon: "雜項", color: COLORS[i % 8], ord: i };
    cats.push(c); find.set(t + "|" + name + "|", c.id); return c;
  };
  const addSub = (m, name, j) => {
    const c = { id: "c" + uid(), t: m.t, name, parent: m.id, icon: iconFor(name, m.icon), color: m.color, ord: j };
    cats.push(c); find.set(m.t + "|" + m.name + "|" + name, c.id); return c;
  };
  for (const t of ["e", "i"]) {
    C[t].forEach((row, i) => {
      if (!Array.isArray(row)) return;
      const name = clean(row[0]).slice(0, 8); if (!name || find.has(t + "|" + name + "|")) return;
      const sl = (Array.isArray(row[2]) ? row[2] : []).map(s => clean(s).slice(0, 8)).filter(Boolean);
      const m = addMain(t, name, i);
      m.icon = iconFor(name, MAIN_ICON[name] || (sl[0] && hasIcon(sl[0]) ? sl[0] : t === "i" ? "薪水" : "雜項"));
      [...new Set(sl)].forEach((s, j) => addSub(m, s, j));
    });
  }
  const tx = [];
  (Array.isArray(z.tx) ? z.tx : []).forEach(raw => {
    const x = cleanTx(raw); if (!x) return;
    const cn = clean(raw.cat).slice(0, 8) || "未分類", sn = clean(raw.sub).slice(0, 8);
    let mid = find.get(x.t + "|" + cn + "|");
    if (!mid) mid = addMain(x.t, cn, cats.filter(c => c.t === x.t && !c.parent).length).id;
    let id = mid;
    if (sn) {
      id = find.get(x.t + "|" + cn + "|" + sn);
      if (!id) { const m = cats.find(c => c.id === mid); id = addSub(m, sn, cats.filter(c => c.parent === mid).length).id; }
    }
    x.cat = id; tx.push(x);
  });
  return { cats, tx, rules: [], settings: {} };
}

// ---- 新版（v2）備份檢查 ----
export function fromV2(z) {
  const cats = [], seen = new Set();
  (z.cats || []).forEach(c => {
    if (!c || typeof c.id !== "string" || seen.has(c.id) || (c.t !== "e" && c.t !== "i")) return;
    const name = clean(c.name).slice(0, 8); if (!name) return;
    seen.add(c.id);
    cats.push({ id: c.id.slice(0, 40), t: c.t, name, parent: typeof c.parent === "string" ? c.parent : null, icon: hasIcon(c.icon) ? c.icon : "雜項", color: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : COLORS[0], ord: Number.isFinite(+c.ord) ? +c.ord : 0 });
  });
  const ids = new Map(cats.map(c => [c.id, c]));
  cats.forEach(c => { const p = c.parent && ids.get(c.parent); if (!p || p.parent || p.t !== c.t) c.parent = null; else c.color = p.color; });
  let orphan = {};
  const orphanCat = t => {
    if (!orphan[t]) { const c = { id: "c" + uid(), t, name: "未分類", parent: null, icon: "雜項", color: "#b5b0a6", ord: 999 }; cats.push(c); ids.set(c.id, c); orphan[t] = c.id; }
    return orphan[t];
  };
  const tx = [];
  (z.tx || []).forEach(raw => {
    const x = cleanTx(raw); if (!x) return;
    const c = ids.get(raw.cat); x.cat = c && c.t === x.t ? c.id : orphanCat(x.t);
    if (curInfo(raw.cur) && raw.cur !== "TWD" && +raw.famt > 0) { x.cur = raw.cur; x.famt = +raw.famt; }
    if (typeof raw.rec === "string") x.rec = raw.rec.slice(0, 40);
    tx.push(x);
  });
  for (const t of ["e", "i"]) if (!cats.some(c => c.t === t && !c.parent)) throw new Error("no categories");
  const rules = (Array.isArray(z.rules) ? z.rules : []).filter(r => r && ids.has(r.cat) && +r.amt > 0 && +r.day >= 1 && +r.day <= 31 && /^\d{4}-\d\d$/.test(r.last))
    .map(r => { const o = { id: String(r.id || uid()).slice(0, 40), t: ids.get(r.cat).t, cat: r.cat, amt: +r.amt, note: String(r.note || "").slice(0, 30), day: +r.day, last: r.last, on: r.on !== false }; if (curInfo(r.cur) && r.cur !== "TWD" && +r.famt > 0) { o.cur = r.cur; o.famt = +r.famt; } return o; });
  const st = z.settings || {}, settings = {};
  if (+st.budget >= 0) settings.budget = +st.budget || 0;
  if (st.rates && typeof st.rates === "object") { settings.rates = {}; for (const k in st.rates) if (curInfo(k) && +st.rates[k] > 0) settings.rates[k] = +st.rates[k]; }
  return { cats, tx, rules, settings };
}

export function parseBackup(text) {
  const z = JSON.parse(text);
  if (z && z.v === 2 && Array.isArray(z.cats) && Array.isArray(z.tx)) return fromV2(z);
  if (z && Array.isArray(z.tx)) return fromV1(z);
  throw new Error("not a backup");
}

export function exportData() {
  return { app: "money-record", v: 2, at: new Date().toISOString(), cats: S.cats, tx: S.tx, rules: S.rules, settings: { budget: S.settings.budget, rates: S.settings.rates } };
}

// ---- 啟動：開資料庫，必要時從舊版轉換 ----
export async function init() {
  await db.open();
  let { tx, kv } = await db.loadAll();
  if (kv.schema !== 2) {
    let src = null;
    try { const t = localStorage.getItem("bk-demo-v2"); if (t) src = { tx: JSON.parse(t), cats: JSON.parse(localStorage.getItem("bk-cats-v1") || "null") || undefined }; } catch (e) { src = null; }
    const r = fromV1(src || { tx: [] });
    let th = null; try { th = localStorage.getItem("bk-theme"); } catch (e) { }
    const settings = { ...defSettings(), theme: th === "light" || th === "dark" ? th : "auto" };
    kv = { schema: 2, cats: r.cats, settings, rules: [] };
    tx = r.tx;
    await db.replaceAll(tx, kv);
    // 舊版資料（bk-demo-v2、bk-cats-v1）刻意保留，萬一需要可以還原
  }
  S.tx = tx; S.cats = kv.cats || []; S.settings = { ...defSettings(), ...(kv.settings || {}) }; S.rules = kv.rules || [];
  reindex();
  await tagRuleSources();
  await runRecurring();
  return db.storageMode();
}

export async function applyImport(r) {
  const settings = { ...S.settings, ...r.settings };
  await db.replaceAll(r.tx, { schema: 2, cats: r.cats, settings, rules: r.rules });
  S.tx = r.tx; S.cats = r.cats; S.rules = r.rules; S.settings = settings;
  reindex(); emit();
}

// ---- 帳目 ----
export async function saveTx(x) {
  const i = S.tx.findIndex(t => t.id === x.id);
  if (i >= 0) S.tx[i] = x; else S.tx.push(x);
  await db.putTx([x]); emit();
}
export async function deleteTx(id) { S.tx = S.tx.filter(t => t.id !== id); await db.delTx([id]); emit(); }

// ---- 設定 ----
export async function saveSettings(p) { Object.assign(S.settings, p); await db.setKV({ settings: S.settings }); emit(); }

// ---- 固定支出：每月自動記一筆 ----
export async function runRecurring() {
  const now = today(), cm = now.slice(0, 7), add = [];
  let changed = false;
  for (const r of S.rules) {
    if (!r.on) continue;
    let m = addMonths(r.last, 1), guard = 0;
    while (m <= cm && guard++ < 120) {
      const d = m + "-" + pad(Math.min(r.day, daysIn(m)));
      if (d > now) break;
      const x = { id: newTxId(), t: r.t, amt: r.amt, cat: r.cat, note: r.note || "", d, rec: r.id };
      if (r.cur && r.cur !== "TWD") { x.cur = r.cur; x.famt = r.famt; }
      add.push(x); r.last = m; changed = true; m = addMonths(m, 1);
    }
  }
  if (add.length) { S.tx.push(...add); await db.putTx(add); }
  if (changed) { await db.setKV({ rules: S.rules }); emit(); }
  return add.length;
}
// 2.0.0 建立的固定支出，第一筆沒有標記；找到它補上
async function tagRuleSources() {
  const fix = [];
  S.rules.forEach(r => {
    if (S.tx.some(x => x.rec === r.id)) return;
    const src = S.tx.find(x => !x.rec && x.cat === r.cat && x.amt === r.amt && (x.note || "") === (r.note || "") && x.d.slice(0, 7) === r.last && +x.d.slice(8, 10) === r.day);
    if (src) { src.rec = r.id; fix.push(src); }
  });
  if (fix.length) await db.putTx(fix);
}
export async function addRule(x) {
  const r = { id: uid(), t: x.t, cat: x.cat, amt: x.amt, note: x.note, day: +x.d.slice(8, 10), last: x.d.slice(0, 7), on: true };
  if (x.cur) { r.cur = x.cur; r.famt = x.famt; }
  S.rules.push(r); await db.setKV({ rules: S.rules }); emit(); return r;
}
export async function toggleRule(id) {
  const r = S.rules.find(x => x.id === id); if (!r) return;
  r.on = !r.on;
  if (r.on) { const now = today(), cm = now.slice(0, 7); r.last = +now.slice(8) >= r.day ? cm : addMonths(cm, -1); } // 恢復時不補記暫停期間
  await db.setKV({ rules: S.rules }); emit();
}
export async function deleteRule(id) { S.rules = S.rules.filter(r => r.id !== id); await db.setKV({ rules: S.rules }); emit(); }

// ---- 分類管理 ----
export const txCount = ids => { const s = new Set(ids); return S.tx.filter(x => s.has(x.cat)).length; };
export const familyIds = id => [id, ...subs(id).map(s => s.id)];
const siblings = c => c.parent ? subs(c.parent) : mains(c.t);
export const nameTaken = (t, parent, name, exceptId) => (parent ? subs(parent) : mains(t)).some(c => c.name === name && c.id !== exceptId);

async function saveCats() { reindex(); await db.setKV({ cats: S.cats }); emit(); }
export async function addCat({ t, name, parent, icon, color }) {
  const sib = parent ? subs(parent) : mains(t);
  const c = { id: "c" + uid(), t, name, parent: parent || null, icon: hasIcon(icon) ? icon : "雜項", color: parent ? colorOf(cat(parent)) : (color || COLORS[sib.length % COLORS.length]), ord: sib.reduce((a, x) => Math.max(a, x.ord + 1), 0) };
  S.cats.push(c); await saveCats(); return c;
}
export async function updateCat(id, { name, icon, color }) {
  const c = cat(id); if (!c) return;
  if (name) c.name = name;
  if (icon && hasIcon(icon)) c.icon = icon;
  if (!c.parent && color) { c.color = color; subs(c.id).forEach(s => s.color = color); }
  await saveCats();
}
// 刪除分類（含小項）；有紀錄時先搬到 moveTo
export async function deleteCat(id, moveTo) {
  const ids = new Set(familyIds(id));
  const moved = [];
  if (moveTo) S.tx.forEach(x => { if (ids.has(x.cat)) { x.cat = moveTo; moved.push(x); } });
  S.rules.forEach(r => { if (ids.has(r.cat)) { if (moveTo) r.cat = moveTo; else r.dead = true; } });
  S.rules = S.rules.filter(r => !r.dead);
  S.cats = S.cats.filter(c => !ids.has(c.id));
  if (moved.length) await db.putTx(moved);
  await db.setKV({ rules: S.rules });
  await saveCats();
}
export async function reorder(ids) { ids.forEach((id, i) => { const c = cat(id); if (c) c.ord = i; }); await saveCats(); }
export const canDeleteMain = c => c.parent || mains(c.t).length > 1;
export { siblings, round2 };
