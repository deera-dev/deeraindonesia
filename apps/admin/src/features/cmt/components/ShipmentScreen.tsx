import {
  Button,
  DenseTable,
  OverflowMenu,
  type OverflowMenuItem,
  PhotoThumb,
} from "@deera/shared/components/aurum";
import { useEffect, useState } from "react";
import TaskScreen from "../../../shared/components/TaskScreen";
import type { Shipment } from "../hooks";
import type { CmtJahitKirimRow, TandaiDibayarTarget } from "../schema";
import { fmtTanggal, groupRowsByKode, namaWarna } from "../utils";
import { cardCls } from "./fields";
import KasbonVendorForm from "./KasbonVendorForm";
import WageCard from "./WageCard";

export type ShipmentDialog = "terima" | "qty" | "edit" | "surat" | "invoice" | "batal";

const STEPS = ["Dikirim", "Diterima", "Dibayar"];

function KodeTable({ rows }: { rows: CmtJahitKirimRow[] }) {
  const sizes = [...new Set(rows.map((r) => r.size))];
  const colors = [...new Set(rows.map((r) => r.warna))];
  const text = (list: CmtJahitKirimRow[]) => {
    if (list.length === 0) return 0;
    const sent = list.reduce((n, r) => n + (Number(r.qty) || 0), 0);
    if (list.every((r) => r.qty_setor == null)) return sent;
    const back = list.reduce((n, r) => n + (Number(r.qty_setor) || 0), 0);
    return back === sent ? sent : `${back} dari ${sent}`;
  };
  return (
    <DenseTable
      caption={`Jumlah ${rows[0]?.kode_produk ?? ""}`}
      firstLabel="Warna"
      columns={[...sizes.map((s) => ({ key: s, label: s })), { key: "total", label: "Total" }]}
      rows={colors.map((w) => {
        const mine = rows.filter((r) => r.warna === w);
        return {
          key: w,
          label: namaWarna(w),
          cells: {
            ...Object.fromEntries(sizes.map((s) => [s, text(mine.filter((r) => r.size === s))])),
            total: text(mine),
          },
        };
      })}
    />
  );
}

/** Everything about one shipment, the step that is due first. */
export default function ShipmentScreen({
  shipment,
  photoOf,
  onDialog,
  onPaid,
  onDraft,
  onBack,
}: {
  shipment: Shipment;
  photoOf: (kode: string) => string | null | undefined;
  onDialog: (dialog: ShipmentDialog) => void;
  onPaid: (target: TandaiDibayarTarget) => void;
  /** Told whether something typed here isn't saved yet. */
  onDraft: (hasDraft: boolean) => void;
  onBack: () => void;
}) {
  const { group, tab, dibayar, lokasi, money } = shipment;
  // Beside the list this screen stays while the shipment in it changes.
  const [kasbonFor, setKasbonFor] = useState<string | null>(null);
  const [isWageChanged, setIsWageChanged] = useState(false);
  const isKasbon = kasbonFor === group.kirimNo;
  const hasDraft = isKasbon || isWageChanged;
  useEffect(() => {
    onDraft(hasDraft);
    return () => onDraft(false);
  }, [hasDraft, onDraft]);
  const isBatal = group.status === "batal";
  const step = dibayar ? 2 : group.status === "dikirim" ? 0 : 1;

  const item = (key: ShipmentDialog, label: string, when = true): OverflowMenuItem[] =>
    when ? [{ key, label, onClick: () => onDialog(key), destructive: key === "batal" }] : [];
  const menu: OverflowMenuItem[] = [
    ...item(
      "qty",
      "Ubah jumlah",
      group.rows.some((r) => r.status === "dikirim"),
    ),
    ...item("edit", "Ubah vendor, tanggal, catatan", !isBatal),
    ...item("surat", "Surat jalan"),
    ...item("invoice", "Invoice", money.totalModal > 0 && !isBatal),
    ...(isBatal
      ? []
      : [{ key: "kasbon", label: "+ Kasbon", onClick: () => setKasbonFor(group.kirimNo) }]),
    ...item("batal", "Batalkan kiriman", tab === "vendor"),
  ];

  return (
    <TaskScreen
      title={group.namaVendor}
      note={[
        group.kirimNo,
        `kirim ${fmtTanggal(group.tanggalKirim)}`,
        group.estimasiSelesai && `balik ${fmtTanggal(group.estimasiSelesai)}`,
        lokasi,
      ]
        .filter(Boolean)
        .join(" · ")}
      onBack={onBack}
      dock
      action={<OverflowMenu label="Aksi lain untuk kiriman ini" items={menu} />}
    >
      <div className="max-w-5xl lg:max-w-none">
        {isBatal ? (
          <p className="mb-4 font-body text-sm font-bold text-aurum-text-muted">
            Kiriman ini dibatalkan.
          </p>
        ) : (
          <ol className="flex gap-1.5 mb-4 max-w-3xl" aria-label="Tahap">
            {STEPS.map((label, i) => (
              <li
                key={label}
                aria-current={i === step ? "step" : undefined}
                className={`flex-1 font-body text-sm font-bold ${i === step ? "text-aurum-text" : "text-aurum-text-muted"}`}
              >
                <span
                  aria-hidden="true"
                  className={`block h-1.5 mb-1.5 rounded-full ${i <= step ? "bg-aurum-accent" : "bg-aurum-border"}`}
                />
                {label}
              </li>
            ))}
          </ol>
        )}
        <div className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 [[data-docked]_&]:grid-cols-1 lg:gap-4 lg:items-start">
          <div className="space-y-3">
            {tab === "vendor" && (
              <section aria-label="Langkah sekarang" className={cardCls}>
                <h2 className="font-body text-xl font-bold leading-tight">Udah balik?</h2>
                <Button
                  className="w-full lg:w-auto lg:min-w-[200px]"
                  onClick={() => onDialog("terima")}
                >
                  Terima barangnya
                </Button>
              </section>
            )}
            <WageCard
              key={group.kirimNo}
              shipment={shipment}
              onPaid={onPaid}
              onDraft={setIsWageChanged}
            />
            {isKasbon && (
              <section aria-label="Kasbon baru" className={cardCls}>
                <KasbonVendorForm namaVendor={group.namaVendor} onDone={() => setKasbonFor(null)} />
              </section>
            )}
          </div>
          <section aria-label="Isi kiriman" className={cardCls}>
            {groupRowsByKode(group.rows).map((k) => (
              <div key={k.kode}>
                <div className="flex items-center gap-3 mb-1 font-body">
                  <PhotoThumb photo={photoOf(k.kode)} compact />
                  <h3 className="flex-1 text-base font-extrabold tabular-nums">{k.kode}</h3>
                </div>
                <KodeTable rows={k.rows} />
              </div>
            ))}
            {group.rows[0]?.catatan && (
              <p className="font-body text-sm text-aurum-text-muted">{group.rows[0].catatan}</p>
            )}
          </section>
        </div>
      </div>
    </TaskScreen>
  );
}
