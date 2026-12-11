/* ============================================================
   حالة التطبيق + عمليات الحفظ
   ============================================================ */

import * as db from './db.js';
import { uid } from './util.js';
import { nextInvoiceNumber, round2 } from './calc.js';

export const DEFAULT_BRAND = {
  name: 'مزاج',
  tagline: 'عطور وتركيبات',
  phone: '',
  address: '',
  taxNumber: '',
  footer: 'شكراً لتعاملكم مع مزاج',
};

export const state = {
  items: [],
  blends: [],
  orders: [],
  customers: [],
  brand: { ...DEFAULT_BRAND },
  ready: false,
};

const listeners = new Set();

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch (err) {
      console.error(err);
    }
  });
}

async function reload(storeName) {
  const rows = await db.getAll(storeName);
  state[storeName] = rows;
  return rows;
}

export async function init() {
  const [items, blends, orders, customers] = await Promise.all([
    db.getAll('items'),
    db.getAll('blends'),
    db.getAll('orders'),
    db.getAll('customers'),
  ]);
  state.items = items;
  state.blends = blends;
  state.orders = orders;
  state.customers = customers;

  const brand = await db.getSetting('brand', null);
  state.brand = { ...DEFAULT_BRAND, ...(brand && typeof brand === 'object' ? brand : {}) };
  state.ready = true;
  emit();
  return state;
}

/* ---------- المخزون ---------- */

export async function saveItem(input) {
  const item = {
    id: input.id || uid('itm_'),
    name: String(input.name || '').trim(),
    type: input.type || 'زيت',
    qty: round2(Number(input.qty) || 0),
    unit: input.unit || 'قطعة',
    unitCost: round2(Number(input.unitCost) || 0),
    low: round2(Number(input.low) || 0),
    updatedAt: Date.now(),
  };
  await db.put('items', item);
  await reload('items');
  emit();
  return item;
}

export async function deleteItem(id) {
  await db.remove('items', id);
  await reload('items');
  emit();
}

/* ---------- التركيبات ---------- */

export async function saveBlend(input) {
  const blend = {
    id: input.id || uid('bld_'),
    name: String(input.name || '').trim(),
    bottleMl: Number(input.bottleMl) || 0,
    oilPct: Number(input.oilPct) || 0,
    oilItemId: input.oilItemId || '',
    oilPricePerKg: Number(input.oilPricePerKg) || 0,
    alcoholItemId: input.alcoholItemId || '',
    bottleItemId: input.bottleItemId || '',
    boxItemId: input.boxItemId || '',
    stickerItemId: input.stickerItemId || '',
    price: round2(Number(input.price) || 0),
    notes: String(input.notes || '').trim(),
    source: input.source || null,
    updatedAt: Date.now(),
  };
  await db.put('blends', blend);
  await reload('blends');
  emit();
  return blend;
}

export async function deleteBlend(id) {
  await db.remove('blends', id);
  await reload('blends');
  emit();
}

/* ---------- العملاء ---------- */

export async function saveCustomer(input) {
  const customer = {
    id: input.id || uid('cus_'),
    name: String(input.name || '').trim(),
    phone: String(input.phone || '').trim(),
    notes: String(input.notes || '').trim(),
    updatedAt: Date.now(),
  };
  await db.put('customers', customer);
  await reload('customers');
  emit();
  return customer;
}

export async function deleteCustomer(id) {
  await db.remove('customers', id);
  await reload('customers');
  emit();
}

export function findCustomer(name, phone) {
  const cleanName = String(name || '').trim();
  const cleanPhone = String(phone || '').replace(/\D/g, '');
  if (!cleanName && !cleanPhone) return null;
  return (
    state.customers.find((c) => cleanPhone && String(c.phone || '').replace(/\D/g, '') === cleanPhone) ||
    state.customers.find((c) => cleanName && String(c.name || '').trim() === cleanName) ||
    null
  );
}

