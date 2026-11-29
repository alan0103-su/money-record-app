import { tint } from "./util.js";

// 分類圖示（24×24 線條）
export const ICONS = {
  "早餐": '<path d="M5 10C3 7 5 4 8 4h8c3 0 5 3 3 6v9H5z"/>',
  "午餐": '<path d="M3 11h18c0 5-4 9-9 9s-9-4-9-9z"/><path d="M15 3l-3 7M18 4l-4 6"/>',
  "晚餐": '<path d="M6 3v6a2 2 0 0 0 4 0V3M8 3v18M16 21V3c-2 2-3 5-3 8h3"/>',
  "水果": '<path d="M12 7c-3-2-8 0-7 6 1 5 4 8 7 6 3 2 6-1 7-6 1-6-4-8-7-6z"/><path d="M12 7c0-2 1-3 3-4"/>',
  "點心": '<path d="M7 11a5 5 0 1 1 10 0z"/><path d="M7 11l5 10 5-10"/>',
  "飲品": '<path d="M5 8h11v7a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h2a2 2 0 0 1 0 5h-2M8 3v2M12 3v2"/>',
  "咖啡": '<path d="M6 8h10l-1 12H7z"/><path d="M5 8h12M9 4h4"/>',
  "宵夜": '<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>',
  "捷運公車": '<rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14M8 21v-3M16 21v-3"/>',
  "計程車": '<path d="M3 15v-3l2-5h14l2 5v3z"/><path d="M3 12h18"/><circle cx="7.5" cy="17" r="1.8"/><circle cx="16.5" cy="17" r="1.8"/>',
  "油資": '<path d="M5 21V4a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v17M4 21h11M5 9h9M14 8l3 2v7a1.5 1.5 0 0 0 3 0V9l-2-2"/>',
  "停車": '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M10 17V8h3a2.5 2.5 0 0 1 0 5h-3"/>',
  "高鐵火車": '<rect x="6" y="3" width="12" height="14" rx="4"/><path d="M6 11h12M9 17l-1 4M15 17l1 4"/>',
  "機車": '<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17h6l3-7h3M14 6h3l1 4M9 11h5"/>',
  "飛機": '<path d="M10 14l-6 2v-2l6-4V5a2 2 0 0 1 4 0v5l6 4v2l-6-2v4l2 2v1l-4-1-4 1v-1l2-2z"/>',
  "衣物": '<path d="M8 3L3 7l3 3 2-1v12h8V9l2 1 3-3-5-4a4 3 0 0 1-8 0z"/>',
  "日用品": '<path d="M3 4h3l2 11h10l2-8H7"/><circle cx="9" cy="19" r="1.6"/><circle cx="17" cy="19" r="1.6"/>',
  "購物袋": '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  "3C": '<rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M11 18h2"/>',
  "電腦": '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
  "美妝": '<path d="M9 21v-8h6v8zM10 13V8l2-4 2 4v5"/>',
  "電影": '<path d="M3 10h18v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM3 10l1.5-5 15 3L18 10"/>',
  "遊戲": '<path d="M7 7h10a5 5 0 0 1 5 5v2a3 3 0 0 1-5.5 1.5L15 14H9l-1.5 1.5A3 3 0 0 1 2 14v-2a5 5 0 0 1 5-5z"/><path d="M8 10v3M6.5 11.5h3M16 11h.01M18 13h.01"/>',
  "音樂": '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  "旅遊": '<path d="M21 3L3 10l7 3 3 7z"/><path d="M10 13L21 3"/>',
  "聚會": '<path d="M5 4h14l-7 8zM12 12v8M8 20h8"/>',
  "健身": '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
  "運動": '<circle cx="12" cy="12" r="9"/><path d="M12 3c3 3 3 15 0 18M3 12h18M5.5 6c4 2 9 2 13 0M5.5 18c4-2 9-2 13 0"/>',
  "房租": '<path d="M4 11l8-7 8 7M6 10v10h12V10"/><path d="M10 20v-6h4v6"/>',
  "水電瓦斯": '<path d="M12 3s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12z"/><path d="M13 10l-3 5h4l-3 4"/>',
  "網路電話": '<path d="M3 9a14 14 0 0 1 18 0M6 13a9 9 0 0 1 12 0M9 17a4 4 0 0 1 6 0M12 20h.01"/>',
  "家具家電": '<path d="M7 3h10l3 9H4zM12 12v8M8 21h8"/>',
  "寵物": '<circle cx="5" cy="10" r="2"/><circle cx="9" cy="5" r="2"/><circle cx="15" cy="5" r="2"/><circle cx="19" cy="10" r="2"/><path d="M12 11c-3 0-6 4-6 7 0 2 2 3 6 2 4 1 6 0 6-2 0-3-3-7-6-7z"/>',
  "看診": '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
  "藥品": '<rect x="2" y="8" width="20" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M9 9l6 6"/>',
  "保健": '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
  "書籍": '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>',
  "課程": '<path d="M2 9l10-5 10 5-10 5zM6 11.5V16c3 3 9 3 12 0v-4.5"/>',
  "訂閱": '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9l5 3-5 3z"/>',
  "保險": '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  "稅費": '<path d="M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21z"/><path d="M10 8h4M10 12h4"/>',
  "雜項": '<circle cx="12" cy="12" r="9"/><path d="M8 12h.01M12 12h.01M16 12h.01"/>',
  "薪水": '<circle cx="12" cy="12" r="9"/><path d="M9 9h6M9 12h6M12 9v8"/>',
  "獎金": '<rect x="4" y="9" width="16" height="11" rx="1"/><path d="M3 9h18M12 9v11M12 9c-3 0-4-4-1-4 2 0 1 4 1 4zM12 9c3 0 4-4 1-4-2 0-1 4-1 4z"/>',
  "投資": '<path d="M3 20h18M5 15l5-5 4 3 6-7M15 6h5v5"/>',
  "其他": '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9z"/>'
};
export const ICON_KEYS = Object.keys(ICONS);
export const hasIcon = k => Object.prototype.hasOwnProperty.call(ICONS, k);

// 介面圖示
const UI = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  pie: '<path d="M12 3a9 9 0 1 0 9 9h-9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
  bars: '<path d="M5 20v-8M10 20V6M15 20v-5M20 20V9"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  left: '<path d="M14 6l-6 6 6 6"/>',
  right: '<path d="M10 6l6 6-6 6"/>',
  down: '<path d="M7 10l5 5 5-5"/>',
  sort: '<path d="M7 4v16M4 7l3-3 3 3M17 20V4M14 17l3 3 3-3"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  drag: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  backup: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  upload: '<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'
};
export const ui = (k, cls = "", label) =>
  `<svg class="i ${cls}" viewBox="0 0 24 24" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${UI[k] || ""}</svg>`;

// 分類方塊：底色為分類色的淡色，選中時用重點色
export const tile = (iconKey, color, { on = false, size = "" } = {}) => {
  const p = hasIcon(iconKey) ? ICONS[iconKey] : ICONS["雜項"];
  const bg = on ? "var(--acc)" : tint(color || "#9a9a9a", .22);
  return `<span class="tile ${size}${on ? " on" : ""}" style="background:${bg}"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg></span>`;
};
