import {
  Button,
  ConfirmDialog,
  EmptyState,
  OverflowMenu,
  RowList,
  Tabs,
} from "@deera/shared/components/aurum";
import { useProducts } from "@deera/shared/features/products/hooks";
import { highlightRecord, useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useMemo, useState } from "react";
import ProduksiLayout from "../../../shared/components/ProduksiLayout";
import { type Shipment, useBatalKirimCmtJahit, useShipments } from "../hooks";
import type { KirimGroup, TandaiDibayarTarget } from "../schema";
import type { CmtTab } from "../utils";
import CmtFullTab, { type FullKind } from "./CmtFullTab";
import EditKirimModal from "./EditKirimModal";
import InvoiceCmtModal from "./InvoiceCmtModal";
import KasbonVendorModal from "./KasbonVendorModal";
import KirimForm from "./KirimForm";
import SetorModal from "./SetorModal";
import ShipmentRow from "./ShipmentRow";
import ShipmentScreen, { type ShipmentDialog } from "./ShipmentScreen";
import SuratJalanCmtModal from "./SuratJalanCmtModal";
import TandaiDibayarModal from "./TandaiDibayarModal";
import UbahQtyModal from "./UbahQtyModal";

type PageTab = "semua" | CmtTab;

const PAGE = 40;
const EMPTY: Record<Exclude<PageTab, "full">, string> = {
  semua: "Belum ada kiriman ke vendor.",
  vendor: "Nggak ada potongan di vendor.",
  bayar: "Semua kiriman yang balik udah dibayar.",
  selesai: "Belum ada kiriman yang selesai.",
};

