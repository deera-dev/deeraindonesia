import { fetchAllRows } from "@deera/shared/lib/fetchAllRows";
import { supabase } from "@deera/shared/lib/supabase";

export function fetchBepSources() {
  return Promise.all([
    supabase.from("lokasi_pasar_biaya").select("*"),
    fetchAllRows((from, to) =>
      supabase
        .from("sales")
        .select("date, location, type, items")
        .order("date", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
    ),
    supabase.from("hpp_template").select("total_hpp"),
    supabase.from("bahan_pembelian").select("total_harga, jatuh_tempo").eq("status_bayar", "belum"),
    supabase
      .from("bahan_pinjam")
      .select("total_harga, jatuh_tempo")
      .eq("status_bayar", "belum")
      .eq("arah_pinjam", "masuk"),
  ]);
}

export async function upsertBiayaPasar(payload: {
  lokasi: string;
  transport_per_trip: number;
  sewa_lapak_per_tahun: number;
  updated_at: string;
}) {
  const { error } = await supabase
    .from("lokasi_pasar_biaya")
    .upsert(payload, { onConflict: "lokasi" });
  if (error) throw error;
}

export async function fetchPasarHistorySales(since: string, today: string) {
  const { data } = await supabase
    .from("sales")
    .select("id, date, created_at, type, location, total, items, discount")
    .in("location", ["cideng", "tegalgubug"])
    .gte("date", since)
    .lt("date", today)
    .order("date", { ascending: false });
  return data;
}
