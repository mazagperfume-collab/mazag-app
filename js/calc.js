/* ============================================================
   الحسابات: تكلفة التركيبة، الربح، إجماليات الأوردرات
   ============================================================ */

export function round2(n) {
  const v = Number(n);
  if (!isFinite(v)) return 0;
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

/** تكلفة الجرام من صنف سائل/بودرة */
export function costPerGram(item) {
  if (!item) return 0;
  const cost = Number(item.unitCost) || 0;
  switch (item.unit) {
    case 'كيلو':
      return cost / 1000;
    case 'جرام':
      return cost;
    case 'لتر':
      return cost / 1000;
    case 'مل':
      return cost;
    default:
      return cost;
  }
}

/** تكلفة المليلتر */
export function costPerMl(item) {
  return costPerGram(item);
}

export function itemsMap(items) {
  const map = new Map();
  (items || []).forEach((item) => {
    if (item && item.id) map.set(item.id, item);
  });
  return map;
}

/**
 * تكلفة زجاجة واحدة من التركيبة.
 * كل الكميات محسوبة على أساس 1 مل ≈ 1 جرام.
 */
export function blendCost(blend, map) {
  const bottleMl = Number(blend.bottleMl) || 0;
  const oilPct = Number(blend.oilPct) || 0;
  const oilMl = (bottleMl * oilPct) / 100;
  const alcoholMl = Math.max(0, bottleMl - oilMl);
  const warnings = [];

  let oil = 0;
  if (blend.oilItemId) {
    const oilItem = map.get(blend.oilItemId);
    if (oilItem) {
      oil = oilMl * costPerGram(oilItem);
    } else {
      warnings.push('الزيت المختار مش موجود في المخزون');
    }
  } else if (Number(blend.oilPricePerKg) > 0) {
    oil = (oilMl / 1000) * Number(blend.oilPricePerKg);
  } else {
    warnings.push('مفيش زيت محدد للتركيبة');
  }

  let alcohol = 0;
  if (blend.alcoholItemId) {
    const alcoholItem = map.get(blend.alcoholItemId);
    if (alcoholItem) {
      alcohol = alcoholMl * costPerMl(alcoholItem);
    } else {
      warnings.push('الكحول المختار مش موجود في المخزون');
    }
  }

  let bottle = 0;
  if (blend.bottleItemId) {
    const bottleItem = map.get(blend.bottleItemId);
    if (bottleItem) {
      bottle = Number(bottleItem.unitCost) || 0;
    } else {
      warnings.push('البرطمان المختار مش موجود في المخزون');
    }
  }

  let pack = 0;
  [blend.boxItemId, blend.stickerItemId].forEach((id) => {
    if (!id) return;
    const packItem = map.get(id);
    if (packItem) {
      pack += Number(packItem.unitCost) || 0;
    } else {
      warnings.push('صنف تغليف مش موجود في المخزون');
    }
  });

  const total = round2(oil + alcohol + bottle + pack);
  return {
    oil: round2(oil),
    alcohol: round2(alcohol),
    bottle: round2(bottle),
    pack: round2(pack),
    total,
    oilMl: round2(oilMl),
    alcoholMl: round2(alcoholMl),
    warnings,
  };
}

export function blendProfit(blend, map) {
  const cost = blendCost(blend, map);
  const price = Number(blend.price) || 0;
  const profit = round2(price - cost.total);
  const margin = price > 0 ? (profit / price) * 100 : 0;
  return { cost: cost.total, price, profit, margin, detail: cost };
}

/* ---------- الأوردرات ---------- */

export function lineTotal(line) {
  const qty = Number(line.qty) || 0;
  const price = Number(line.price) || 0;
  return round2(qty * price);
}

export function orderSubtotal(order) {
  const lines = Array.isArray(order && order.lines) ? order.lines : [];
  return round2(lines.reduce((sum, line) => sum + lineTotal(line), 0));
}

export function orderTotal(order) {
  const discount = Number(order && order.discount) || 0;
  return round2(Math.max(0, orderSubtotal(order) - discount));
}

export function orderQty(order) {
  const lines = Array.isArray(order && order.lines) ? order.lines : [];
  return lines.reduce((sum, line) => sum + (Number(line.qty) || 0), 0);
}

export function sortOrdersDesc(orders) {
  return [...(orders || [])].sort((a, b) => {
    const da = String(a.date || '');
    const db = String(b.date || '');
    if (da !== db) return da < db ? 1 : -1;
    return String(b.number || 0).localeCompare(String(a.number || 0), 'en', { numeric: true });
  });
}

export function monthSales(orders, date = new Date()) {
  const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  const inMonth = (orders || []).filter((order) => String(order.date || '').slice(0, 7) === key);
  const total = round2(inMonth.reduce((sum, order) => sum + orderTotal(order), 0));
  const paid = round2(
    inMonth.filter((order) => order.paid).reduce((sum, order) => sum + orderTotal(order), 0)
  );
  return { total, paid, count: inMonth.length };
}

export function unpaidTotal(orders) {
  const rows = (orders || []).filter((order) => !order.paid);
  return {
    total: round2(rows.reduce((sum, order) => sum + orderTotal(order), 0)),
    count: rows.length,
  };
}

export function stockValue(items) {
  return round2(
    (items || []).reduce((sum, item) => sum + (Number(item.qty) || 0) * (Number(item.unitCost) || 0), 0)
  );
}

export function isLow(item) {
  const threshold = Number(item && item.low) || 0;
  if (threshold <= 0) return false;
  return (Number(item.qty) || 0) <= threshold;
}

export function lowStock(items) {
  return (items || [])
    .filter(isLow)
    .sort((a, b) => {
      const ra = Number(a.qty) / (Number(a.low) || 1);
      const rb = Number(b.qty) / (Number(b.low) || 1);
      return ra - rb;
    });
}

export function customerStats(orders, customerId) {
  const rows = (orders || []).filter((order) => order.customerId === customerId);
  const total = round2(rows.reduce((sum, order) => sum + orderTotal(order), 0));
  const unpaid = round2(rows.filter((o) => !o.paid).reduce((sum, order) => sum + orderTotal(order), 0));
  return { count: rows.length, total, unpaid };
}

export function nextInvoiceNumber(orders) {
  const max = (orders || []).reduce((acc, order) => {
    const n = Number(order.number) || 0;
    return n > acc ? n : acc;
  }, 1000);
  return max + 1;
}

export function stockUsage(items, blends, orders) {
  // إجمالي عدد الزجاجات المبيعة لكل تركيبة (للاستخدام المستقبلي في التقارير)
  const sold = new Map();
  (orders || []).forEach((order) => {
    (order.lines || []).forEach((line) => {
      if (!line.blendId) return;
      sold.set(line.blendId, (sold.get(line.blendId) || 0) + (Number(line.qty) || 0));
    });
  });
  return sold;
}
