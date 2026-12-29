import { fetchAllRows } from "@deera/shared/lib/fetchAllRows";
import { supabase } from "@deera/shared/lib/supabase";
import type {
  CreateTokoInput,
  GeocodeLocation,
  ResolvedMapsLink,
  Toko,
  TokoPatch,
} from "../schema";

export async function fetchTokoList(): Promise<Toko[]> {
  const { data, error } = await fetchAllRows<Toko>((from, to) =>
    supabase.from("toko").select("*").order("nama").order("id").range(from, to),
  );
  if (error) throw error;
  return data;
}

export async function createToko({
  nama,
  alamat,
  kontak_nama,
  no_hp,
  catatan,
  daerah,
  media_sosial,
  status_approach,
  kesan,
}: CreateTokoInput): Promise<Toko> {
  const namaTrim = (nama ?? "").trim();
  if (!namaTrim) throw new Error("Nama toko wajib diisi.");
  const payload = {
    nama: namaTrim,
    alamat: alamat?.trim() || null,
    kontak_nama: kontak_nama?.trim() || null,
    no_hp: no_hp?.trim() || null,
    catatan: catatan?.trim() || null,
    daerah: daerah?.trim() || null,
    media_sosial: media_sosial?.trim() || null,
    status_approach: status_approach === "sudah" ? "sudah" : "belum",
    kesan: status_approach === "sudah" ? kesan || null : null,
    updated_at: new Date().toISOString(),
  };
  const { data, error } = await supabase.from("toko").insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function updateToko(id: string, patch: TokoPatch): Promise<Toko> {
  if (!id) throw new Error("id toko wajib diisi.");
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if ("nama" in patch) payload.nama = (patch.nama ?? "").trim();
  if ("alamat" in patch) payload.alamat = patch.alamat?.trim() || null;
  if ("kontak_nama" in patch) payload.kontak_nama = patch.kontak_nama?.trim() || null;
  if ("no_hp" in patch) payload.no_hp = patch.no_hp?.trim() || null;
  if ("catatan" in patch) payload.catatan = patch.catatan?.trim() || null;
  if ("daerah" in patch) payload.daerah = patch.daerah?.trim() || null;
  if ("media_sosial" in patch) payload.media_sosial = patch.media_sosial?.trim() || null;
  if ("status_approach" in patch) {
    payload.status_approach = patch.status_approach === "sudah" ? "sudah" : "belum";
    if (payload.status_approach === "belum") payload.kesan = null;
  }
  if ("kesan" in patch && payload.status_approach !== "belum") payload.kesan = patch.kesan || null;
  const { data, error } = await supabase
    .from("toko")
    .update(payload)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteToko(id: string): Promise<void> {
  if (!id) throw new Error("id toko wajib diisi.");
  const { error } = await supabase.from("toko").delete().eq("id", id);
  if (error) throw error;
}

export async function setTokoLocation(
  id: string,
  { lat, lng, source }: GeocodeLocation & { source: string },
): Promise<Toko> {
  if (!id) throw new Error("id toko wajib diisi.");
  const { data, error } = await supabase
    .from("toko")
    .update({ lat, lng, geocode_source: source, geocoded_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function markGeocodeFailed(id: string): Promise<void> {
  const { error } = await supabase
    .from("toko")
    .update({ geocode_source: "gagal", geocoded_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function resolveGoogleMapsLink(url: string): Promise<ResolvedMapsLink> {
  const res = await fetch("/api/resolve-maps-link", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "Gagal membaca link Google Maps.");
  return data;
}
