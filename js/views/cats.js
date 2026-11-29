// 分類管理：列出大項與小項，可拖曳排序、點擊編輯
import { mains, subs, txCount, familyIds } from "../store.js";
import { U } from "../state.js";
import { esc, fmt } from "../util.js";
import { ui, tile } from "../icons.js";

export function html() {
  const L = mains(U.catT);
  return `<header class="top"><button class="ib" data-act="go" data-v="settings" aria-label="返回設定">${ui("back")}</button><div class="seg">${[["e", "支出"], ["i", "收入"]].map(([k, t]) => `<button data-act="ct" data-t="${k}" aria-pressed="${U.catT === k}">${t}</button>`).join("")}</div><span class="ib"></span></header>
  <p class="hint pad">按住 ${ui("drag", "tiny")} 拖曳可排序；點分類可改名、換顏色和圖示</p>
  <div id="ml">${L.map(m => {
    const s = subs(m.id), n = txCount(familyIds(m.id));
    return `<section class="card mc" data-id="${m.id}"><div class="mh"><span class="grip" data-drag="m" aria-label="拖曳排序">${ui("drag")}</span><button class="mname" data-act="cedit" data-id="${m.id}">${tile(m.icon, m.color)}<span>${esc(m.name)}</span></button><span class="cnt num">${fmt(n)} 筆</span></div>
    <div class="subs" data-main="${m.id}">${s.map(c => `<button class="sc" data-drag="s" data-id="${c.id}" data-act="cedit">${tile(c.icon, c.color, { size: "xs" })}${esc(c.name)}</button>`).join("")}<button class="sc add" data-act="cnew" data-parent="${m.id}">＋ 小項</button></div></section>`;
  }).join("")}</div>
  <div class="pad"><button class="btn full" data-act="cnew" data-parent="">＋ 新增大項</button></div>`;
}
