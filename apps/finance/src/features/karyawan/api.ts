import { supabase } from "@deera/shared/lib/supabase";
import type { Karyawan, KaryawanPayload } from "./schema";

export async function fetchKaryawanAktif(): Promise<Karyawan[]> {
  const { data, error } = await supabase
    .from("karyawan")
    .select("*")
    .eq("aktif", true)
    .order("tim")
    .order("nama");
  if (error) throw error;
  return data ?? [];
}

export async function fetchKaryawanAll(): Promise<Karyawan[]> {
  const { data, error } = await supabase.from("karyawan").select("*").order("tim").order("nama");
  if (error) throw error;
  return data ?? [];
}

export async function saveKaryawan({
  payload,
  editing,
}: {
  payload: KaryawanPayload;
  editing: Pick<Karyawan, "id"> | null | undefined;
}): Promise<void> {
  if (editing) {
    const { error } = await supabase.from("karyawan").update(payload).eq("id", editing.id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("karyawan").insert(payload);
    if (error) throw error;
  }
}

export async function toggleKaryawanAktif(karyawan: Pick<Karyawan, "id" | "aktif">): Promise<void> {
  const { error } = await supabase
    .from("karyawan")
    .update({ aktif: !karyawan.aktif })
    .eq("id", karyawan.id);
  if (error) throw error;
}
