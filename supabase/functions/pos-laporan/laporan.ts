import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { asRaw, date, text } from "../_shared/input.ts";
import { readAllPages } from "../_shared/paged.ts";

type Source = { data: unknown; error: string | null };

function rupiah(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new Error(`${label} tidak valid.`);
  }
  return value;
}

function errorText(error: unknown): string {
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: unknown }).message);
  }
  return String(error);
}

async function source(run: () => PromiseLike<{ data: unknown; error: unknown }>): Promise<Source> {
  try {
    const { data, error } = await run();
    return { data: error ? null : data, error: error ? errorText(error) : null };
  } catch (err) {
    return { data: null, error: errorText(err) };
  }
}

export async function bepSources(db: SupabaseClient) {
  const [biaya, sales, hpp, pembelian, pinjam] = await Promise.all([
    source(() => db.from("lokasi_pasar_biaya").select("*")),
    source(async () => ({
      data: await readAllPages((from, to) =>
        db
          .from("sales")
          .select("date, location, type, items")
          .order("date", { ascending: true })
          .order("id", { ascending: true })
          .range(from, to),
      ),
      error: null,
    })),
    source(() => db.from("hpp_template").select("total_hpp")),
    source(() =>
      db.from("bahan_pembelian").select("total_harga, jatuh_tempo").eq("status_bayar", "belum"),
    ),
    source(() =>
      db
        .from("bahan_pinjam")
        .select("total_harga, jatuh_tempo")
        .eq("status_bayar", "belum")
        .eq("arah_pinjam", "masuk"),
    ),
  ]);
  return { biaya, sales, hpp, pembelian, pinjam };
}

export async function saveBiayaPasar(db: SupabaseClient, input: unknown) {
  const r = asRaw(input);
  const row = {
    lokasi: text(r.lokasi, "Lokasi pasar tidak valid."),
    transport_per_trip: rupiah(r.transport_per_trip, "Biaya transport"),
    sewa_lapak_per_tahun: rupiah(r.sewa_lapak_per_tahun, "Sewa lapak"),
    updated_at: new Date().toISOString(),
  };
  const { error } = await db.from("lokasi_pasar_biaya").upsert(row, { onConflict: "lokasi" });
  if (error) throw error;
  return { ok: true };
}

export async function pasarHistory(db: SupabaseClient, input: unknown) {
  const r = asRaw(input);
  const since = date(r.since);
  const today = date(r.today);
  return readAllPages((from, to) =>
    db
      .from("sales")
      .select("id, date, created_at, type, location, total, items, discount")
      .in("location", ["cideng", "tegalgubug"])
      .gte("date", since)
      .lt("date", today)
      .order("date", { ascending: false })
      .order("id", { ascending: true })
      .range(from, to),
  );
}
