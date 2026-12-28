import { filterByText, type SearchResults } from "@deera/shared/features/search/hooks";
import { Banknote, HandCoins, User, Wallet } from "lucide-react";
import { fmtRp, fmtTanggal, fmtTanggalPendek } from "../../shared/lib/format";
import { useGajianList } from "../gajian/hooks";
import { useKaryawanList } from "../karyawan/hooks";
import { timLabel } from "../karyawan/utils";
import { useKasbonList } from "../kasbon/hooks";
import { usePettycashAll } from "../pettycash/hooks";

const MAX_ROWS = 20;

export function useFinanceSearchResults(query: string): SearchResults {
  const employees = useKaryawanList();
  const advances = useKasbonList();
  const payrolls = useGajianList();
  const pettyCash = usePettycashAll();

  const foundEmployees = filterByText(employees.karyawan, query, (k) => [
    "karyawan",
    k.nama,
    timLabel(k.tim),
    k.nama_bank,
  ]);
  const foundAdvances = filterByText(advances.rows, query, (k) => [
    "kasbon utang",
    k.karyawan?.nama,
    k.keterangan,
    k.jumlah,
    k.status === "belum" ? "belum lunas" : "lunas",
  ]);
  const foundPayrolls = filterByText(payrolls.gajianList, query, (g) => [
    "gajian",
    fmtTanggal(g.tanggal_sabtu),
    g.tanggal_sabtu,
    g.status,
    g.catatan,
  ]);
  const foundPettyCash = filterByText(pettyCash.rows, query, (r) => [
    "petty cash kas",
    r.kategori,
    r.keterangan,
    r.jumlah,
    fmtTanggal(r.tanggal),
  ]);

  return {
    groups: [
      {
        key: "employees",
        label: "Karyawan",
        items: foundEmployees.slice(0, MAX_ROWS).map((k) => ({
          key: `employee-${k.id}`,
          title: k.nama,
          detail: timLabel(k.tim),
          badge: k.aktif ? null : "Non-aktif",
          Icon: User,
          target: { page: "/karyawan", tab: k.aktif ? undefined : "nonaktif", open: k.id },
        })),
      },
      {
        key: "advances",
        label: "Kasbon",
        items: foundAdvances.slice(0, MAX_ROWS).map((k) => ({
          key: `advance-${k.id}`,
          title: k.karyawan?.nama ?? "Tanpa nama",
          detail: [`Sisa ${fmtRp(k.sisa)}`, fmtTanggalPendek(k.tanggal), k.keterangan]
            .filter(Boolean)
            .join(" · "),
          badge: k.status === "belum" ? "Belum lunas" : "Lunas",
          Icon: HandCoins,
          target: { page: "/kasbon", tab: k.status, open: k.id },
        })),
      },
      {
        key: "payrolls",
        label: "Gajian",
        items: foundPayrolls.slice(0, MAX_ROWS).map((g) => ({
          key: `payroll-${g.id}`,
          title: `Sabtu, ${fmtTanggalPendek(g.tanggal_sabtu)}`,
          detail: g.total_gaji ? fmtRp(g.total_gaji) : null,
          badge: g.status === "final" ? "Final" : "Draf",
          Icon: Wallet,
          target: { page: `/gajian/${g.id}` },
        })),
      },
      {
        key: "petty-cash",
        label: "Petty Cash",
        items: foundPettyCash.slice(0, MAX_ROWS).map((r) => ({
          key: `petty-cash-${r.id}`,
          title: r.keterangan || r.kategori,
          detail: [fmtRp(r.jumlah), r.kategori, fmtTanggalPendek(r.tanggal)].join(" · "),
          badge: r.jenis === "isi" ? "Isi ulang" : "Keluar",
          Icon: Banknote,
          target: { page: "/pettycash", open: r.id },
        })),
      },
    ],
    loading: employees.loading || advances.loading || payrolls.loading || pettyCash.loading,
    failed: !!advances.loadError || !!pettyCash.loadError,
  };
}
