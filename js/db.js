// 儲存層：優先用 IndexedDB；不支援時退回 localStorage（整份存）
const NAME = "money-record", VER = 1, LS = "mr-fallback";
let db = null, mode = "idb", lsCache = null;

const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const done = t => new Promise((ok, no) => { t.oncomplete = () => ok(); t.onerror = t.onabort = () => no(t.error || new Error("tx aborted")); });

export async function open() {
  try {
    if (!self.indexedDB) throw new Error("no idb");
    db = await new Promise((ok, no) => {
      const r = indexedDB.open(NAME, VER);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains("tx")) d.createObjectStore("tx", { keyPath: "id" });
        if (!d.objectStoreNames.contains("kv")) d.createObjectStore("kv", { keyPath: "k" });
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
      r.onblocked = () => no(new Error("blocked"));
    });
  } catch (e) {
    mode = "ls";
  }
  return mode;
}
export const storageMode = () => mode;

function lsLoad() {
  if (!lsCache) { try { lsCache = JSON.parse(localStorage.getItem(LS)) || null; } catch (e) { lsCache = null; } }
  if (!lsCache) lsCache = { tx: [], kv: {} };
  return lsCache;
}
function lsSave() { localStorage.setItem(LS, JSON.stringify(lsCache)); }

export async function loadAll() {
  if (mode === "ls") { const o = lsLoad(); return { tx: o.tx.slice(), kv: { ...o.kv } }; }
  const t = db.transaction(["tx", "kv"]);
  const [tx, kvs] = await Promise.all([req(t.objectStore("tx").getAll()), req(t.objectStore("kv").getAll())]);
  const kv = {}; kvs.forEach(x => kv[x.k] = x.v);
  return { tx, kv };
}

export async function putTx(list) {
  if (!list.length) return;
  if (mode === "ls") {
    const o = lsLoad(), m = new Map(o.tx.map(x => [x.id, x]));
    list.forEach(x => m.set(x.id, x)); o.tx = [...m.values()]; lsSave(); return;
  }
  const t = db.transaction("tx", "readwrite"), s = t.objectStore("tx");
  list.forEach(x => s.put(x));
  await done(t);
}

export async function delTx(ids) {
  if (!ids.length) return;
  if (mode === "ls") { const o = lsLoad(), k = new Set(ids); o.tx = o.tx.filter(x => !k.has(x.id)); lsSave(); return; }
  const t = db.transaction("tx", "readwrite"), s = t.objectStore("tx");
  ids.forEach(id => s.delete(id));
  await done(t);
}

export async function setKV(obj) {
  if (mode === "ls") { const o = lsLoad(); Object.assign(o.kv, JSON.parse(JSON.stringify(obj))); lsSave(); return; }
  const t = db.transaction("kv", "readwrite"), s = t.objectStore("kv");
  for (const k in obj) s.put({ k, v: obj[k] });
  await done(t);
}

// 整份取代（匯入、首次轉換時用），在同一個交易裡完成
export async function replaceAll(tx, kv) {
  if (mode === "ls") { lsCache = { tx: tx.slice(), kv: JSON.parse(JSON.stringify(kv)) }; lsSave(); return; }
  const t = db.transaction(["tx", "kv"], "readwrite"), a = t.objectStore("tx"), b = t.objectStore("kv");
  a.clear(); b.clear();
  tx.forEach(x => a.put(x));
  for (const k in kv) b.put({ k, v: kv[k] });
  await done(t);
}
