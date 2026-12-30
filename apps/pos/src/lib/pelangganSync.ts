import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { supabase } from "@deera/shared/lib/supabase";
import { db, type LocalPelanggan } from "./db";

type Buyer = Pick<LocalPelanggan, "id" | "nama" | "no_hp" | "alamat" | "updated_at"> & {
  created_at?: unknown;
};
type SaleBuyer = {
  pelanggan_id?: string | null;
  buyer_name?: string | null;
  buyer_hp?: string | null;
};

/** The request never got an answer, so the server has not refused anything. */
export function isConnectionError(err: unknown): boolean {
  const e = (err ?? {}) as { name?: string; code?: string; message?: string };
  if (e.name === "FunctionsFetchError") return true;
  return (
    !e.code &&
    /failed to fetch|load failed|network ?error|fetch failed|connection|timed out|abort/i.test(
      e.message ?? "",
    )
  );
}

const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
const digits = (value: string) => value.replace(/\D/g, "").replace(/^(62|0)/, "");
const agrees = (a: string | null | undefined, b: string | null | undefined, norm = digits) =>
  !a?.trim() || !b?.trim() || sameText(norm(a), norm(b));

// Same name with another phone number or address is another customer.
function isSamePerson(a: Buyer, b: Buyer) {
  return (
    sameText(a.nama, b.nama) &&
    agrees(a.no_hp, b.no_hp) &&
    agrees(a.alamat, b.alamat, (alamat) => alamat)
  );
}

async function findOnServer(buyer: Buyer): Promise<LocalPelanggan | null> {
  const { data, error } = await supabase
    .from("pelanggan")
    .select("*")
    .ilike("nama", buyer.nama.trim().replace(/[\\%_]/g, "\\$&"))
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .retry(false);
  if (error) throw error;
  const same = ((data ?? []) as LocalPelanggan[]).filter((p) => isSamePerson(p, buyer));
  return (
    same.find((p) => p.id === buyer.id) ??
    same.find((p) => p.no_hp && buyer.no_hp) ??
    same[0] ??
    null
  );
}

// Keeps the id made on the phone, so sending the same buyer again adds nothing.
async function insertOnServer(buyer: Buyer): Promise<LocalPelanggan> {
  const now = new Date().toISOString();
  const row = {
    id: buyer.id,
    nama: buyer.nama.trim(),
    no_hp: buyer.no_hp?.trim() || null,
    alamat: buyer.alamat?.trim() || null,
    created_at: buyer.created_at ?? now,
    updated_at: now,
  };
  const { data, error } = await supabase
    .from("pelanggan")
    .upsert(row, { onConflict: "id", ignoreDuplicates: true })
    .select("*");
  if (error) throw error;
  const saved = (data as LocalPelanggan[] | null)?.[0];
  if (!saved) {
    // An earlier answer got lost; what the phone has now may have been edited since.
    try {
      await updateOnServer(row);
      return row;
    } catch {
      return { ...row, sync_state: "edited" };
    }
  }
  supabase
    .rpc("log_history", {
      p_action: "pelanggan-tambah",
      p_category: "pelanggan",
      p_kode: saved.id,
      p_nama: saved.nama,
      p_snapshot: saved,
      p_before: null,
    })
    .then(
      () => {},
      () => {},
    );
  return saved;
}

function updateOnServer({ id, nama, no_hp, alamat }: Buyer) {
  return invokeEdgeFunction("pos-pelanggan", "update", { id, nama, no_hp, alamat });
}

async function addMissingDetails(saved: LocalPelanggan, buyer: Buyer): Promise<LocalPelanggan> {
  const full = {
    ...saved,
    no_hp: saved.no_hp || buyer.no_hp || null,
    alamat: saved.alamat || buyer.alamat || null,
  };
  if (full.no_hp === (saved.no_hp ?? null) && full.alamat === (saved.alamat ?? null)) return saved;
  try {
    await updateOnServer(full);
    return full;
  } catch {
    return saved;
  }
}

async function keepOnPhone(sent: Buyer, saved: LocalPelanggan) {
  await db.transaction("rw", db.pelanggan, db.sales, async () => {
    const current = await db.pelanggan.get(sent.id);
    if (sent.id !== saved.id) {
      await db.pelanggan.delete(sent.id);
      await db.sales.filter((s) => s.pelanggan_id === sent.id).modify({ pelanggan_id: saved.id });
    }
    // Edited while it was being sent: the edit goes out with the next sync.
    const editedMeanwhile = current && current.updated_at !== sent.updated_at;
    await db.pelanggan.put(
      editedMeanwhile ? { ...saved, ...current, id: saved.id, sync_state: "edited" } : saved,
    );
  });
}

/** Puts a buyer made on this phone on the server, once, and returns the server's row. */
export async function sendPelanggan(buyer: Buyer): Promise<LocalPelanggan> {
  const known = await findOnServer(buyer);
  const saved = known ? await addMissingDetails(known, buyer) : await insertOnServer(buyer);
  await keepOnPhone(buyer, saved);
  return saved;
}

export async function sendUnsentPelanggan() {
  const unsent = await db.pelanggan.filter((p) => !!p.sync_state).toArray();
  for (const row of unsent) {
    try {
      if (row.sync_state === "edited") {
        await updateOnServer(row);
        await keepOnPhone(row, { ...row, sync_state: undefined });
      } else {
        await sendPelanggan(row);
      }
    } catch (err) {
      console.warn("[sync] sendUnsentPelanggan failed:", (err as Error).message);
    }
  }
}

export async function isUnsentPelanggan(id: string) {
  return (await db.pelanggan.get(id))?.sync_state === "new";
}

const MAX_BUYER_TRIES = 3;
const _buyerFailures = new Map<string, number>();

// Permission, bad data or a broken rule: trying again gives the same answer.
const isRefusal = (err: unknown) =>
  /^(42501|22|23)/.test((err as { code?: string } | null)?.code ?? "");

/**
 * The server id for a sale's buyer. null when the server refuses the buyer or keeps
 * failing on them: the sale then goes out with only the buyer's name, because a buyer
 * never blocks a sale.
 */
export async function buyerIdOnServer(sale: SaleBuyer): Promise<string | null> {
  const id = sale.pelanggan_id;
  if (!id) return null;
  try {
    const nama = sale.buyer_name?.trim().toUpperCase();
    const buyer =
      (await db.pelanggan.get(id)) ??
      (nama ? { id, nama, no_hp: sale.buyer_hp, alamat: null } : null);
    if (!buyer) return null;
    const saved = await sendPelanggan(buyer);
    _buyerFailures.delete(id);
    return saved.id;
  } catch (err) {
    if (isConnectionError(err)) throw err;
    const failures = (_buyerFailures.get(id) ?? 0) + 1;
    _buyerFailures.set(id, failures);
    if (!isRefusal(err) && failures < MAX_BUYER_TRIES) throw err;
    console.warn("[sync] buyerIdOnServer failed:", (err as Error).message);
    return null;
  }
}
