import { fetchAllRows } from "@deera/shared/lib/fetchAllRows";
import { supabase } from "@deera/shared/lib/supabase";
import type { Pelanggan, Sale } from "./schema";

export async function fetchPelangganList(): Promise<Pelanggan[]> {
  const { data, error } = await fetchAllRows<Pelanggan>((from, to) =>
    supabase.from("pelanggan").select("*").order("nama").order("id").range(from, to),
  );
  if (error) throw error;
  return data;
}

export async function fetchSalesByPelanggan(pelangganId: string): Promise<Sale[]> {
  const { data, error } = await supabase
    .from("sales")
    .select(
      "id, date, created_at, type, location, items, discount, total, buyer_name, buyer_hp, created_by_name",
    )
    .eq("pelanggan_id", pelangganId)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function searchPelanggan(query: string): Promise<Pelanggan[]> {
  const q = (query ?? "").trim();
  if (!q) return [];
  const { data, error } = await supabase
    .from("pelanggan")
    .select("*")
    .or(`nama.ilike.%${q}%,no_hp.ilike.%${q}%`)
    .order("nama")
    .limit(8);
  if (error) throw error;
  return data ?? [];
}

export async function fetchPelangganPins(): Promise<
  Pick<Pelanggan, "id" | "nama" | "no_hp" | "alamat" | "lat" | "lng" | "geocode_source">[]
> {
  const { data, error } = await supabase
    .from("pelanggan")
    .select("id, nama, no_hp, alamat, lat, lng, geocode_source")
    .not("lat", "is", null)
    .not("lng", "is", null);
  if (error) throw error;
  return data ?? [];
}

export async function fetchPelangganNeedingGeocode(): Promise<
  Pick<Pelanggan, "id" | "nama" | "alamat">[]
> {
  const { data, error } = await supabase
    .from("pelanggan")
    .select("id, nama, alamat")
    .is("lat", null)
    .not("alamat", "is", null)
    .neq("alamat", "");
  if (error) throw error;
  return data ?? [];
}

export async function fetchPelangganNamaNeedingGeocode(): Promise<
  Pick<Pelanggan, "id" | "nama">[]
> {
  const { data, error } = await supabase
    .from("pelanggan")
    .select("id, nama")
    .is("lat", null)
    .or("alamat.is.null,alamat.eq.");
  if (error) throw error;
  return data ?? [];
}

export async function setPelangganLocation(
  id: string,
  { lat, lng, source }: { lat: number; lng: number; source: string },
): Promise<Pelanggan> {
  if (!id) throw new Error("id pelanggan wajib diisi.");
  const { data, error } = await supabase
    .from("pelanggan")
    .update({ lat, lng, geocode_source: source, geocoded_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}
