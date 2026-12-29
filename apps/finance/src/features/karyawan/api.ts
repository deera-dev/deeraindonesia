import { invokeAction } from "../../shared/lib/edgeFunction";
import type { Karyawan, KaryawanPayload } from "./schema";

const FN = "finance-karyawan";

export async function fetchKaryawanAktif(): Promise<Karyawan[]> {
  return invokeAction<Karyawan[]>(
    FN,
    "list",
    { onlyActive: true },
    "Data karyawan belum bisa dimuat.",
  );
}

export async function fetchKaryawanAll(): Promise<Karyawan[]> {
  return invokeAction<Karyawan[]>(FN, "list", {}, "Data karyawan belum bisa dimuat.");
}

export async function saveKaryawan({
  payload,
  editing,
}: {
  payload: KaryawanPayload;
  editing: Pick<Karyawan, "id"> | null | undefined;
}): Promise<void> {
  await invokeAction(
    FN,
    "save",
    { id: editing?.id ?? null, payload },
    "Data karyawan belum tersimpan.",
  );
}

export async function toggleKaryawanAktif(karyawan: Pick<Karyawan, "id" | "aktif">): Promise<void> {
  await invokeAction(
    FN,
    "set-aktif",
    { id: karyawan.id, aktif: !karyawan.aktif },
    "Status karyawan belum tersimpan.",
  );
}
