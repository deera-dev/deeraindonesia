import { chromium } from "playwright";

const SUPABASE = process.env.SUPABASE_URL ?? "http://127.0.0.1:54321";
const ANON = process.env.ANON_KEY;
const ADMIN = process.env.ADMIN_URL ?? "http://127.0.0.1:5101";
const POS = process.env.POS_URL ?? "http://127.0.0.1:5102";
const FINANCE = process.env.FINANCE_URL ?? "http://127.0.0.1:5103";
const SHOTS = process.env.SHOTS_DIR ?? "";
const KUNCI = process.env.KUNCI === "1";
if (!ANON) {
  console.error("ANON_KEY belum diisi (lihat keluaran scripts/tes-lokal/mulai.sh).");
  process.exit(1);
}

let token = "";
async function rest(path, init = {}) {
  const res = await fetch(`${SUPABASE}${path}`, {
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
token = (
  await rest("/auth/v1/token?grant_type=password", {
    method: "POST",
    body: JSON.stringify({ email: "tester@deera.id", password: "tes-lokal-123" }),
  })
).access_token;

let NO = "";
for (let i = 0; i < 20 && !NO; i++) {
  const n = String(100 + Math.floor(Math.random() * 900));
  const found = await rest(`/rest/v1/products?kode=eq.D-${n}-E2B&select=kode`);
  if (found.length === 0) NO = n;
}
const KODE = `D-${NO}-E2B`;
console.log(`Produk tes: ${KODE}\n`);

async function stok() {
  const [r] = await rest(`/rest/v1/stok_warna?kode=eq.${KODE}&size=eq.Midi&warna=eq.HITAM&select=gudang,cideng`);
  return r ?? { gudang: 0, cideng: 0 };
}
async function expectStok(gudang, cideng) {
  const s = await stok();
  if (s.gudang !== gudang || s.cideng !== cideng)
    throw new Error(`stok gudang ${s.gudang}, cideng ${s.cideng}; harusnya ${gudang} dan ${cideng}`);
  return `gudang ${gudang}, cideng ${cideng}`;
}

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  timezoneId: "Asia/Jakarta",
  locale: "id-ID",
  permissions: ["notifications"],
});
await context.addInitScript(() => {
  try {
    Object.defineProperty(Notification, "permission", { get: () => "granted" });
  } catch {}
});
const page = await context.newPage();
const pageErrors = [];
page.on("pageerror", (e) => pageErrors.push(e.message));
const B = (re) => page.locator("button:visible").filter({ hasText: re });
const V = (sel) => page.locator(sel).locator("visible=true");
const wait = (ms) => page.waitForTimeout(ms);

const hasil = [];
let nomor = 0;
async function langkah(nama, run) {
  nomor += 1;
  try {
    const detail = await run();
    hasil.push(true);
    console.log(`LULUS  ${nomor}. ${nama}${detail ? ` — ${detail}` : ""}`);
  } catch (err) {
    hasil.push(false);
    console.log(`GAGAL  ${nomor}. ${nama} — ${err.message.split("\n")[0]}`);
  }
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${String(nomor).padStart(2, "0")}.png` }).catch(() => {});
}

async function login(base) {
  await page.goto(`${base}/`);
  await wait(2500);
  if (await page.locator('input[type="password"]').count()) {
    await page.locator("input").first().fill("tester");
    await page.locator('input[type="password"]').fill("tes-lokal-123");
    await page.locator('button[type="submit"]').first().click();
    await wait(4000);
  }
}
async function go(base, path) {
  await page.goto(`${base}${path}`);
  await page.waitForLoadState("networkidle", { timeout: 12000 }).catch(() => {});
  await wait(800);
}
const bodyText = async () => (await page.locator("body").innerText()).replace(/\s+/g, " ");

await login(ADMIN);

await langkah("Admin: batch produksi produk baru, 10 pcs Midi HITAM, upah jahit Rp 15.000", async () => {
  await go(ADMIN, "/produksi/batch");
  await B(/Produk Baru/).first().click();
  await wait(1000);
  await B(/Pilih bahan/).first().click();
  await wait(800);
  await page.locator("button:visible").filter({ hasText: /Beli · Rp/ }).first().click();
  await V('input[placeholder="Cth: HITAM"]').fill("HITAM");
  await B(/^Tambah$/).first().click();
  await V('input[placeholder="Cth: OSK"]').fill("E2B");
  await V('input[placeholder="07"]').fill(NO);
  await page.getByLabel("Upah jahit produk").fill("15000");
  await V('input[type="checkbox"]').first().check();
  await page.locator('input[type="number"][placeholder="0"]').last().fill("10");
  await B(/Buat Produk & Batch/).click();
  await wait(3500);
  const [target] = await rest(`/rest/v1/expected_stok?kode=eq.${KODE}&select=expected_qty`);
  const [batch] = await rest(`/rest/v1/produksi_batch?kode_produk=eq.${KODE}&select=upah_jahit`);
  if (target?.expected_qty !== 10) throw new Error(`target ${target?.expected_qty}`);
  if (batch?.upah_jahit !== 15000) throw new Error(`upah jahit ${batch?.upah_jahit}`);
  return "target 10 pcs, upah Rp 15.000";
});

await langkah("Admin: hitung stok Gudang = 10", async () => {
  await go(ADMIN, "/stok/hitung");
  const tutup = B(/Mengerti, tutup/);
  if (await tutup.count()) await tutup.click();
  await V("select").first().selectOption({ index: 1 });
  await wait(1200);
  await page.getByPlaceholder(/Cari kode/).first().fill(KODE);
  await wait(800);
  await page.getByText(KODE, { exact: true }).first().click();
  await wait(1200);
  await V('input[aria-label="HITAM, ukuran Midi"]').fill("10");
  await B(/^Simpan/).last().click();
  await wait(2500);
  return expectStok(10, 0);
});

await langkah("Admin: isi harga jual Midi Rp 150.000", async () => {
  await go(ADMIN, "/stok/produk");
  await page.getByPlaceholder(/Cari kode/).fill(KODE);
  await wait(1000);
  await page.locator("img, div").filter({ hasText: /^—$/ }).first().click();
  await wait(1500);
  await B(/Edit Produk/).click();
  await wait(1500);
  await page.locator('input[placeholder="230000"]').first().fill("150000");
  await B(/^Simpan$/).click();
  await wait(2500);
  const [p] = await rest(`/rest/v1/products?kode=eq.${KODE}&select=variants`);
  const harga = p?.variants?.find((v) => v.size === "Midi")?.harga;
  if (harga !== 150000) throw new Error(`harga ${harga}`);
  return "harga Rp 150.000";
});

await langkah("Admin: transfer 4 pcs Gudang ke Cideng, lalu setujui", async () => {
  await go(ADMIN, "/stok/transfer");
  await B(/Buat Transfer/).first().click();
  await wait(1200);
  await V("select").nth(0).selectOption({ label: "Gudang" });
  await V("select").nth(1).selectOption({ label: "Cideng" });
  await page.getByPlaceholder("Cari kode, ukuran, warna...").fill(KODE);
  await wait(800);
  for (let i = 0; i < 4; i++) await page.getByRole("button", { name: "+", exact: true }).first().click();
  await B(/Buat Surat Jalan/).click();
  await wait(2500);
  await go(ADMIN, "/stok/transfer");
  await B(/Approve|Setujui/).first().click();
  await wait(800);
  await page.locator("button:visible").filter({ hasText: /^(Setuju|Ya)$/ }).last().click();
  await wait(2500);
  return expectStok(6, 4);
});

await login(POS);

async function posCari() {
  await go(POS, "/");
  await wait(1500);
  await page.locator("select").first().selectOption({ label: "Cideng" });
  await wait(800);
  await page.getByPlaceholder(/Cari kode/).fill(KODE);
  await wait(800);
}
async function posTambahHitam(kode, harga, qty) {
  await page.getByPlaceholder(/Cari kode/).fill(kode);
  await wait(800);
  await B(new RegExp(`Midi\\s*Rp ${harga}`)).first().click();
  await wait(800);
  await B(/\d+ pcs/).filter({ hasText: /HITAM/ }).first().click();
  for (let i = 1; i < qty; i++) await B(/^\+$/).last().click();
  await B(/Tambah ke Keranjang/).click();
  await wait(800);
}

await langkah("POS: jual 2 pcs di Cideng", async () => {
  await posCari();
  await posTambahHitam(KODE, "150\\.000", 2);
  await page.getByTestId("quick-bayar-btn").click();
  await wait(2500);
  return expectStok(6, 2);
});

await langkah("POS: retur 1 pcs dari daftar Penjualan", async () => {
  await go(POS, "/penjualan");
  await wait(2000);
  await B(/^Retur$/).first().click();
  await wait(1200);
  if (await B(/^\+$/).last().isEnabled()) await B(/^\+$/).last().click();
  await B(/Konfirmasi Retur/).click();
  await wait(2500);
  return expectStok(6, 3);
});

await langkah("POS: Tukar Tambah, sisa 1 pcs ditukar dengan 1 pcs baru", async () => {
  await posCari();
  await page.getByRole("button", { name: /Lainnya/ }).first().click();
  await wait(800);
  await page.getByTestId("start-tukar-tambah-btn").click();
  await wait(1500);
  await page.getByPlaceholder("Cari nama pembeli atau kode barang").fill(KODE);
  await wait(800);
  await page.locator("button:visible").filter({ hasText: KODE }).first().click();
  await wait(1200);
  const maks = (await bodyText()).match(/HITAM\s*\(maks (\d+)\)/)?.[1];
  if (maks !== "1") throw new Error(`retur bisa ${maks} pcs, harusnya 1`);
  if (await B(/^\+$/).last().isEnabled()) await B(/^\+$/).last().click();
  await B(/Konfirmasi Retur/).click();
  await wait(1500);
  await posTambahHitam(KODE, "150\\.000", 1);
  await page.getByTestId("open-cart-btn").click();
  await wait(800);
  await B(/Proses Tukar Tambah/).click();
  await wait(2500);
  const rows = await rest(`/rest/v1/sales?items=cs.${encodeURIComponent(JSON.stringify([{ kode: KODE }]))}&select=type`);
  const retur = rows.filter((r) => r.type === "retur").length;
  if (retur !== 2) throw new Error(`${retur} baris retur, harusnya 2`);
  return expectStok(6, 3);
});

await langkah("POS: keep 1 pcs tidak mengurangi stok, lalu dikirim dan dibayar", async () => {
  await posCari();
  await posTambahHitam(KODE, "150\\.000", 1);
  await page.getByTestId("open-cart-btn").click();
  await wait(800);
  await page.getByPlaceholder("Nama pembeli (opsional)").fill(`Keep ${KODE}`);
  await B(/^Keep$/).last().click();
  await wait(1000);
  await B(/Cideng \(saat ini\)/).click();
  await wait(2500);
  const s1 = await stok();
  if (s1.cideng !== 3) throw new Error(`keep mengubah stok: cideng ${s1.cideng}`);
  await go(POS, "/");
  await wait(1500);
  await page.getByTestId("open-keep-btn").click();
  await wait(1500);
  const baris = (tombol) =>
    page
      .locator("div")
      .filter({ hasText: new RegExp(`KEEP ${KODE}`, "i") })
      .filter({ has: page.locator("button", { hasText: tombol }) })
      .last()
      .locator("button", { hasText: tombol })
      .first();
  await baris(/^Kirim$/).click();
  await wait(800);
  await B(/^Ya, Kirim$/).click();
  await wait(2500);
  await baris(/^Bayar$/).click();
  await wait(800);
  await B(/^Ya, Bayar$/).click();
  await wait(3000);
  const [k] = await rest(
    `/rest/v1/keep_orders?buyer_name=ilike.${encodeURIComponent(`Keep ${KODE}`)}&select=status`,
  );
  if (k?.status !== "lunas") throw new Error(`status keep ${k?.status}`);
  return `keep lunas, ${await expectStok(6, 2)}`;
});

await login(ADMIN);

await langkah("Admin: Laporan Keuangan hari ini memuat retur", async () => {
  await go(ADMIN, "/laporan/keuangan");
  const hariIni = B(/^Hari ini$/);
  if (await hariIni.count()) await hariIni.first().click();
  await wait(2000);
  const t = await bodyText();
  if (!/Omset Rp [\d.]+/.test(t)) throw new Error("omset tidak tampil");
  if (!/Total Retur: Rp [\d.]+/.test(t)) throw new Error("retur tidak tampil");
  return t.match(/Omset Rp [\d.]+/)[0];
});

await langkah("Admin: stok 8 dari produksi 10, riwayat tercatat", async () => {
  const s = await stok();
  if (s.gudang + s.cideng !== 8) throw new Error(`total stok ${s.gudang + s.cideng}`);
  const riwayat = await rest(`/rest/v1/product_history?kode=eq.${KODE}&select=action`);
  const aksi = [...new Set(riwayat.map((r) => r.action))];
  for (const a of ["batch-produksi", "stok-opname"])
    if (!aksi.includes(a)) throw new Error(`riwayat tanpa ${a}`);
  return `riwayat: ${aksi.join(", ")}`;
});

await langkah("Admin: jahitan diterima tanpa scan oleh SARI JAHIT", async () => {
  await go(ADMIN, "/produksi/jahit");
  await page.getByPlaceholder(/Cari kode/).first().fill(KODE);
  await wait(800);
  await B(/Terima tanpa scan/).first().click();
  await wait(1200);
  await page.locator("select:visible").last().selectOption({ label: "SARI JAHIT" });
  await B(/Konfirmasi Terima/).click();
  await wait(2000);
  const [card] = await rest(`/rest/v1/jahit_cards?kode_produk=eq.${KODE}&select=status`);
  if (card?.status === "belum_assign") throw new Error("kartu belum diterima");
  return `kartu ${card?.status}`;
});

await login(FINANCE);
let gajianId = "";
let sisaKasbon = 0;
async function kasbonSari() {
  const rows = await rest("/rest/v1/kasbon?status=eq.belum&select=sisa,karyawan:karyawan_id(nama)");
  return rows.filter((k) => k.karyawan?.nama === "SARI JAHIT").reduce((t, k) => t + (k.sisa ?? 0), 0);
}

await langkah("Finance: kasbon Rp 50.000 untuk SARI JAHIT", async () => {
  await go(FINANCE, "/kasbon");
  await B(/Kasbon Baru/).first().click();
  await wait(1000);
  await page.locator("select:visible").first().selectOption({ label: "SARI JAHIT" });
  await page.locator('input[type="number"]:visible').first().fill("50000");
  const sebelum = await kasbonSari();
  await B(/^Simpan$/).click();
  await wait(2000);
  sisaKasbon = await kasbonSari();
  if (sisaKasbon !== sebelum + 50000) throw new Error(`sisa kasbon ${sisaKasbon}, harusnya ${sebelum + 50000}`);
  return `sisa kasbon SARI JAHIT Rp ${sisaKasbon.toLocaleString("id-ID")}`;
});

await langkah("Finance: upah jahit batch Rp 15.000 terbaca di Gajian", async () => {
  await go(FINANCE, "/gajian");
  await B(/Periode Baru/).click();
  await wait(1200);
  const dateInput = page.locator('input[type="date"]:visible').first();
  let tanggal = await dateInput.inputValue();
  for (let i = 0; i < 52 && !gajianId; i++) {
    const [ada] = await rest(`/rest/v1/gajian_minggu?tanggal_sabtu=eq.${tanggal}&select=id,status`);
    if (!ada) break;
    if (ada.status === "draft") gajianId = ada.id;
    else {
      const d = new Date(`${tanggal}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() + 7);
      tanggal = d.toISOString().slice(0, 10);
    }
  }
  if (!gajianId) {
    await dateInput.fill(tanggal);
    await B(/^Buat$/).click();
    await wait(2500);
    gajianId = page.url().split("/gajian/")[1]?.split("?")[0] ?? "";
  }
  await go(FINANCE, `/gajian/${gajianId}?bagian=Jahit`);
  await wait(1500);
  await B(/Tambah/).first().click();
  await wait(1200);
  const chip = B(/^SARI JAHIT$/);
  if (!(await chip.count())) {
    await B(/^Lainnya$/).last().click();
    await wait(600);
  }
  await B(/^SARI JAHIT$/).first().click();
  const kode = page.getByPlaceholder("— Pilih/cari kode —").first();
  await kode.click();
  await kode.fill(KODE);
  await page.keyboard.press("Tab");
  await wait(800);
  await page.locator("select:visible").nth(0).selectOption({ label: "Midi" });
  await page.locator("select:visible").nth(1).selectOption({ label: "HITAM" });
  await page.locator('input[type="number"]:visible').first().fill("10");
  await wait(600);
  const t = await bodyText();
  if (!t.includes("Rp 15.000")) throw new Error("upah per pcs bukan Rp 15.000");
  await B(/^Simpan$/).click();
  await wait(2000);
  return "10 pcs × Rp 15.000";
});

