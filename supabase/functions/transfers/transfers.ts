import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";

const DOMAIN = "@deera.id";

type Row = Record<string, unknown>;
type Actor = { email: string | null; name: string };
type Item = { kode: string; size: string; warna?: string | null; qty: number };

export function displayName(fullName: string | undefined, email: string | undefined | null) {
  const username = email?.endsWith(DOMAIN) ? email.slice(0, -DOMAIN.length) : email;
  const name = fullName || username;
  return name ? name.toUpperCase() : "-";
}

export async function getActor(db: SupabaseClient): Promise<Actor> {
  const { data } = await db.auth.getUser();
  const user = data.user;
  return {
    email: user?.email ?? null,
    name: displayName(user?.user_metadata?.full_name, user?.email),
  };
}

export function generateTransferNo(now = new Date()): string {
  const d = now.toISOString().split("T")[0]!.replace(/-/g, "");
  const rand = Math.floor(Math.random() * 900 + 100);
  return `SJ-${d}-${rand}`;
}

async function logTransfer(
  db: SupabaseClient,
  action: string,
  transfer: Row,
  actor: Actor,
  before: Row | null = null,
) {
  try {
    const items = (transfer.items as { qty?: number }[] | undefined) ?? [];
    const totalQty = items.reduce((s, i) => s + (i.qty ?? 0), 0);
    await db.from("product_history").insert({
      action,
      category: "transfer",
      kode: transfer.transfer_no,
      nama: `${transfer.from_location} → ${transfer.to_location} · ${totalQty} pcs`,
      snapshot: transfer,
      before_snapshot: before,
      user_email: actor.email,
      user_name: actor.name,
    });
  } catch (err) {
    console.warn("logTransfer error:", err);
  }
}

async function fetchTransfer(db: SupabaseClient, transferId: unknown): Promise<Row> {
  if (typeof transferId !== "string" || !transferId) throw new Error("Transfer tidak ditemukan.");
  const { data, error } = await db.from("transfers").select("*").eq("id", transferId).single();
  if (error || !data) throw new Error("Transfer tidak ditemukan.");
  return data as Row;
}

function checkRoute(fromLocation: unknown, toLocation: unknown, items: unknown) {
  if (!fromLocation || !toLocation || !Array.isArray(items) || items.length === 0) {
    throw new Error("Lengkapi data transfer terlebih dahulu.");
  }
  if (fromLocation === toLocation) throw new Error("Dari dan tujuan tidak boleh sama.");
}

export interface ListInput {
  statusFilter?: string | null;
  dateFrom?: string | null;
  dateTo?: string | null;
}

export async function listTransfers(db: SupabaseClient, input: ListInput | null) {
  let q = db.from("transfers").select("*").order("created_at", { ascending: false });
  const statusFilter = input?.statusFilter === undefined ? "pending" : input.statusFilter;
  if (statusFilter && statusFilter !== "all") q = q.eq("status", statusFilter);
  if (input?.dateFrom) q = q.gte("created_at", `${input.dateFrom}T00:00:00`);
  if (input?.dateTo) q = q.lte("created_at", `${input.dateTo}T23:59:59`);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function pendingCount(db: SupabaseClient) {
  const { count, error } = await db
    .from("transfers")
    .select("id", { count: "exact", head: true })
    .eq("status", "pending");
  if (error) throw error;
  return count ?? 0;
}

export interface CreateInput {
  fromLocation: string;
  toLocation: string;
  items: Item[];
  notes?: string | null;
}

export async function createTransfer(db: SupabaseClient, input: CreateInput) {
  const { fromLocation, toLocation, items, notes } = input ?? ({} as CreateInput);
  checkRoute(fromLocation, toLocation, items);

  const actor = await getActor(db);
  const transfer = {
    transfer_no: generateTransferNo(),
    from_location: fromLocation,
    to_location: toLocation,
    items,
    notes: notes || null,
    status: "pending",
    created_by: actor.email,
    created_by_name: actor.name,
  };

  const { data, error } = await db.from("transfers").insert(transfer).select().single();
  if (error) throw error;

  await logTransfer(db, "transfer-buat", data, actor);
  db.functions
    .invoke("notify-transfer", { body: { transfer: data, createdBy: actor.email ?? "" } })
    .catch(() => {});

  return data;
}

export async function approveTransfer(db: SupabaseClient, input: { transferId: string }) {
  const { error } = await db.rpc("approve_transfer", { p_transfer_id: input?.transferId });
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function rejectTransfer(
  db: SupabaseClient,
  input: { transferId: string; reason?: string },
) {
  const transfer = await fetchTransfer(db, input?.transferId);
  if (transfer.status !== "pending") throw new Error("Transfer sudah tidak bisa di-reject.");

  const actor = await getActor(db);
  if (actor.email && transfer.created_by === actor.email) {
    throw new Error(
      "Tidak bisa menolak transfer yang Anda buat sendiri. Minta admin lain untuk reject.",
    );
  }

  const reason = input.reason ?? "";
  const notes = reason ? `[DITOLAK] ${reason}` : (transfer.notes as string | null);
  const { error } = await db
    .from("transfers")
    .update({
      status: "rejected",
      rejected_by: actor.email,
      rejected_at: new Date().toISOString(),
      notes,
    })
    .eq("id", transfer.id)
    .eq("status", "pending");
  if (error) throw error;

  await logTransfer(
    db,
    "transfer-reject",
    { ...transfer, status: "rejected", rejected_by: actor.email, notes },
    actor,
    transfer,
  );
  return { ok: true };
}

export async function deleteTransfer(db: SupabaseClient, input: { transferId: string }) {
  const { error } = await db.from("transfers").delete().eq("id", input?.transferId);
  if (error) throw error;
  return { ok: true };
}

export interface UpdateInput {
  transferId: string;
  fromLocation: string;
  toLocation: string;
  items: Item[];
  notes?: string | null;
}

export async function updateTransfer(db: SupabaseClient, input: UpdateInput) {
  const transfer = await fetchTransfer(db, input?.transferId);
  if (transfer.status !== "pending") throw new Error("Hanya transfer pending yang bisa diedit.");
  if (input.fromLocation === input.toLocation) {
    throw new Error("Dari dan tujuan tidak boleh sama.");
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new Error("Pilih minimal satu item.");
  }

  const { error } = await db
    .from("transfers")
    .update({
      from_location: input.fromLocation,
      to_location: input.toLocation,
      items: input.items,
      notes: input.notes || null,
    })
    .eq("id", transfer.id)
    .eq("status", "pending");
  if (error) throw error;
  return { ok: true };
}