export async function ensureCustomer(name, phone) {
  const existing = findCustomer(name, phone);
  if (existing) return existing;
  return saveCustomer({ name, phone });
}

/* ---------- الأوردرات ---------- */

export async function saveOrder(input) {
  const isNew = !input.id;
  const order = {
    id: input.id || uid('ord_'),
    number: Number(input.number) || (isNew ? nextInvoiceNumber(state.orders) : 1001),
    customerId: input.customerId || '',
    customerName: String(input.customerName || '').trim(),
    customerPhone: String(input.customerPhone || '').trim(),
    date: input.date || new Date().toISOString().slice(0, 10),
    lines: (input.lines || []).map((line) => ({
      blendId: line.blendId || '',
      name: String(line.name || '').trim(),
      qty: Number(line.qty) || 0,
      price: round2(Number(line.price) || 0),
    })),
    discount: round2(Number(input.discount) || 0),
    paid: !!input.paid,
    note: String(input.note || '').trim(),
    updatedAt: Date.now(),
  };
  await db.put('orders', order);
  await reload('orders');
  emit();
  return order;
}

export async function deleteOrder(id) {
  await db.remove('orders', id);
  await reload('orders');
  emit();
}

export async function setOrderPaid(id, paid) {
  const order = state.orders.find((o) => o.id === id);
  if (!order) return;
  await db.put('orders', { ...order, paid: !!paid, updatedAt: Date.now() });
  await reload('orders');
  emit();
}

export function getOrder(id) {
  return state.orders.find((o) => o.id === id) || null;
}

/* ---------- بيانات البراند ---------- */

export async function saveBrand(patch) {
  state.brand = { ...DEFAULT_BRAND, ...state.brand, ...patch };
  await db.setSetting('brand', state.brand);
  emit();
  return state.brand;
}

/* ---------- النسخ الاحتياطي ---------- */

export function exportData() {
  return {
    app: 'mazag',
    schema: 1,
    exportedAt: new Date().toISOString(),
    data: {
      brand: state.brand,
      items: state.items,
      blends: state.blends,
      customers: state.customers,
      orders: state.orders,
    },
  };
}

function normalizeImport(raw) {
  if (!raw || typeof raw !== 'object') throw new Error('الملف مش صالح');
  const payload = raw.data && typeof raw.data === 'object' ? raw.data : raw;
  const out = {
    items: Array.isArray(payload.items) ? payload.items : [],
    blends: Array.isArray(payload.blends) ? payload.blends : [],
    orders: Array.isArray(payload.orders) ? payload.orders : [],
    customers: Array.isArray(payload.customers) ? payload.customers : [],
    brand: payload.brand && typeof payload.brand === 'object' ? payload.brand : null,
  };
  const totalRows =
    out.items.length + out.blends.length + out.orders.length + out.customers.length;
  if (totalRows === 0) throw new Error('الملف مفيهوش أي بيانات');
  return out;
}

export async function importData(raw) {
  const payload = normalizeImport(raw);
  await db.replaceAll(payload);
  if (payload.brand) {
    state.brand = { ...DEFAULT_BRAND, ...payload.brand };
    await db.setSetting('brand', state.brand);
  }
  await Promise.all([reload('items'), reload('blends'), reload('orders'), reload('customers')]);
  emit();
  return {
    items: state.items.length,
    blends: state.blends.length,
    orders: state.orders.length,
    customers: state.customers.length,
  };
}

export async function clearAllData() {
  await db.wipeData();
  await Promise.all([reload('items'), reload('blends'), reload('orders'), reload('customers')]);
  emit();
}

/* ---------- بيانات تجريبية ---------- */

