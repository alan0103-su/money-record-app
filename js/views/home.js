// 明細頁：本月摘要、預算、每日花費、分類比例、帳目列表；也可切換成月曆
import { S, cat, colorOf } from "../store.js";
import { U } from "../state.js";
import { ofMonth, total, byMain, sorted } from "../stats.js";
import { esc, fmt, money, ymLabel, monthNo, addMonths, daysIn, today, thisMonth, dayDiff, pad, W } from "../util.js";
import { ui } from "../icons.js";
import { dayList } from "./common.js";

function monthBar() {
  return `<header class="top"><div class="mnav"><button class="ib" data-act="mprev" aria-label="上個月">${ui("left")}</button><label class="mon">${ymLabel(U.month)}${ui("down", "sm")}<input type="month" id="mp" value="${U.month}" aria-label="選擇月份"></label><button class="ib" data-act="mnext" aria-label="下個月">${ui("right")}</button></div><button class="ib" data-act="cal" aria-label="${U.cal ? "切換成列表" : "切換成月曆"}">${ui(U.cal ? "list" : "cal")}</button></header>`;
}

export function backupDue() {
  const st = S.settings;
  if (!S.tx.length) return 0;
  if (st.snooze && st.snooze > today()) return 0;
  const n = dayDiff((st.lastBackup || st.since || today()).slice(0, 10), today());
  return n >= 30 ? n : 0;
}
function banner() {
  const n = backupDue(); if (!n) return "";
  return `<section class="card banner">${ui("bell")}<div class="bt"><b>${S.settings.lastBackup ? `已經 ${n} 天沒備份了` : "還沒有在這裡備份過"}</b><small>資料只存在這支手機上，備份一份比較安心</small></div><button class="btn sm" data-act="export">備份</button><button class="ib sm" data-act="snooze" aria-label="一週後再提醒">${ui("close")}</button></section>`;
}

function summary() {
  const a = ofMonth(U.month), e = total(a, "e"), inc = total(a, "i");
  const pm = addMonths(U.month, -1), pe = total(ofMonth(pm, "e")), d = e - pe;
  const cmp = pe ? `<div class="cmp ${d > 0 ? "up" : "down"}">${d === 0 ? `與 ${monthNo(pm)} 月相同` : (d > 0 ? "▲ 比 " : "▼ 比 ") + monthNo(pm) + " 月" + (d > 0 ? "多 " : "少 ") + money(Math.abs(d))}</div>` : "";
  const incRow = inc ? `<div class="incrow"><span>收入 <b class="num inc">${money(inc)}</b></span><span>結餘 <b class="num">${money(inc - e)}</b></span></div>` : "";
  const B = +S.settings.budget || 0, cur = U.month === thisMonth();
  let bud;
  if (B > 0) {
    const left = B - e, over = left < 0, pct = Math.min(100, e / B * 100), dl = cur ? daysIn(U.month) - +today().slice(8) + 1 : 0;
    bud = `<div class="bud"><div class="brow"><span>預算 <b class="num">${money(B)}</b></span><span class="${over ? "bad" : ""}">${over ? "超支" : "剩"} <b class="num">${money(Math.abs(left))}</b>${cur && !over ? ` · ${dl} 天` : ""}</span></div><div class="bar"><i class="${over ? "over" : ""}" style="width:${pct}%"></i></div>${cur && !over && dl > 0 ? `<div class="hint">平均每天還能花 <b class="num">${money(left / dl)}</b></div>` : ""}</div>`;
  } else bud = cur ? `<button class="link" data-act="go" data-v="settings">設定每月預算 ›</button>` : "";
  const n = daysIn(U.month), per = new Array(n).fill(0);
  a.forEach(x => { if (x.t === "e") per[+x.d.slice(8) - 1] += x.amt; });
  const mx = Math.max(...per, 1), td = cur ? +today().slice(8) : (U.month < thisMonth() ? 99 : 0);
  const bars = per.map((v, i) => `<button class="db${v ? "" : " z"}${i + 1 > td ? " fut" : ""}${cur && i + 1 === td ? " td" : ""}" data-act="day" data-d="${U.month}-${pad(i + 1)}" style="height:${v ? Math.max(8, Math.sqrt(v / mx) * 100) : 4}%" aria-label="${i + 1} 日 ${fmt(v)} 元"></button>`).join("");
  return `<section class="card sum"><div class="lbl">${monthNo(U.month)} 月支出</div><div class="big num">${money(e)}</div>${cmp}${incRow}${bud}<div class="days" aria-label="每日支出">${bars}</div></section>`;
}

function catCard() {
  const a = ofMonth(U.month, "e"), t = total(a); if (!t) return "";
  const it = sorted(byMain(a)), top = it.slice(0, 4), rest = it.slice(4);
  if (rest.length === 1) top.push(rest[0]); else if (rest.length) top.push(["__rest", rest.reduce((s, [, v]) => s + v, 0)]);
  const col = k => k === "__rest" ? "var(--rest)" : colorOf(cat(k));
  const nm = k => k === "__rest" ? `其他 ${rest.length} 項` : esc(cat(k) ? cat(k).name : "未分類");
  return `<section class="card tap" data-act="go" data-v="stats"><div class="lbl rb"><span>分類</span>${ui("right", "sm mut")}</div><div class="stk">${top.map(([k, v]) => `<i style="width:${v / t * 100}%;background:${col(k)}"></i>`).join("")}</div><div class="lg">${top.map(([k, v]) => `<div><s style="background:${col(k)}"></s><span>${nm(k)}</span><b class="num">${Math.round(v / t * 100)}%</b></div>`).join("")}</div></section>`;
}

function calendar() {
  const [y, m] = U.month.split("-").map(Number), first = new Date(y, m - 1, 1).getDay(), n = daysIn(U.month), td = today();
  const a = ofMonth(U.month), per = {};
  a.forEach(x => { if (x.t === "e") per[x.d] = (per[x.d] || 0) + x.amt; });
  let h = `<section class="card cal">` + [...W].map(w => `<div class="w">${w}</div>`).join("");
  for (let k = 0; k < first; k++) h += "<div></div>";
  for (let d = 1; d <= n; d++) {
    const k = U.month + "-" + pad(d), e = per[k] || 0;
    h += `<button class="cell${k === td ? " today" : ""}" data-act="sel" data-d="${k}" aria-pressed="${U.sel === k}"><span>${d}</span><small class="num">${e ? fmt(e) : ""}</small></button>`;
  }
  h += `</section>`;
  const sel = U.sel && U.sel.startsWith(U.month) ? U.sel : null;
  return h + (sel ? dayList(a.filter(x => x.d === sel), { empty: "這天沒有紀錄" }) : `<div class="empty">點選日期，查看當天明細</div>`);
}

export function html() {
  return monthBar() + `<div class="scroll">` + banner() + (U.cal ? calendar() : summary() + catCard() + dayList(ofMonth(U.month))) + `</div>`;
}
