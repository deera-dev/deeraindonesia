import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import {
  parseAddInput,
  parseId,
  parseKaryawanIds,
  parsePayInput,
  parseUpdateJumlahInput,
  parseUpdateRiwayatInput,
} from "./kasbon.ts";

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

async function requireUser(supabase: SupabaseClient) {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Sesi login sudah habis. Keluar lalu masuk lagi.");
}

async function rpc(supabase: SupabaseClient, name: string, args: Record<string, unknown>) {
  await requireUser(supabase);
  const { data, error } = await supabase.rpc(name, args);
  if (error) throw new Error(error.message);
  return data;
}

async function listKasbon(supabase: SupabaseClient) {
  await requireUser(supabase);
  const { data, error } = await supabase
    .from("kasbon")
    .select("*, karyawan(nama, no_rekening, nama_bank)")
    .order("tanggal", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

async function listBelumLunas(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const ids = parseKaryawanIds(raw);
  if (ids.length === 0) return [];
  const { data, error } = await supabase
    .from("kasbon")
    .select("id, karyawan_id, jumlah, sisa, cicilan, keterangan, karyawan(nama)")
    .in("karyawan_id", ids)
    .eq("status", "belum")
    .gt("sisa", 0)
    .order("tanggal");
  if (error) throw error;
  return data ?? [];
}

async function removeKasbon(supabase: SupabaseClient, raw: unknown) {
  await requireUser(supabase);
  const { error } = await supabase.from("kasbon").delete().eq("id", parseId(raw));
  if (error) throw error;
  return { ok: true };
}

const handler = createActionHandler(
  {
    list: (_input, { supabase }) => listKasbon(supabase),
    "list-belum-lunas": (input, { supabase }) => listBelumLunas(supabase, input),
    add: (input, { supabase }) => rpc(supabase, "add_kasbon", parseAddInput(input)),
    pay: (input, { supabase }) => rpc(supabase, "pay_kasbon", parsePayInput(input)),
    "update-jumlah": (input, { supabase }) =>
      rpc(supabase, "update_kasbon_jumlah", parseUpdateJumlahInput(input)),
    "update-riwayat": (input, { supabase }) =>
      rpc(supabase, "update_kasbon_riwayat", parseUpdateRiwayatInput(input)),
    remove: (input, { supabase }) => removeKasbon(supabase, input),
  },
  getClient,
);

Deno.serve(handler);