export async function seedDemo() {
  const today = new Date();
  const iso = (d) => {
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
  };
  const daysAgo = (n) => {
    const d = new Date(today);
    d.setDate(d.getDate() - n);
    return iso(d);
  };

  const items = [
    { id: uid('itm_'), name: 'زيت عطر سوفاج', type: 'زيت', qty: 250, unit: 'جرام', unitCost: 4.1, low: 50 },
    { id: uid('itm_'), name: 'زيت عطر بلو شانيل', type: 'زيت', qty: 40, unit: 'جرام', unitCost: 4.5, low: 50 },
    { id: uid('itm_'), name: 'كحول إيثيلي 96%', type: 'كحول', qty: 4, unit: 'لتر', unitCost: 220, low: 1 },
    { id: uid('itm_'), name: 'برطمان 50 مل بخاخ', type: 'برطمان', qty: 36, unit: 'قطعة', unitCost: 18, low: 10 },
    { id: uid('itm_'), name: 'علبة كرتون', type: 'علبة', qty: 28, unit: 'قطعة', unitCost: 6, low: 10 },
    { id: uid('itm_'), name: 'استيكر لوجو مزاج', type: 'استيكر', qty: 120, unit: 'قطعة', unitCost: 1.5, low: 30 },
  ];

  const blends = [
    {
      id: uid('bld_'),
      name: 'سوفاج',
      bottleMl: 50,
      oilPct: 25,
      oilItemId: items[0].id,
      oilPricePerKg: 4100,
      alcoholItemId: items[2].id,
      bottleItemId: items[3].id,
      boxItemId: items[4].id,
      stickerItemId: items[5].id,
      price: 550,
      notes: '',
    },
    {
      id: uid('bld_'),
      name: 'بلو شانيل',
      bottleMl: 50,
      oilPct: 25,
      oilItemId: items[1].id,
      oilPricePerKg: 4500,
      alcoholItemId: items[2].id,
      bottleItemId: items[3].id,
      boxItemId: items[4].id,
      stickerItemId: items[5].id,
      price: 600,
      notes: '',
    },
  ];

  const customers = [
    { id: uid('cus_'), name: 'أحمد مصطفى', phone: '01001234567', notes: '' },
    { id: uid('cus_'), name: 'منى عبد الرحمن', phone: '01112345678', notes: '' },
    { id: uid('cus_'), name: 'كريم السيد', phone: '01223456789', notes: '' },
  ];

  const orders = [
    {
      id: uid('ord_'),
      number: 1001,
      customerId: customers[0].id,
      customerName: customers[0].name,
      customerPhone: customers[0].phone,
      date: daysAgo(9),
      lines: [{ blendId: blends[0].id, name: 'سوفاج', qty: 2, price: 550 }],
      discount: 0,
      paid: true,
      note: '',
    },
    {
      id: uid('ord_'),
      number: 1002,
      customerId: customers[1].id,
      customerName: customers[1].name,
      customerPhone: customers[1].phone,
      date: daysAgo(5),
      lines: [
        { blendId: blends[1].id, name: 'بلو شانيل', qty: 1, price: 600 },
        { blendId: blends[0].id, name: 'سوفاج', qty: 1, price: 550 },
      ],
      discount: 50,
      paid: false,
      note: 'استلام الأسبوع الجاي',
    },
    {
      id: uid('ord_'),
      number: 1003,
      customerId: customers[2].id,
      customerName: customers[2].name,
      customerPhone: customers[2].phone,
      date: daysAgo(2),
      lines: [{ blendId: blends[0].id, name: 'سوفاج', qty: 3, price: 550 }],
      discount: 0,
      paid: false,
      note: '',
    },
    {
      id: uid('ord_'),
      number: 1004,
      customerId: customers[0].id,
      customerName: customers[0].name,
      customerPhone: customers[0].phone,
      date: daysAgo(1),
      lines: [{ blendId: blends[1].id, name: 'بلو شانيل', qty: 2, price: 600 }],
      discount: 0,
      paid: true,
      note: '',
    },
  ];

  await db.putMany('items', items);
  await db.putMany('blends', blends);
  await db.putMany('customers', customers);
  await db.putMany('orders', orders);
  await Promise.all([reload('items'), reload('blends'), reload('orders'), reload('customers')]);
  emit();
}
