import { useSearchDialog } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useNavigate } from "@tanstack/react-router";
import { Banknote, HandCoins, type LucideIcon } from "lucide-react";
import FinanceLayout from "../../../shared/components/FinanceLayout";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, fmtTanggalPendek } from "../../../shared/lib/format";
import AngkaList from "../components/AngkaList";
import PekanIniCard from "../components/PekanIniCard";
import TindakanList from "../components/TindakanList";
import { useBuatGajian, useDashboardStats } from "../hooks";

export default function DashboardPage() {
  const navigate = useNavigate();
  const {
    sabtuIni,
    gajianMingguIni,
    gajianLalu,
    perluTindakan,
    pettycashSaldo,
    kasbonCount,
    totalSisaKasbon,
    loading,
  } = useDashboardStats();
  const { buatGajian, creating } = useBuatGajian();
  const { setTarget } = useSearchDialog();

  const bukaGajian = (id: string) => navigate({ to: "/gajian/$id", params: { id } });
  async function buatGajianMingguIni() {
    if (creating) return;
    try {
      bukaGajian(await buatGajian(sabtuIni));
    } catch (err) {
      toast.error(errorText("Gajian belum dibuat.", err));
    }
  }
  /** The page opens its own form when it finds this target. */
  function bukaForm(page: "/pettycash" | "/kasbon") {
    setTarget({ page, create: true });
    navigate({ to: page });
  }

  return (
    <FinanceLayout title="Beranda">
      <div className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-4">
        <div className="grid grid-cols-2 gap-3 lg:col-start-2 lg:row-start-1 lg:gap-4">
          <FormTile tone="sky" Icon={Banknote} onClick={() => bukaForm("/pettycash")}>
            Catat pengeluaran
          </FormTile>
          <FormTile tone="peach" Icon={HandCoins} onClick={() => bukaForm("/kasbon")}>
            Kasbon baru
          </FormTile>
        </div>
        {loading ? (
          <p className="text-base text-aurum-text-muted text-center py-12 lg:col-span-2">
            Memuat...
          </p>
        ) : (
          <>
            <PekanIniCard
              sabtu={sabtuIni}
              gajian={gajianMingguIni}
              creating={creating}
              onBuat={buatGajianMingguIni}
              onBuka={bukaGajian}
            />
            <TindakanList
              items={perluTindakan}
              onBukaGajian={bukaGajian}
              onPettycash={() => navigate({ to: "/pettycash" })}
            />
            <AngkaList
              items={[
                {
                  label: "Saldo kas",
                  value: fmtRp(pettycashSaldo),
                  minus: pettycashSaldo < 0,
                  onOpen: () => navigate({ to: "/pettycash" }),
                },
                {
                  label: "Sisa kasbon",
                  value: fmtRp(totalSisaKasbon),
                  note: `${kasbonCount} kasbon belum lunas`,
                  onOpen: () => {
                    setTarget({ page: "/kasbon", tab: "belum" });
                    navigate({ to: "/kasbon" });
                  },
                },
                {
                  label: "Gaji minggu lalu",
                  value: gajianLalu ? fmtRp(gajianLalu.total_gaji) : "",
                  note: gajianLalu
                    ? `Sabtu, ${fmtTanggalPendek(gajianLalu.tanggal_sabtu)}`
                    : "Belum ada gajian",
                  onOpen: gajianLalu ? () => bukaGajian(gajianLalu.id) : undefined,
                },
              ]}
            />
          </>
        )}
      </div>
    </FinanceLayout>
  );
}

function FormTile({
  tone,
  Icon,
  onClick,
  children,
}: {
  tone: "sky" | "peach";
  Icon: LucideIcon;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`aurum-tile aurum-tile--${tone} min-h-[96px] lg:min-h-[156px] lg:p-5 lg:text-lg flex flex-col justify-between gap-3 text-left font-body text-base font-extrabold leading-tight hover:brightness-95`}
    >
      <span
        aria-hidden="true"
        className="w-10 h-10 rounded-full bg-white/60 flex items-center justify-center"
      >
        <Icon size={20} />
      </span>
      {children}
    </button>
  );
}
