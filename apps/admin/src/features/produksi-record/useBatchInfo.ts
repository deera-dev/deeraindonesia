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
  const nama = tukangList.find((k) => k.id === tukangId)?.nama ?? "";
  return {
    batchNo,
    setBatchNo,
    tanggal,
    setTanggal,
    tukangList,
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
