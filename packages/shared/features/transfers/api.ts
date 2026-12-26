import type { User } from "@supabase/supabase-js";
import { invokeEdgeFunction } from "../../lib/edgeFunction";
import type { Transfer, TransferItem, TransferStatus } from "./schema";

export function generateTransferNo(): string {
  const now = new Date();
  const d = now.toISOString().split("T")[0]!.replace(/-/g, "");
  const rand = Math.floor(Math.random() * 900 + 100);
  return `SJ-${d}-${rand}`;
}

export async function fetchPendingTransferCount(): Promise<number> {
  const count = await invokeEdgeFunction<number | null>("transfers", "pending-count");
  return count ?? 0;
}

export async function fetchTransfers(
  statusFilter: TransferStatus | "all" | null = "pending",
  dateFrom: string | null = null,
  dateTo: string | null = null,
): Promise<Transfer[]> {
  const rows = await invokeEdgeFunction<Transfer[] | null>("transfers", "list", {
    statusFilter,
    dateFrom,
    dateTo,
  });
  return rows ?? [];
}

interface CreateTransferArgs {
  fromLocation: string;
  toLocation: string;
  items: TransferItem[];
  notes?: string | null;
  user?: User | null;
}

export async function createTransfer({
  fromLocation,
  toLocation,
  items,
  notes,
}: CreateTransferArgs): Promise<Transfer> {
  if (!fromLocation || !toLocation || items.length === 0) {
    throw new Error("Lengkapi data transfer terlebih dahulu.");
  }
  if (fromLocation === toLocation) {
    throw new Error("Dari dan tujuan tidak boleh sama.");
  }
  return invokeEdgeFunction<Transfer>("transfers", "create", {
    fromLocation,
    toLocation,
    items,
    notes: notes || null,
  });
}

export async function approveTransfer(transfer: Transfer) {
  await invokeEdgeFunction("transfers", "approve", { transferId: transfer.id });
}

export async function rejectTransfer(transfer: Transfer, reason = "", user?: User | null) {
  if (transfer.status !== "pending") {
    throw new Error("Transfer sudah tidak bisa di-reject.");
  }
  if (user?.email && transfer.created_by === user.email) {
    throw new Error(
      "Tidak bisa menolak transfer yang Anda buat sendiri. Minta admin lain untuk reject.",
    );
  }
  await invokeEdgeFunction("transfers", "reject", { transferId: transfer.id, reason });
}

export async function deleteTransfer(transfer: Transfer) {
  await invokeEdgeFunction("transfers", "delete", { transferId: transfer.id });
}

interface UpdateTransferPayload {
  fromLocation: string;
  toLocation: string;
  items: TransferItem[];
  notes?: string | null;
}

export async function updateTransfer(transfer: Transfer, payload: UpdateTransferPayload) {
  const { fromLocation, toLocation, items, notes } = payload;
  if (transfer.status !== "pending") {
    throw new Error("Hanya transfer pending yang bisa diedit.");
  }
  if (fromLocation === toLocation) {
    throw new Error("Dari dan tujuan tidak boleh sama.");
  }
  if (!items || items.length === 0) {
    throw new Error("Pilih minimal satu item.");
  }
  await invokeEdgeFunction("transfers", "update", {
    transferId: transfer.id,
    fromLocation,
    toLocation,
    items,
    notes: notes || null,
  });
}
