/* ============================================================
   التخزين المحلي على الجهاز (IndexedDB)
   ============================================================ */

const DB_NAME = 'mazag';
const DB_VERSION = 1;

export const STORES = ['items', 'blends', 'orders', 'customers', 'settings'];

let dbPromise = null;

export function isSupported() {
  try {
    return typeof indexedDB !== 'undefined' && indexedDB !== null;
  } catch (err) {
    return false;
  }
}

function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!isSupported()) {
      reject(new Error('IndexedDB غير متاح على المتصفح ده'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      STORES.forEach((name) => {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath: name === 'settings' ? 'key' : 'id' });
        }
      });
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => {
        try {
          db.close();
        } catch (err) {
          /* ignore */
        }
        dbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => reject(req.error || new Error('فشل فتح قاعدة البيانات'));
    req.onblocked = () => reject(new Error('قاعدة البيانات مقفولة في تاب تاني'));
  });
  return dbPromise;
}

function keyPath(name) {
  return name === 'settings' ? 'key' : 'id';
}

export async function getAll(name) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, 'readonly');
    const req = tx.objectStore(name).getAll();
    req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
    req.onerror = () => reject(req.error);
  });
}

export async function getOne(name, id) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, 'readonly');
    const req = tx.objectStore(name).get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function put(name, value) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, 'readwrite');
    tx.objectStore(name).put(value);
    tx.oncomplete = () => resolve(value);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function putMany(name, values) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, 'readwrite');
    const store = tx.objectStore(name);
    values.forEach((v) => store.put(v));
    tx.oncomplete = () => resolve(values.length);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function remove(name, id) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, 'readwrite');
    tx.objectStore(name).delete(id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function clearStore(name) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, 'readwrite');
    tx.objectStore(name).clear();
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/* ---------- الإعدادات (مفتاح/قيمة) ---------- */

export async function getSetting(key, fallback = null) {
  const row = await getOne('settings', key);
  if (!row || row.value === undefined) return fallback;
  return row.value;
}

export async function setSetting(key, value) {
  return put('settings', { key, value });
}

/* ---------- استبدال كل البيانات (استيراد) ---------- */

export async function replaceAll(data) {
  const db = await open();
  const names = ['items', 'blends', 'orders', 'customers'];
  return new Promise((resolve, reject) => {
    const tx = db.transaction(names, 'readwrite');
    names.forEach((name) => {
      const store = tx.objectStore(name);
      store.clear();
      const rows = Array.isArray(data[name]) ? data[name] : [];
      rows.forEach((row) => {
        if (row && typeof row === 'object') store.put(row);
      });
    });
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export async function wipeData() {
  const db = await open();
  const names = ['items', 'blends', 'orders', 'customers'];
  return new Promise((resolve, reject) => {
    const tx = db.transaction(names, 'readwrite');
    names.forEach((name) => tx.objectStore(name).clear());
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export { keyPath };