export default function CmtPage() {
  const { shipments, inTab, kasbonRows, loading } = useShipments();
  const batalKirim = useBatalKirimCmtJahit();
  const { products } = useProducts();
  const photos = useMemo(
    () => new Map((products ?? []).map((p) => [p.kode, p.image ?? null])),
    [products],
  );
  const photoOf = (kode: string) => photos.get(kode);

  const [tab, setTab] = useState<PageTab>("semua");
  const [limit, setLimit] = useState(PAGE);
  const [fullKind, setFullKind] = useState<FullKind>("bahan");
  const [isSending, setIsSending] = useState(false);
  const [isFullForm, setIsFullForm] = useState(false);
  const [isKasbon, setIsKasbon] = useState(false);
  const [openNo, setOpenNo] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ kind: ShipmentDialog; kirimNo: string } | null>(null);
  const [paying, setPaying] = useState<TandaiDibayarTarget | null>(null);
  const [cancelling, setCancelling] = useState(false);

  const find = (no?: string | null) => shipments.find((s) => s.group.kirimNo === no) ?? null;
  const current = find(openNo);
  const target = find(dialog?.kirimNo);
  const closeDialog = () => setDialog(null);

  useSearchTarget(
    "/produksi/vendor",
    ({ tab: next, open, create }) => {
      if (next === "kasbon") {
        setIsKasbon(true);
        return;
      }
      if (next === "full" || next === "full-barang") {
        setTab("full");
        setFullKind(next === "full" ? "bahan" : "barang");
        if (open) highlightRecord(open);
        return;
      }
      setTab(find(open)?.tab ?? "vendor");
      if (open) highlightRecord(open);
      if (create) setIsSending(true);
    },
    !loading,
  );

  async function handleCancel(group: KirimGroup) {
    setCancelling(true);
    try {
      await batalKirim({
        kirimNo: group.kirimNo,
        ids: group.rows.filter((r) => r.status !== "selesai").map((r) => r.id),
      });
      toast.success("Kiriman dibatalkan.");
      closeDialog();
      setOpenNo(null);
    } catch (err) {
      toast.error(friendlyError("membatalkan pengiriman", err));
    } finally {
      setCancelling(false);
    }
  }

  const rows = (list: Shipment[]) => (
    <RowList>
      {list.map((s) => (
        <ShipmentRow
          key={s.group.kirimNo}
          shipment={s}
          photoOf={photoOf}
          onOpen={() => setOpenNo(s.group.kirimNo)}
          onReceive={() => setDialog({ kind: "terima", kirimNo: s.group.kirimNo })}
          onPaid={() => setPaying({ group: s.group, ...s.money })}
        />
      ))}
    </RowList>
  );
  const list = tab === "full" ? [] : tab === "semua" ? shipments : inTab(tab);
  // Only finished shipments wait behind the button.
  const shown = list.filter((s, i) => i < limit || tab !== "semua" || s.tab !== "selesai");

  return (
    <ProduksiLayout
      headerAction={
        <div className="flex items-center gap-1">
          {tab === "full" ? (
            <Button size="sm" onClick={() => setIsFullForm(true)}>
              {fullKind === "bahan" ? "+ Kirim bahan" : "+ Terima"}
            </Button>
          ) : (
            <Button size="sm" onClick={() => setIsSending(true)}>
              + Kirim
            </Button>
          )}
          <OverflowMenu
            items={[{ key: "kasbon", label: "Kasbon vendor", onClick: () => setIsKasbon(true) }]}
          />
        </div>
      }
    >
      <div className="-mx-4 -mt-2 mb-2">
        <Tabs<PageTab>
          label="Kiriman CMT"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "semua", label: "Semua" },
            { value: "vendor", label: "Di vendor", count: inTab("vendor").length },
            { value: "bayar", label: "Belum dibayar", count: inTab("bayar").length },
            { value: "selesai", label: "Selesai" },
            { value: "full", label: "CMT Full" },
          ]}
        />
      </div>

      {tab === "full" ? (
        <CmtFullTab
          kind={fullKind}
          onKind={setFullKind}
          isFormOpen={isFullForm}
          onCloseForm={() => setIsFullForm(false)}
          photoOf={photoOf}
        />
      ) : loading ? (
        <p className="py-10 text-center font-body text-sm text-aurum-text-muted">Memuat...</p>
      ) : list.length === 0 ? (
        <EmptyState
          message={EMPTY[tab]}
          action={
            tab === "vendor" || tab === "semua"
              ? { label: "+ Kirim", onClick: () => setIsSending(true) }
              : undefined
          }
        />
      ) : (
        <div className="space-y-2">
          {rows(shown)}
          {shown.length < list.length && (
            <Button variant="ghost" className="w-full" onClick={() => setLimit((n) => n + PAGE)}>
              Tampilkan lebih banyak
            </Button>
          )}
        </div>
      )}

      {isSending && <KirimForm onClose={() => setIsSending(false)} />}
      {current && (
        <ShipmentScreen
          key={current.group.kirimNo}
          shipment={current}
          photoOf={photoOf}
          onDialog={(kind) => setDialog({ kind, kirimNo: current.group.kirimNo })}
          onPaid={setPaying}
          onBack={() => setOpenNo(null)}
        />
      )}
      {target && dialog?.kind === "terima" && (
        <SetorModal group={target.group} photoOf={photoOf} onClose={closeDialog} />
      )}
      {target && dialog?.kind === "qty" && (
        <UbahQtyModal group={target.group} photoOf={photoOf} onClose={closeDialog} />
      )}
      {target && dialog?.kind === "edit" && (
        <EditKirimModal group={target.group} onClose={closeDialog} />
      )}
      {target && dialog?.kind === "surat" && (
        <SuratJalanCmtModal group={target.group} onClose={closeDialog} />
      )}
      {target && dialog?.kind === "invoice" && (
        <InvoiceCmtModal
          group={target.group}
          kasbonRows={kasbonRows}
          dibayar={target.dibayar}
          onClose={closeDialog}
        />
      )}
      {paying && <TandaiDibayarModal {...paying} onClose={() => setPaying(null)} />}
      {isKasbon && <KasbonVendorModal onClose={() => setIsKasbon(false)} />}
      <ConfirmDialog
        open={target !== null && dialog?.kind === "batal"}
        title="Batalkan kiriman?"
        message={`Kiriman ${target?.group.kirimNo ?? ""} ke ${target?.group.namaVendor ?? ""} dibatalkan, potongannya balik lagi ke kita.`}
        confirmLabel="Ya, batalkan"
        cancelLabel="Nggak jadi"
        danger
        loading={cancelling}
        onConfirm={() => target && void handleCancel(target.group)}
        onCancel={closeDialog}
      />
    </ProduksiLayout>
  );
}
