import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import { resyncKirimQtyFromCards } from "../cmt/api";
import type { BatchSizeInput, DoneJahitCardsFilter, JahitCard, KaryawanJahit } from "./schema";

function produksi<T>(action: string, input?: unknown): Promise<T> {
  return invokeEdgeFunction<T>("admin-produksi", action, input);
}

export const fetchJahitCards = () => produksi<JahitCard[]>("jahit-cards");

export const fetchDoneJahitCards = (filter: DoneJahitCardsFilter = {}) =>
  produksi<JahitCard[]>("jahit-done-cards", filter);

export const fetchKaryawanJahit = () => produksi<KaryawanJahit[]>("jahit-karyawan");

export async function setTukangPotongForBatch(input: {
  batchId: string;
  tukangPotongId: string;
  tukangPotongNama: string;
}): Promise<void> {
  await produksi("jahit-set-tukang-potong", input);
}

export async function createJahitCardsForBatch(input: {
  batchId: string;
  kode: string;
  nama: string;
  sizes: BatchSizeInput[];
}): Promise<JahitCard[]> {
  if (!input.batchId || !input.sizes?.length) return [];
  const { inserted, resyncKirimIds } = await produksi<{
    inserted: JahitCard[];
    resyncKirimIds: string[];
  }>("jahit-sync-batch", input);
  if (resyncKirimIds.length > 0) await resyncKirimQtyFromCards(resyncKirimIds);
  return inserted;
}

export async function renameJahitCardsForBatch(input: {
  batchId: string;
  kode: string;
  nama: string;
}): Promise<void> {
  if (!input.batchId) return;
  await produksi("jahit-rename-batch", input);
}

export const fetchJahitCardById = (id: string) => produksi<JahitCard | null>("jahit-card", { id });

export async function assignCards(input: {
  cardIds: string[];
  karyawanId: string | null;
  karyawanNama: string | null;
  kode: string;
  nama: string;
}): Promise<void> {
  if (!input.cardIds?.length) return;
  await produksi("jahit-assign", input);
}

export async function receiveCard(input: {
  cardId: string;
  karyawanId: string;
  karyawanNama: string;
  qty: number;
  kode: string;
  nama: string;
}): Promise<void> {
  await produksi("jahit-receive", input);
}

export async function unassignCard(input: {
  cardId: string;
  kode: string;
  nama: string;
}): Promise<void> {
  await produksi("jahit-unassign", input);
}

export async function markCardDone(input: {
  cardId: string;
  kode: string;
  nama: string;
}): Promise<void> {
  await produksi("jahit-done", input);
}

export async function markCardsDone(input: {
  cardIds: string[];
  kode: string;
  nama: string;
}): Promise<void> {
  if (!input.cardIds?.length) return;
  await produksi("jahit-done", input);
}
