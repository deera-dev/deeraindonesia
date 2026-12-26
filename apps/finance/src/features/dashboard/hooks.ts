import { useState } from "react";
import { getSabtu } from "../../shared/lib/format";
import { useCreateGajianPeriode, useGajianList } from "../gajian";
import { useKasbonList } from "../kasbon";
import { usePettycashAll } from "../pettycash";
import { buildPerluTindakan, gajianSebelum } from "./utils";

export type { Tindakan } from "./utils";

export function useDashboardStats() {
  const { gajianList, loading: loadingGajian } = useGajianList();
  const { rows: kasbonRows, loading: loadingKasbon } = useKasbonList();
  const { saldo: pettycashSaldo, loading: loadingPettycash } = usePettycashAll();

  const kasbonBelum = kasbonRows.filter((k) => k.status === "belum");
  const kasbonCount = kasbonBelum.length;
  const totalSisaKasbon = kasbonBelum.reduce((s, k) => s + (k.sisa || 0), 0);

  const sabtuIni = getSabtu();
  const gajianMingguIni = gajianList.find((g) => g.tanggal_sabtu === sabtuIni) ?? null;

  return {
    sabtuIni,
    gajianMingguIni,
    gajianLalu: gajianSebelum(gajianList, sabtuIni),
    perluTindakan: buildPerluTindakan(gajianList, sabtuIni, pettycashSaldo),
    gajianRecent: gajianList.slice(0, 5),
    pettycashSaldo,
    kasbonCount,
    totalSisaKasbon,
    loading: loadingGajian || loadingKasbon || loadingPettycash,
  };
}

export function useBuatGajian() {
  const createGajianPeriode = useCreateGajianPeriode();
  const [creating, setCreating] = useState(false);
  async function buatGajian(tanggalSabtu: string) {
    setCreating(true);
    try {
      return await createGajianPeriode(tanggalSabtu);
    } finally {
      setCreating(false);
    }
  }
  return { buatGajian, creating };
}
