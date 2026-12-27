import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import type {
  BahanItemFoto,
  Decision,
  DecisionsMap,
  PlanningEntry,
  ReorderUpdate,
  Sampel,
  SampelMap,
  SampelProduksi,
  WoSizeEntry,
  ZonaCatatan,
} from "./schema";
import { buildNomor, zonaHasContent } from "./utils";

function produksi<T>(action: string, input?: unknown): Promise<T> {
  return invokeEdgeFunction<T>("admin-produksi", action, input);
}

export const fetchSampels = () => produksi<Sampel[]>("sampel-list");

export async function updateSampel(input: {
  id: string;
  nomor: string;
  nama: string;
  tanggal: string | null;
  foto: string[];
}): Promise<void> {
  await produksi("sampel-update", input);
}

export function createPlanning(
  entry: PlanningEntry,
  bahanFotoUrl: string | null | undefined,
  modelFotoUrls: string[] | undefined,
  bahanItems: BahanItemFoto[] | undefined,
  urutan: number | undefined,
): Promise<Sampel> {
  return produksi<Sampel>("sampel-create-planning", {
    nomor: buildNomor(),
    nama: entry.nama,
    tanggal: entry.tanggal,
    bahanFotoUrl,
    modelFotoUrls,
    bahanItems,
    urutan,
    repeat: entry.repeat ? { id: entry.repeat.id, kode: entry.repeat.kode } : null,
  });
}

export async function updatePlanning(input: {
  id: string;
  nomor: string;
  nama: string;
  tanggal: string;
  modelFotoUrls?: string[];
  bahanItems?: BahanItemFoto[];
}): Promise<void> {
  await produksi("sampel-update-planning", input);
}

export async function reorderPlanning(updates: ReorderUpdate[]): Promise<void> {
  if (!updates?.length) return;
  await produksi("sampel-reorder", { updates });
}

export async function markSampelDibuat(input: {
  id: string;
  nomor: string;
  nama: string;
  foto: string[];
}): Promise<void> {
  await produksi("sampel-dibuat", input);
}

export const mundurStepSampel = (sampel: Sampel) =>
  produksi<"approved" | "draft" | "planning" | null>("sampel-mundur", { id: sampel.id });

export async function setWoSelesai(input: {
  id: string;
  nomor: string;
  nama: string;
  selesai: boolean;
}): Promise<void> {
  await produksi("sampel-wo-selesai", input);
}

export async function approveRepeat(input: {
  id: string;
  foto?: string[];
  catatan?: string | null;
}): Promise<void> {
  await produksi("sampel-approve-repeat", input);
}

export async function saveBatchDecisions(
  decisions: DecisionsMap,
  sampelMap: SampelMap,
): Promise<Array<[string, Decision]>> {
  const toProcess = Object.entries(decisions).filter(([, d]) => d.choice !== null);
  if (toProcess.length === 0) return toProcess;
  await produksi("sampel-decisions", {
    decisions: toProcess.map(([id, dec]) => ({
      id,
      choice: dec.choice,
      catatan: dec.catatan,
      alasan: dec.alasan,
      nomor: sampelMap[id]?.nomor,
      nama: sampelMap[id]?.nama,
      createdBy: sampelMap[id]?.created_by,
    })),
  });
  return toProcess;
}

export async function togglePinned(id: string, pinned: boolean): Promise<void> {
  await produksi("sampel-pin", { id, pinned });
}

export async function saveWoDraft({
  sampel,
  sizes,
  zonaCatatan,
}: {
  sampel: Sampel;
  sizes?: WoSizeEntry[];
  zonaCatatan?: ZonaCatatan | null;
}): Promise<void> {
  await produksi("sampel-wo-draft", {
    id: sampel.id,
    sizes,
    zonaCatatan: zonaHasContent(zonaCatatan) ? zonaCatatan : null,
  });
}

export async function logWorkOrder({
  sampel,
  sizes,
  zonaCatatan,
}: {
  sampel: Sampel;
  sizes?: WoSizeEntry[];
  zonaCatatan?: ZonaCatatan | null;
}): Promise<void> {
  await produksi("sampel-wo-log", {
    sampel: {
      id: sampel.id,
      nomor: sampel.nomor,
      nama: sampel.nama,
      status: sampel.status,
      wo_sampel_at: sampel.wo_sampel_at,
    },
    sizes,
    zonaCatatan: zonaHasContent(zonaCatatan) ? zonaCatatan : null,
  });
}

export async function deleteSampel(id: string): Promise<void> {
  await produksi("sampel-delete", { id });
}

export const fetchSampelProduksi = (id: string) =>
  produksi<SampelProduksi>("sampel-produksi", { id });
