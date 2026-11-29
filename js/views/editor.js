// 分類編輯：新增／改名／換顏色與圖示／刪除（有紀錄時先搬移）
import { cat, mains, subs, leaves, pathOf, txCount, familyIds, canDeleteMain, nameTaken, addCat, updateCat, deleteCat, COLORS, S } from "../store.js";
import { $, esc, clean, fmt } from "../util.js";
import { ui, tile, ICON_KEYS } from "../icons.js";

let E = null;
export const isOpen = () => !!E;
export const reset = () => { E = null; };

export function open(id, parent, t) {
  if (id) {
    const c = cat(id); if (!c) return "";
    E = { id, t: c.t, parent: c.parent, name: c.name, icon: c.icon, color: c.color, arm: false, msg: "" };
  } else {
    const p = parent ? cat(parent) : null;
    E = { id: null, t: p ? p.t : t, parent: p ? p.id : null, name: "", icon: p ? p.icon : "雜項", color: p ? p.color : COLORS[mains(t).length % COLORS.length], arm: false, msg: "" };
  }
  return html();
}

function delSection() {
  const c = cat(E.id), fam = familyIds(E.id), n = txCount(fam), ns = subs(E.id).length;
  const nr = S.rules.filter(r => fam.includes(r.cat)).length;
  if (!canDeleteMain(c)) return `<p class="hint pad">至少要保留一個大項，所以這個不能刪。</p>`;
  const what = ns ? `（含 ${ns} 個小項）` : "";
  if (n > 0) {
    const opts = leaves(E.t).filter(l => !fam.includes(l.id));
    if (!opts.length) return `<p class="hint pad">沒有其他分類可以接收這些紀錄，先新增一個分類再刪。</p>`;
    return `<div class="dbox"><p>這個分類${what}有 <b>${fmt(n)}</b> 筆紀錄${nr ? `、${nr} 筆固定支出` : ""}。刪除前要把它們移到：</p><select id="cmove" aria-label="移到哪個分類">${opts.map(o => `<option value="${o.id}"${o.id === E.moveTo ? " selected" : ""}>${esc(pathOf(o.id))}</option>`).join("")}</select><button class="btn danger full" data-act="cdel">${E.arm ? "再按一次：移過去並刪除" : "移過去並刪除"}</button></div>`;
  }
  return `<div class="dbox"><button class="btn danger full" data-act="cdel">${E.arm ? "再按一次確認刪除" : "刪除這個分類" + what}</button></div>`;
}

export function html() {
  const title = E.id ? "編輯分類" : E.parent ? `新增「${esc(cat(E.parent).name)}」的小項` : "新增大項";
  return `<div class="sh-h"><button class="tbtn" data-act="shclose">取消</button><b>${title}</b><button class="tbtn acc" data-act="csave">儲存</button></div>
  <div class="ced"><div class="prev">${tile(E.icon, E.color, { size: "l" })}<input id="cname" maxlength="8" value="${esc(E.name)}" placeholder="名稱（最多 8 個字）" autocomplete="off" aria-label="分類名稱"></div>
  <div class="msg" id="cmsg">${esc(E.msg)}</div>
  ${!E.parent ? `<div class="gh">顏色${E.id && subs(E.id).length ? "（小項會跟著換）" : ""}</div><div class="sw">${COLORS.map(c => `<button data-act="ccol" data-c="${c}" style="background:${c}" aria-pressed="${E.color === c}" aria-label="顏色 ${c}"></button>`).join("")}</div>` : ""}
  <div class="gh">圖示</div><div class="ig">${ICON_KEYS.map(k => `<button data-act="cico" data-k="${esc(k)}" aria-pressed="${E.icon === k}" aria-label="${esc(k)}">${tile(k, E.color, { on: E.icon === k })}</button>`).join("")}</div>
  ${E.id ? delSection() : ""}</div>`;
}

const rerender = () => { E.name = $("#cname").value; const m = $("#cmove"); if (m) E.moveTo = m.value; $("#sheetc").innerHTML = html(); };

export const A = {
  ccol: el => { E.color = el.dataset.c; rerender(); return false; },
  cico: el => { E.icon = el.dataset.k; rerender(); return false; },
  csave: async () => {
    const name = clean($("#cname").value).slice(0, 8);
    E.name = $("#cname").value;
    if (!name) { E.msg = "請輸入名稱"; rerender(); return false; }
    if (nameTaken(E.t, E.parent, name, E.id)) { E.msg = "已經有同名的分類"; rerender(); return false; }
    if (E.id) await updateCat(E.id, { name, icon: E.icon, color: E.color });
    else await addCat({ t: E.t, name, parent: E.parent, icon: E.icon, color: E.color });
    return "closesheet";
  },
  cdel: async () => {
    if (!E.arm) { E.arm = true; rerender(); return false; }
    const sel = $("#cmove");
    await deleteCat(E.id, sel ? sel.value : null);
    return "closesheet";
  }
};
