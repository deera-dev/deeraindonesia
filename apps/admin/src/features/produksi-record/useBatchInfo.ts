import { localDateStr } from "@deera/shared/lib/bepUtils";
import { useState } from "react";
import { useKaryawanPotongQuery } from "./queries";
import type { ProduksiBatch } from "./schema";
import { genBatchNo } from "./utils";

/** Batch number, date and cutter: the same for every code in one batch. */
export function useBatchInfo(initial?: ProduksiBatch | null) {
  const tukangList = useKaryawanPotongQuery().data ?? [];
  const [batchNo, setBatchNo] = useState(initial?.batch_no ?? genBatchNo());
  const [tanggal, setTanggal] = useState(initial?.tanggal_produksi ?? localDateStr());
  const [tukangId, setTukangId] = useState(initial?.tukang_potong_id ?? "");
  // Someone who stopped working here still cut this batch.
  const saved =
    initial?.tukang_potong_id && initial.tukang_potong_nama
      ? { id: initial.tukang_potong_id, nama: initial.tukang_potong_nama }
      : null;
  const isGone = saved !== null && !tukangList.some((k) => k.id === saved.id);
  const shownList = isGone ? [...tukangList, saved] : tukangList;
  const nama = shownList.find((k) => k.id === tukangId)?.nama ?? "";
  return {
    batchNo,
    setBatchNo,
    tanggal,
    setTanggal,
    tukangList: shownList,
    tukangId,
    setTukangId,
    fields: {
      batchNo,
      tanggal,
      tukangPotongId: tukangId || null,
      tukangPotongNama: nama || null,
    },
  };
}

export type BatchInfo = ReturnType<typeof useBatchInfo>;
