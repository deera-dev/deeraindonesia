import type { BepSaleRow, BiayaPasarRow, UtangRow } from "@deera/shared/lib/bepUtils";
import { supabase } from "@deera/shared/lib/supabase";
import type { BiayaRow } from "./utils";

export interface BiayaPasarPayload {
  lokasi: string;
  transport_per_trip: number;
  sewa_lapak_per_tahun: number;
  updated_at: string;
}

export interface BepSources {
  biayaRows: BiayaRow[];
  salesRows: BepSaleRow[];
  hppTotals: number[];
  utangRows: UtangRow[];
}

export async function fetchBepSources(): Promise<BepSources> {
  const [biayaRes, salesRes, hppRes, utangPembelianRes, utangPinjamRes] = await Promise.all([
    supabase.from("lokasi_pasar_biaya").select("*"),
    supabase.from("sales").select("date, location, type, items").order("date", { ascending: true }),
    supabase.from("hpp_template").select("total_hpp"),
    supabase.from("bahan_pembelian").select("total_harga, jatuh_tempo").eq("status_bayar", "belum"),
    supabase
      .from("bahan_pinjam")
      .select("total_harga, jatuh_tempo")
      .eq("status_bayar", "belum")
      .eq("arah_pinjam", "masuk"),
  ]);
  if (biayaRes.error) throw biayaRes.error;
  if (salesRes.error) throw salesRes.error;
  if (hppRes.error) throw hppRes.error;
  if (utangPembelianRes.error) console.error("[BEP] bahan_pembelian:", utangPembelianRes.error);
  if (utangPinjamRes.error) console.error("[BEP] bahan_pinjam:", utangPinjamRes.error);
  return {
    biayaRows: (biayaRes.data ?? []) as (BiayaPasarRow & { lokasi?: string })[],
    salesRows: (salesRes.data ?? []) as BepSaleRow[],
    hppTotals: ((hppRes.data ?? []) as { total_hpp: number | null }[]).map((t) => t.total_hpp ?? 0),
    utangRows: [...(utangPembelianRes.data ?? []), ...(utangPinjamRes.data ?? [])] as UtangRow[],
  };
}

export async function saveBiayaPasar(payloads: BiayaPasarPayload[]): Promise<void> {
  for (const payload of payloads) {
    const { error } = await supabase
      .from("lokasi_pasar_biaya")
      .upsert(payload, { onConflict: "lokasi" });
    if (error) throw error;
  }
}
