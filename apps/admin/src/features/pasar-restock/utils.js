// Default target minimal pcs per warna di tiap pasar — admin: "sekarang
// default minimal seri pasar cideng adalah 2, tegalgubuk minimal 3, tapi
// tetap bisa di edit minimal serinya". Nilai AKTUAL yang dipakai (termasuk
// hasil edit admin) disimpan di store.js (Zustand + persist), ini cuma
// default awal/fallback.
export const DEFAULT_TARGET_SERI = { cideng: 2, tegalgubug: 3 };
export const TIDAK_BERGERAK_DAYS = 14;
export const PRODUK_BARU_DAYS = 14;

export const MARKETS = ["cideng", "tegalgubug"];

export function getDefaultTargetMarket(today = new Date()) {
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const day = tomorrow.getDay();
  if (day === 1 || day === 4) return "cideng";
  if (day === 5) return "tegalgubug";
  return null;
}

export function marketLabel(market) {
  if (market === "cideng") return "Cideng";
  if (market === "tegalgubug") return "Tegalgubug";
  return "-";
}

// Kunci unik per baris restock (kode x ukuran x warna) — dipakai utk state
// checklist "tambahkan ke transfer" di PasarRestockPage.
export function restockItemKey(kode, size, warna) {
  return `${kode}__${size}__${warna}`;
}

// Transfer SELALU dari Gudang (lihat handleBuatTransfer) — qty yang
// dikirim TIDAK BOLEH lebih dari stok Gudang yang benar-benar ada
// sekarang, walau "butuh" (target - stok pasar) lebih besar dari itu.
// BUG FIX (November 2026, laporan admin: transfer kebuat qty 2 padahal
// Gudang cuma ada 1) — approve_transfer() menambahkan FULL qty ke lokasi
// tujuan tanpa mengecek stok asal cukup atau tidak (cuma clamp lokasi
// asal ke 0), jadi kalau "butuh" > stok Gudang, approve transfer ini
// akan menciptakan stok dari udara di pasar tujuan.
export function restockTransferQty(d) {
  return Math.max(0, Math.min(d.butuh ?? 0, d.gudangQty ?? 0));
}

// Kartu restock sekarang diurutkan berdasar urgensi (lihat get_pasar_restock
// RPC), bukan tanggal produksi lagi — jadi produk baru butuh tanda sendiri
// biar tetap kelihatan walau dia tidak lagi otomatis muncul di urutan atas.
// Parse komponen Y-M-D langsung dari string (bukan `new Date(tanggal)`,
// yang membaca tanggal-saja sbg UTC tengah malam dan bisa mundur sehari
// kalau dibandingkan ke local date) — lihat §13 CLAUDE.md soal toISOString.
export function isProdukBaru(tanggal, today = new Date()) {
  if (!tanggal) return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(tanggal));
  if (!match) return false;
  const produksiUTC = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const todayUTC = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const days = (todayUTC - produksiUTC) / (1000 * 60 * 60 * 24);
  return days >= 0 && days <= PRODUK_BARU_DAYS;
}
