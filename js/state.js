// 畫面狀態（目前在哪一頁、看哪個月份等），不存進資料庫
import { thisMonth } from "./util.js";

export const U = {
  view: "home",      // home | stats | search | settings | cats
  cal: false,        // 明細頁是否顯示月曆
  month: thisMonth(),
  sel: null,         // 月曆選中的日期
  ST: { k: "e", p: "m", ch: "pie", so: 1, from: "", to: "" },
  q: "",
  catT: "e"
};
