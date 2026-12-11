// 設定頁：外觀、預算、固定支出、分類、備份
import { S, pathOf, cat, colorOf, iconOf, curSym } from "../store.js";
import { storageMode } from "../db.js";
import { esc, fmt, money } from "../util.js";
import { ui, tile } from "../icons.js";

export const VERSION = "2.0.2";

function rules() {
  const add = `<button class="row addrow" data-act="addrule">${ui("plus")}<span class="nm">新增固定支出<small>房租、網路費、訂閱這類每月一樣的花費</small></span></button>`;
  if (!S.rules.length) return add + `<div class="row note">新增後，每個月到了那一天會自動記一筆。也可以在記帳時打開「每月」。</div>`;
  return add + [...S.rules].sort((a, b) => a.day - b.day).map(r => {
    const c = cat(r.cat);
    return `<div class="row${r.on ? "" : " off"}">${tile(iconOf(c), colorOf(c))}<span class="nm">${esc(pathOf(r.cat))}<small>每月 ${r.day} 日${r.note ? " · " + esc(r.note) : ""}${r.cur ? " · " + esc(curSym(r.cur)) + r.famt : ""}${r.on ? "" : " · 已暫停"}</small></span><span class="am num${r.t === "i" ? " inc" : ""}">${money(r.amt)}</span>
    <button class="tbtn" data-act="rtog" data-id="${esc(r.id)}">${r.on ? "暫停" : "恢復"}</button><button class="ib sm" data-act="rdel" data-id="${esc(r.id)}" aria-label="刪除這筆固定支出">${ui("trash")}</button></div>`;
  }).join("");
}

export function html() {
  const st = S.settings, th = st.theme || "auto";
  const first = S.tx.length ? S.tx.reduce((m, x) => x.d < m ? x.d : m, "9999") : null;
  return `<header class="top"><h1>設定</h1></header>
  <div class="gh">外觀</div>
  <div class="card pad16"><div class="seg full">${[["auto", "跟隨系統"], ["light", "淺色"], ["dark", "深色"]].map(([k, t]) => `<button data-act="theme" data-th="${k}" aria-pressed="${th === k}">${t}</button>`).join("")}</div></div>
  <div class="gh">預算</div>
  <div class="card list"><label class="row field"><span class="nm">每月預算</span><span class="cur-pre">$</span><input id="budget" inputmode="numeric" pattern="[0-9]*" placeholder="未設定" value="${st.budget ? st.budget : ""}" aria-label="每月預算"></label></div>
  <div class="gh">固定支出</div>
  <div class="card list">${rules()}</div>
  <div class="gh">分類</div>
  <div class="card list"><button class="row" data-act="go" data-v="cats"><span class="nm">分類管理<small>新增、改名、換顏色和圖示、排序</small></span>${ui("right", "sm mut")}</button></div>
  <div class="gh">資料</div>
  <div class="card list">
    <button class="row" data-act="export">${ui("backup")}<span class="nm">匯出備份<small>上次備份：${st.lastBackup ? st.lastBackup.slice(0, 10).replace(/-/g, "/") : "從未在這裡備份"}</small></span></button>
    <button class="row" data-act="import">${ui("upload")}<span class="nm">匯入備份<small>會取代目前所有資料</small></span></button>
    <div class="row note">共 ${fmt(S.tx.length)} 筆紀錄${first ? `，從 ${first.replace(/-/g, "/")} 開始` : ""}。資料只存在這支手機${storageMode() === "idb" ? "" : "（瀏覽器不支援資料庫，改存在本機儲存）"}，不會上傳到任何地方。</div>
  </div>
  <div class="foot">我的記帳本 ${VERSION}</div>`;
}
