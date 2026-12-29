import { effectiveQty } from "./salesUtils";

function saleKeys(sale) {
  return [sale?.client_ref, sale?.supabase_id, typeof sale?.id === "string" ? sale.id : null].filter(
    Boolean,
  );
}

function primaryKey(sale) {
  return saleKeys(sale)[0] ?? (sale?.id != null ? `local:${sale.id}` : null);
}

export function returRefOf(sale) {
  return saleKeys(sale)[0] ?? null;
}

function returTarget(retur) {
  for (const item of retur.items ?? []) {
    if (item?.retur_dari) return item.retur_dari;
  }
  return null;
}

function normName(name) {
  return (name ?? "").trim().toLowerCase();
}

function sameBuyer(a, b) {
  if (a.pelanggan_id && b.pelanggan_id) return a.pelanggan_id === b.pelanggan_id;
  const na = normName(a.buyer_name);
  return na !== "" && na === normName(b.buyer_name);
}

function unitKey(kode, size, warna) {
  return `${kode ?? ""}|${size ?? ""}|${warna ?? "_"}`;
}

function itemUnits(items) {
  const units = new Map();
  for (const item of items ?? []) {
    if (item?.isRetur) continue;
    if (Array.isArray(item.warna) && item.warna.length > 0) {
      for (const w of item.warna) {
        const k = unitKey(item.kode, item.size, w.nama);
        units.set(k, (units.get(k) ?? 0) + (Number(w.qty) || 0));
      }
    } else {
      const k = unitKey(item.kode, item.size, "_");
      units.set(k, (units.get(k) ?? 0) + (Number(item.qty) || 0));
    }
  }
  return units;
}

function pricedUnits(sale) {
  const units = (sale.items ?? []).flatMap((item) => {
    const rows = item.warna?.length > 0 ? item.warna : [{ nama: "_", qty: item.qty }];
    return rows.map(
      (w) => `${unitKey(item.kode, item.size, w.nama)}|${Number(item.harga) || 0}|${Number(w.qty) || 0}`,
    );
  });
  return units.sort().join("\n");
}

export function sameSaleContents(a, b) {
  return (
    (Number(a.discount) || 0) === (Number(b.discount) || 0) && pricedUnits(a) === pricedUnits(b)
  );
}

function covers(remaining, units) {
  for (const [k, q] of units) if ((remaining.get(k) ?? 0) < q) return false;
  return true;
}

function subtract(remaining, units) {
  for (const [k, q] of units) remaining.set(k, Math.max(0, (remaining.get(k) ?? 0) - q));
}

function time(sale) {
  const t = new Date(sale.created_at ?? sale.date ?? 0).getTime();
  return Number.isNaN(t) ? 0 : t;
}

export function linkReturs(sales, extraReturs = []) {
  const seen = new Set();
  const all = [];
  for (const s of [...(sales ?? []), ...(extraReturs ?? [])]) {
    const k = primaryKey(s);
    if (k && seen.has(k)) continue;
    if (k) seen.add(k);
    all.push(s);
  }

  const candidates = all.filter((s) => s.type !== "retur");
  const remaining = new Map(candidates.map((s) => [s, itemUnits(s.items)]));
  const byKey = new Map();
  for (const s of candidates) {
    for (const k of saleKeys(s)) byKey.set(k, s);
  }

  const retursBySale = new Map();
  const originByRetur = new Map();
  const returs = all.filter((s) => s.type === "retur").sort((a, b) => time(a) - time(b));

  for (const r of returs) {
    const units = itemUnits(r.items);
    const target = returTarget(r);
    let origin = target ? byKey.get(target) : null;
    if (!origin && !target) {
      origin = candidates
        .filter((s) => sameBuyer(s, r) && time(s) <= time(r) && covers(remaining.get(s), units))
        .sort((a, b) => time(b) - time(a))[0];
    }
    if (!origin) continue;
    subtract(remaining.get(origin), units);
    const pk = primaryKey(origin);
    retursBySale.set(pk, [...(retursBySale.get(pk) ?? []), r]);
    originByRetur.set(primaryKey(r), origin);
  }

  return {
    retursFor: (sale) => retursBySale.get(primaryKey(sale)) ?? [],
    originOf: (retur) => originByRetur.get(primaryKey(retur)) ?? null,
  };
}

export function applyReturs(sale, returs) {
  if (!sale || !returs?.length) return sale;
  const left = new Map();
  for (const r of returs) {
    for (const [k, q] of itemUnits(r.items)) left.set(k, (left.get(k) ?? 0) + q);
  }
  const take = (k, have) => {
    const want = left.get(k) ?? 0;
    const cut = Math.min(want, have);
    if (cut > 0) left.set(k, want - cut);
    return have - cut;
  };

  let pcs = 0;
  const items = [];
  for (const item of sale.items ?? []) {
    if (item?.isRetur) {
      items.push(item);
      continue;
    }
    if (Array.isArray(item.warna) && item.warna.length > 0) {
      const warna = item.warna
        .map((w) => {
          const qty = take(unitKey(item.kode, item.size, w.nama), Number(w.qty) || 0);
          pcs += (Number(w.qty) || 0) - qty;
          return { ...w, qty };
        })
        .filter((w) => w.qty > 0);
      if (warna.length > 0) items.push({ ...item, warna });
    } else {
      const before = Number(item.qty) || 0;
      const qty = take(unitKey(item.kode, item.size, "_"), before);
      pcs += before - qty;
      if (qty > 0) items.push({ ...item, qty });
    }
  }

  const returTotal = returs.reduce((s, r) => s + (Number(r.total) || 0), 0);
  const total = (Number(sale.total) || 0) - returTotal;
  let discount = sale.discount ?? 0;
  if (sale.type !== "tukar_tambah" && discount > 0) {
    const subtotal = items.reduce((s, item) => s + effectiveQty(item) * (item.harga ?? 0), 0);
    discount = Math.max(0, subtotal - total);
  }

  return {
    ...sale,
    items,
    total,
    discount,
    retur_info: { count: returs.length, pcs, total: returTotal },
  };
}

export function buildReturView(sales, extraReturs = []) {
  const links = linkReturs(sales, extraReturs);
  return {
    viewOf: (sale) => (sale?.type === "retur" ? sale : applyReturs(sale, links.retursFor(sale))),
    originOf: links.originOf,
  };
}
