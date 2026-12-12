import { supabase } from "@deera/shared/lib/supabase";
import type { Pettycash, PettycashPayload } from "./schema";

export async function fetchPettycashAll(): Promise<Pettycash[]> {
  const { data, error } = await supabase
    .from("pettycash")
    .select("*")
    .order("tanggal", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function savePettycash({
  payload,
  editing,
}: {
  payload: PettycashPayload;
  editing: Pick<Pettycash, "id"> | null | undefined;
}): Promise<void> {
  if (editing) {
    const { error } = await supabase.from("pettycash").update(payload).eq("id", editing.id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from("pettycash").insert(payload);
    if (error) throw error;
  }
}

export async function deletePettycash(id: string): Promise<void> {
  const { error } = await supabase.from("pettycash").delete().eq("id", id);
  if (error) throw error;
}
