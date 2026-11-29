// 統計：純計算，不碰畫面
import { S, mainIdOf } from "./store.js";
import { addMonths, daysIn, shiftD, dayDiff } from "./util.js";

export const inRange = (a, b, t) => S.tx.filter(x => x.d >= a && x.d <= b && (!t || x.t === t));
export const ofMonth = (ym, t) => S.tx.filter(x => x.d.startsWith(ym) && (!t || x.t === t));
export const total = (arr, t) => arr.reduce((s, x) => s + (!t || x.t === t ? x.amt : 0), 0);
export const groupSum = (arr, f) => { const m = new Map(); arr.forEach(x => { const k = f(x); m.set(k, (m.get(k) || 0) + x.amt); }); return m; };
export const byMain = arr => groupSum(arr, x => mainIdOf(x.cat));
export const byLeaf = arr => groupSum(arr, x => x.cat);
export const sorted = m => [...m.entries()].sort((a, b) => b[1] - a[1]);

// 統計頁的期間：m 月、6 近六個月、y 年、c 自訂；off = 0 本期、-1 上一期
export function period(ST, ym, off) {
  const F = m => m + "-01", L = m => m + "-" + String(daysIn(m)).padStart(2, "0");
  if (ST.p === "m") { const m = addMonths(ym, off); return [F(m), L(m)]; }
  if (ST.p === "6") return [F(addMonths(ym, -5 + 6 * off)), L(addMonths(ym, 6 * off))];
  if (ST.p === "y") { const y = +ym.slice(0, 4) + off; return [y + "-01-01", y + "-12-31"]; }
  const s = ST.from || F(ym), e = ST.to || L(ym), n = dayDiff(s, e) + 1;
  return [shiftD(s, n * off), shiftD(e, n * off)];
}

// 合併太小的扇形（< 2.5%）成「其他 N 項」
export function mergeSmall(items, tot, th = .025) {
  const small = items.filter(([, v]) => v / tot < th);
  if (small.length < 2) return items.map(([k, v]) => [k, v, false]);
  return [...items.filter(([, v]) => v / tot >= th).map(([k, v]) => [k, v, false]), ["__rest:" + small.length, small.reduce((a, [, v]) => a + v, 0), true]];
}
