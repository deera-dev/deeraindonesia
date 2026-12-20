import { supabase } from "@deera/shared/lib/supabase";
import { invokeAction } from "../../shared/lib/edgeFunction";
import type {
  CreateKasbonArgs,
  CreateKasbonResult,
  Kasbon,
  KasbonBelumLunas,
  KasbonDeductionArgs,
  KasbonSaldoResult,
  KasbonStatus,
  PayCicilanArgs,
  UpdateKasbonJumlahArgs,
  UpdateRiwayatItemArgs,
} from "./schema";

const FN = "finance-kasbon";

export async function fetchKasbonAll(): Promise<Kasbon[]> {
  return invokeAction<Kasbon[]>(FN, "list", {}, "Data kasbon belum bisa dimuat.");
}

export async function createOrAccumulateKasbon({
  karyawanId,
  tanggal,
  jumlah,
  keterangan,
}: CreateKasbonArgs): Promise<CreateKasbonResult> {
  const result = await invokeAction<{
    accumulated: boolean;
    karyawan_nama?: string;
    new_jumlah?: number;
  }>(FN, "add", { karyawanId, tanggal, jumlah, keterangan }, "Kasbon belum tersimpan.");
  if (!result.accumulated) return { accumulated: false };
  return {
    accumulated: true,
    karyawanNama: result.karyawan_nama ?? "",
    newJumlah: result.new_jumlah ?? 0,
  };
}

interface SaldoResponse {
  new_sisa: number;
  new_status: KasbonStatus;
}

export async function updateKasbonJumlah({
  initial,
  jumlah,
  tanggal,
  keterangan,
}: UpdateKasbonJumlahArgs): Promise<KasbonSaldoResult> {
  const r = await invokeAction<SaldoResponse>(
    FN,
    "update-jumlah",
    { id: initial.id, jumlah, tanggal, keterangan: keterangan ?? null },
    "Kasbon belum tersimpan.",
  );
  return { newSisa: r.new_sisa, newStatus: r.new_status };
}

export async function deleteKasbon(id: string): Promise<void> {
  await invokeAction(FN, "remove", { id }, "Kasbon belum terhapus.");
}

export async function payCicilan({
  kasbon,
  jumlah,
  tanggal,
  keterangan,
}: PayCicilanArgs): Promise<KasbonSaldoResult> {
  const r = await invokeAction<SaldoResponse>(
    FN,
    "pay",
    { id: kasbon.id, tanggal, jumlah, keterangan: keterangan ?? null },
    "Cicilan belum tersimpan.",
  );
  return { newSisa: r.new_sisa, newStatus: r.new_status };
}

export async function updateKasbonRiwayatItem({
  kasbon,
  jenis,
  index,
  tanggal,
  jumlah,
  keterangan,
}: UpdateRiwayatItemArgs): Promise<KasbonSaldoResult & { newJumlah: number }> {
  const r = await invokeAction<SaldoResponse & { new_jumlah: number }>(
    FN,
    "update-riwayat",
    { id: kasbon.id, jenis, index, tanggal, jumlah, keterangan: keterangan ?? null },
    "Riwayat belum tersimpan.",
  );
  return { newJumlah: r.new_jumlah, newSisa: r.new_sisa, newStatus: r.new_status };
}

export async function getKasbonBelumLunasByKaryawanIds(
  ids: string[] | null | undefined,
): Promise<KasbonBelumLunas[]> {
  if (!ids?.length) return [];
  const { data, error } = await supabase
    .from("kasbon")
    .select("id, karyawan_id, jumlah, sisa, cicilan, keterangan, karyawan(nama)")
    .in("karyawan_id", ids)
    .eq("status", "belum")
    .gt("sisa", 0)
    .order("tanggal");
  if (error) throw error;
  return (data ?? []) as unknown as KasbonBelumLunas[];
}

export async function applyKasbonDeductionFromGajian(
  kasbonRow: Pick<Kasbon, "id" | "sisa" | "cicilan">,
  { jumlah, tanggal, keterangan }: KasbonDeductionArgs,
): Promise<void> {
  const newSisa = Math.max(0, kasbonRow.sisa - jumlah);
  const newCicilan = [...(kasbonRow.cicilan ?? []), { tanggal, jumlah, keterangan }];
  const { error } = await supabase
    .from("kasbon")
    .update({
      sisa: newSisa,
      status: newSisa === 0 ? "lunas" : "belum",
      cicilan: newCicilan,
    })
    .eq("id", kasbonRow.id);
  if (error) throw error;
}
