import { supabase } from "@deera/shared/lib/supabase";
import {
  applyKoreksiStok,
  fetchDikirimByKode,
  fetchPolaBukuPotongan,
  fetchReturRows,
  fetchSalesByKode,
  fetchStokWarnaRows,
} from "../produk/api";
import type { SalesByKodeMap } from "../produk/schema";
import { planKoreksiStok, sumReturBySize } from "../produk/utils";
import {
  type BenarkanItem,
  type BenarkanProduct,
  type BenarkanStokData,
  buildProducedMap,
  kodeDenganProduksi,
  mapLimit,
  type ProduksiBatchRow,
  type StokRowFull,
  sumStokRow,
} from "./utils";

export type BenarkanHasil =
  | { id: string; kode: string; size: string; status: "berubah"; stokSekarang: number }
  | { id: string; kode: string; size: string; status: "kosong" }
  | { id: string; kode: string; size: string; status: "berhasil"; dari: number; ke: number }
  | { id: string; kode: string; size: string; status: "gagal"; pesan: string };

export type BenarkanApplyItem = Pick<
  BenarkanItem,
  "id" | "kode" | "size" | "nama" | "stok" | "target"
> & { targetWarna?: Record<string, number> | null };

const PAGE = 1000;
const PARALEL = 6;

async function fetchSemua<T>(table: string, columns: string, orderBy: string): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .order(orderBy)
      .range(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...((data ?? []) as T[]));
    if (!data || data.length < PAGE) break;
  }
  return out;
}

export async function fetchBenarkanStokData(): Promise<BenarkanStokData> {
  const [products, stokRows, batches, pola, returRows] = await Promise.all([
    fetchSemua<BenarkanProduct>("products", "kode, nama, image, variants", "kode"),
    fetchSemua<StokRowFull>(
      "stok_warna",
      "kode, size, warna, gudang, cideng, tegalgubug, ngorder, updated_at",
      "id",
    ),
    fetchSemua<ProduksiBatchRow>("produksi_batch", "kode_produk, sizes", "id"),
    fetchPolaBukuPotongan(),
    fetchReturRows(),
  ]);
  const producedByKode = buildProducedMap(batches);
  const salesByKode: Record<string, SalesByKodeMap> = {};
  const dikirimByKode: Record<string, SalesByKodeMap> = {};
  await mapLimit(kodeDenganProduksi(producedByKode, products), PARALEL, async (kode) => {
    const [sales, dikirim] = await Promise.all([fetchSalesByKode(kode), fetchDikirimByKode(kode)]);
    salesByKode[kode] = sales ?? {};
    dikirimByKode[kode] = dikirim ?? {};
  });
  return {
    products,
    stokRows,
    producedByKode,
    salesByKode,
    dikirimByKode,
    returByKode: sumReturBySize(returRows),
    pola,
  };
}

export async function applyBenarkanStokMassal(
  items: BenarkanApplyItem[] | null | undefined,
  onProgress?: (done: number, total: number) => void,
  { hanyaGudang = false }: { hanyaGudang?: boolean } = {},
): Promise<BenarkanHasil[]> {
  const hasil: BenarkanHasil[] = [];
  const list = items ?? [];
  for (let i = 0; i < list.length; i++) {
    const it = list[i]!;
    const dasar = { id: it.id, kode: it.kode, size: it.size };
    try {
      const rows = await fetchStokWarnaRows(it.kode, it.size);
      const stokSekarang = rows.reduce((s, r) => s + sumStokRow(r), 0);
      if (stokSekarang !== it.stok) {
        hasil.push({ ...dasar, status: "berubah", stokSekarang });
      } else {
        const { changes, sisaKurang } = planKoreksiStok(rows, stokSekarang - it.target, {
          hanyaGudang,
          targetWarna: it.targetWarna ?? null,
        });
        if (changes.length === 0) {
          hasil.push({ ...dasar, status: "kosong" });
        } else {
          await applyKoreksiStok({
            kode: it.kode,
            size: it.size,
            rows,
            changes,
            productMeta: { nama: it.nama },
            sumber: "benarkan-stok-massal",
          });
          hasil.push({
            ...dasar,
            status: "berhasil",
            dari: stokSekarang,
            ke: it.target + sisaKurang,
          });
        }
      }
    } catch (err) {
      hasil.push({
        ...dasar,
        status: "gagal",
        pesan: err instanceof Error ? err.message : String(err),
      });
    }
    onProgress?.(i + 1, list.length);
  }
  return hasil;
}