await langkah("Finance: potongan kasbon masuk ke total mingguan", async () => {
  await go(FINANCE, `/gajian/${gajianId}?bagian=Tambahan`);
  await wait(2000);
  const baris = page.locator("div").filter({ hasText: /^SARI JAHIT/ }).last();
  const input = (await baris.locator('input[type="number"]').count())
    ? baris.locator('input[type="number"]').first()
    : page.locator('input[type="number"]:visible').last();
  await input.fill("50000");
  await page.keyboard.press("Tab");
  await wait(2500);
  const [g] = await rest(`/rest/v1/gajian_minggu?id=eq.${gajianId}&select=kasbon_deductions`);
  const ded = (g?.kasbon_deductions ?? []).find((d) => d.nama === "SARI JAHIT");
  if (ded?.jumlah !== 50000) throw new Error(`potongan ${ded?.jumlah}`);
  if (!KUNCI) return "potongan Rp 50.000 (gajian tidak dikunci; KUNCI=1 untuk mengunci)";
  await go(FINANCE, `/gajian/${gajianId}?bagian=Ringkasan`);
  await wait(1500);
  await B(/^Kunci Gajian$/).click();
  await wait(800);
  await B(/^Ya, Kunci$/).click();
  await wait(2500);
  const sisa = await kasbonSari();
  if (sisa !== sisaKasbon - 50000) throw new Error(`sisa kasbon ${sisa}, harusnya ${sisaKasbon - 50000}`);
  return `gajian dikunci, sisa kasbon turun Rp 50.000`;
});

await browser.close();
const gagal = hasil.filter((h) => !h).length;
console.log(`\n${hasil.length - gagal}/${hasil.length} langkah lulus.`);
if (pageErrors.length) console.log(`Error halaman: ${[...new Set(pageErrors)].slice(0, 5).join(" | ")}`);
process.exit(gagal ? 1 : 0);
