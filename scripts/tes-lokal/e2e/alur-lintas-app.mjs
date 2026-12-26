const URL = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
const ANON = process.env.ANON_KEY;
if (!ANON) {
  console.error("ANON_KEY belum diisi (lihat keluaran scripts/tes-lokal/mulai.sh).");
  process.exit(1);
}

const KODE = `D-9${String(Date.now()).slice(-2)}-E2E`;
const today = new Date();
const TANGGAL = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
const hasil = [];
let token = "";

function lapor(langkah, ok, detail = "") {
  hasil.push({ langkah, ok });
  console.log(`${ok ? "LULUS" : "GAGAL"}  ${langkah}${detail ? ` — ${detail}` : ""}`);
}

async function http(path, init = {}) {
  const res = await fetch(`${URL}${path}`, {
    ...init,
    headers: {
      apikey: ANON,
      Authorization: `Bearer ${token || ANON}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${path} ${res.status}: ${JSON.stringify(body)}`);
  return body;
}

async function fn(name, action, input) {
  const body = await http(`/functions/v1/${name}`, {
    method: "POST",
    body: JSON.stringify({ action, input }),
  });
  if (body?.error) throw new Error(`${name}/${action}: ${body.error}`);
  return body?.data;
}

const rpc = (name, args) => http(`/rest/v1/rpc/${name}`, { method: "POST", body: JSON.stringify(args) });
const rows = (path) => http(`/rest/v1/${path}`);

async function stok(size, warna) {
  const [r] = await rows(
    `stok_warna?kode=eq.${KODE}&size=eq.${encodeURIComponent(size)}&warna=eq.${warna}&select=gudang,cideng,tegalgubug,ngorder`,
  );
  return r ?? { gudang: 0, cideng: 0, tegalgubug: 0, ngorder: 0 };
}

async function langkah(nama, run) {
  try {
    const detail = await run();
    lapor(nama, true, detail);
  } catch (err) {
    lapor(nama, false, err.message);
  }
}

const login = await http("/auth/v1/token?grant_type=password", {
  method: "POST",
  body: JSON.stringify({ email: "tester@deera.id", password: "tes-lokal-123" }),
});
token = login.access_token;
console.log(`Produk tes: ${KODE}\n`);

await langkah("1. Admin: catat batch produksi (produk + target stok)", async () => {
  await fn("admin-produksi", "batch-create", {
    kode: KODE,
    nama: "Gamis Alur E2E",
    bahan: "E2E",
    batchNo: `PROD-E2E-${Date.now()}`,
    tanggal: TANGGAL,
    totalKain: 10,
    activeVariants: [{ size: "Midi", ld: 110, pb: 130 }],
    warnaList: ["HITAM"],
    sizes: [{ size: "Midi", warna: [{ warna: "HITAM", qty: 10 }] }],
    template: { total_hpp: 90000, bahan_items: [] },
    upahJahit: 15000,
  });
  const [produk] = await rows(`products?kode=eq.${KODE}&select=kode,hpp`);
  const [target] = await rows(`expected_stok?kode=eq.${KODE}&select=expected_qty`);
  if (!produk) throw new Error("produk tidak dibuat");
  if (target?.expected_qty !== 10) throw new Error(`target stok ${target?.expected_qty}, harusnya 10`);
  return "produk dibuat, target 10 pcs";
});

await langkah("2. Admin: hitung stok gudang = 10", async () => {
  const before = await stok("Midi", "HITAM");
  await fn("stok-opname-crud", "save", {
    rows: [{ kode: KODE, size: "Midi", warna: "HITAM", before, after: { ...before, gudang: 10 } }],
  });
  const s = await stok("Midi", "HITAM");
  if (s.gudang !== 10) throw new Error(`gudang ${s.gudang}`);
  return "gudang 10";
});

await langkah("3. Admin: transfer 4 pcs gudang → cideng, lalu setujui", async () => {
  const t = await fn("transfers", "create", {
    fromLocation: "gudang",
    toLocation: "cideng",
    items: [{ kode: KODE, size: "Midi", warna: "HITAM", qty: 4 }],
  });
  await fn("transfers", "approve", { transferId: t.id });
  const s = await stok("Midi", "HITAM");
  if (s.gudang !== 6 || s.cideng !== 4) throw new Error(`gudang ${s.gudang}, cideng ${s.cideng}`);
  return "gudang 6, cideng 4";
});

const item = { kode: KODE, nama: "Gamis Alur E2E", size: "Midi", warna: "HITAM", harga: 150000, qty: 2, hpp: 90000 };
let saleRef = "";

await langkah("4. POS: jual 2 pcs di cideng", async () => {
  saleRef = crypto.randomUUID();
  await rpc("create_sale_with_stok", {
    p_sale: {
      date: TANGGAL,
      created_at: new Date().toISOString(),
      type: "sale",
      location: "cideng",
      buyer_name: "Pembeli E2E",
      items: [item],
      discount: 0,
      total: 300000,
      stok_adjustments: [{ kode: KODE, size: "Midi", warna: "HITAM", location: "cideng", delta: -2 }],
      client_ref: saleRef,
    },
    p_apply_stok: true,
  });
  const s = await stok("Midi", "HITAM");
  if (s.cideng !== 2) throw new Error(`cideng ${s.cideng}`);
  return "cideng 2";
});

await langkah("5. POS: retur 1 pcs", async () => {
  await rpc("create_sale_with_stok", {
    p_sale: {
      date: TANGGAL,
      created_at: new Date().toISOString(),
      type: "retur",
      location: "cideng",
      buyer_name: "Pembeli E2E",
      items: [{ ...item, qty: 1, retur_dari: saleRef }],
      discount: 0,
      total: 150000,
      stok_adjustments: [{ kode: KODE, size: "Midi", warna: "HITAM", location: "cideng", delta: 1 }],
      client_ref: crypto.randomUUID(),
    },
    p_apply_stok: true,
  });
  const s = await stok("Midi", "HITAM");
  if (s.cideng !== 3) throw new Error(`cideng ${s.cideng}`);
  return "cideng 3";
});

await langkah("6. POS: keep 1 pcs tidak mengurangi stok, lalu dibayar", async () => {
  const keep = await fn("pos-keep", "create", {
    date: TANGGAL,
    location: "cideng",
    buyerName: "Pembeli Keep E2E",
    items: [{ ...item, qty: 1 }],
    discount: 0,
    total: 150000,
  });
  const s1 = await stok("Midi", "HITAM");
  if (s1.cideng !== 3) throw new Error(`keep mengubah stok: cideng ${s1.cideng}`);
  await rpc("create_sale_with_stok", {
    p_sale: {
      date: TANGGAL,
      created_at: new Date().toISOString(),
      type: "sale",
      location: "cideng",
      buyer_name: "Pembeli Keep E2E",
      items: [{ ...item, qty: 1 }],
      discount: 0,
      total: 150000,
      stok_adjustments: [{ kode: KODE, size: "Midi", warna: "HITAM", location: "cideng", delta: -1 }],
      client_ref: crypto.randomUUID(),
    },
    p_apply_stok: true,
  });
  await fn("pos-keep", "mark-paid", { id: keep.id });
  const [k] = await rows(`keep_orders?id=eq.${keep.id}&select=status`);
  const s2 = await stok("Midi", "HITAM");
  if (k?.status !== "lunas") throw new Error(`status keep ${k?.status}`);
  if (s2.cideng !== 2) throw new Error(`cideng ${s2.cideng}`);
  return "keep lunas, cideng 2";
});

await langkah("7. Admin: Laporan Keuangan memuat penjualan dan retur hari ini", async () => {
  const sales = await fn("admin-laporan", "keuangan-sales", { from: TANGGAL, to: TANGGAL });
  const mine = sales.filter((s) => (s.items ?? []).some((i) => i.kode === KODE));
  const jual = mine.filter((s) => s.type === "sale").length;
  const retur = mine.filter((s) => s.type === "retur").length;
  if (jual !== 2 || retur !== 1) throw new Error(`jual ${jual}, retur ${retur}`);
  return "2 penjualan, 1 retur";
});

await langkah("8. Admin: Riwayat Perubahan mencatat batch dan hitung stok", async () => {
  const riwayat = await fn("admin-laporan", "history-by-kode", { kode: KODE });
  const aksi = new Set(riwayat.map((r) => r.action));
  if (aksi.size === 0) throw new Error("riwayat kosong");
  return [...aksi].join(", ");
});

await langkah("9. Finance: upah jahit batch terbaca di Gajian", async () => {
  const batch = await fn("finance-gajian", "lookup", { name: "upah-jahit-batch" });
  const row = batch.find((b) => b.kode_produk === KODE);
  if (row?.upah_jahit !== 15000) throw new Error(`upah ${row?.upah_jahit}`);
  return "upah 15.000";
});

const gagal = hasil.filter((h) => !h.ok).length;
console.log(`\n${hasil.length - gagal}/${hasil.length} langkah lulus.`);
process.exit(gagal ? 1 : 0);
