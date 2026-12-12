import { supabase } from "@deera/shared/lib/supabase";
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

export async function fetchKasbonAll(): Promise<Kasbon[]> {
  const { data, error } = await supabase
    .from("kasbon")
    .select("*, karyawan(nama, no_rekening, nama_bank)")
    .order("tanggal", { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function createOrAccumulateKasbon({
  karyawanId,
  tanggal,
  jumlah,
  keterangan,
  existingRows,
}: CreateKasbonArgs): Promise<CreateKasbonResult> {
  const existingBelum = (existingRows ?? []).find(
    (r) => r.karyawan_id === karyawanId && r.status === "belum",
  );
  if (existingBelum) {
    const newJumlah = existingBelum.jumlah + jumlah;
    const newSisa = existingBelum.sisa + jumlah;
    const newTambahan = [...(existingBelum.tambahan ?? []), { tanggal, jumlah, keterangan }];
    const { error } = await supabase
      .from("kasbon")
      .update({
        jumlah: newJumlah,
        sisa: newSisa,
        tambahan: newTambahan,
      })
      .eq("id", existingBelum.id);
    if (error) throw error;
    return { accumulated: true, karyawanNama: existingBelum.karyawan?.nama ?? "", newJumlah };
  }
  const { error } = await supabase.from("kasbon").insert({
    karyawan_id: karyawanId,
    tanggal,
    jumlah,
    sisa: jumlah,
    keterangan,
    status: "belum",
    cicilan: [],
    tambahan: [],
  });
  if (error) throw error;
  return { accumulated: false };
}

export async function updateKasbonJumlah({
  initial,
  jumlah,
  tanggal,
  keterangan,
}: UpdateKasbonJumlahArgs): Promise<KasbonSaldoResult> {
  const totalDibayar = initial.jumlah - initial.sisa;
  const newSisa = jumlah - totalDibayar;
  const newStatus: KasbonStatus = newSisa <= 0 ? "lunas" : "belum";
  const { error } = await supabase
    .from("kasbon")
    .update({
      jumlah,
      sisa: newSisa,
      status: newStatus,
      keterangan: keterangan ?? initial?.keterangan ?? null,
      tanggal,
    })
    .eq("id", initial.id);
  if (error) throw error;
  return { newSisa, newStatus };
}

export async function deleteKasbon(id: string): Promise<void> {
  const { error } = await supabase.from("kasbon").delete().eq("id", id);
  if (error) throw error;
}

export async function payCicilan({
  kasbon,
  jumlah,
  tanggal,
  keterangan,
}: PayCicilanArgs): Promise<KasbonSaldoResult> {
  const newCicilan = [...(kasbon.cicilan ?? []), { tanggal, jumlah, keterangan }];
  const newSisa = Math.max(0, kasbon.sisa - jumlah);
  const newStatus: KasbonStatus = newSisa <= 0 ? "lunas" : "belum";
  const { error } = await supabase
    .from("kasbon")
    .update({
      cicilan: newCicilan,
      sisa: newSisa,
      status: newStatus,
    })
    .eq("id", kasbon.id);
  if (error) throw error;
  return { newSisa, newStatus };
}

export async function updateKasbonRiwayatItem({
  kasbon,
  jenis,
  index,
  tanggal,
  jumlah,
  keterangan,
}: UpdateRiwayatItemArgs): Promise<KasbonSaldoResult & { newJumlah: number }> {
  const key = jenis === "tambah" ? "tambahan" : "cicilan";
  const list = [...(kasbon[key] ?? [])];
  const old = list[index];
  if (!old) throw new Error("Riwayat tidak ditemukan.");
  const delta = jumlah - old.jumlah;
  list[index] = { tanggal, jumlah, keterangan };

  const newJumlah = jenis === "tambah" ? kasbon.jumlah + delta : kasbon.jumlah;
  const newSisa = jenis === "tambah" ? kasbon.sisa + delta : kasbon.sisa - delta;
  if (newSisa < 0) throw new Error("Perubahan ini membuat sisa kasbon jadi negatif.");
  const newStatus: KasbonStatus = newSisa <= 0 ? "lunas" : "belum";

  const { error } = await supabase
    .from("kasbon")
    .update({
      [key]: list,
      jumlah: newJumlah,
      sisa: newSisa,
      status: newStatus,
    })
    .eq("id", kasbon.id);
  if (error) throw error;
  return { newJumlah, newSisa, newStatus };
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
