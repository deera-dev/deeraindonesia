import { Button, DataTable, EmptyState } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import BarPage from "../../../shared/components/BarPage";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useDeleteFinishing, useFinishing } from "../hooks";
import { useGajianLocked } from "../lock";
import type { FinishingItem } from "../schema";
import EntryCard from "./EntryCard";
import { TEAM_TABLE_WIDTH } from "./EntryList";
import FinishingForm from "./FinishingForm";
import FinishingStockModal from "./FinishingStockModal";

interface TabFinishingProps {
  gajianId: string;
  karyawanList: Karyawan[];
}

export default function TabFinishing({ gajianId, karyawanList }: TabFinishingProps) {
  const locked = useGajianLocked();
  const { record, loading } = useFinishing(gajianId);
  const deleteFinishing = useDeleteFinishing();
  const askConfirm = useConfirm();
  const wide = useWideScreen(TEAM_TABLE_WIDTH);
  const [showForm, setShowForm] = useState(false);
  const [reconcile, setReconcile] = useState<{
    items: FinishingItem[];
    gajianFinishingId: string | null;
  } | null>(null);
  const items = record?.items ?? [];
  const stokItems = items.filter((it) => Number(it.jumlah) > 0);
  const stokPcs = stokItems.reduce((n, it) => n + (Number(it.jumlah) || 0), 0);

  async function handleDelete(id: string) {
    const ok = await askConfirm({
      title: "Hapus data finishing ini?",
      confirmLabel: "Ya, Hapus",
      danger: true,
    });
    if (!ok) return;
    try {
      await deleteFinishing(id);
      toast.success("Data finishing dihapus.");
    } catch (err) {
      toast.error(errorText("Data finishing belum terhapus.", err));
    }
  }

  if (loading) {
    return <p className="py-8 text-center font-body text-sm text-aurum-text-muted">Memuat...</p>;
  }

  return (
    <BarPage
      summary={record ? `${stokItems.length} kode, ${stokPcs} pcs` : undefined}
      total={record ? fmtRp(record.total_upah) : undefined}
      bar={
        record && stokItems.length > 0 ? (
          <Button
            variant="highlight"
            className="max-w-[55%] leading-tight"
            onClick={() => setReconcile({ items: stokItems, gajianFinishingId: record.id })}
          >
            Masukkan ke Stok Gudang
          </Button>
        ) : (
          !record &&
          !locked && (
            <Button variant="highlight" onClick={() => setShowForm(true)}>
              + Input Finishing
            </Button>
          )
        )
      }
    >
      {!record ? (
        <EmptyState message="Belum ada data finishing." />
      ) : (
        <div className="space-y-2">
          <EntryCard
            done
            nama={karyawanList.find((k) => k.id === record.karyawan_id)?.nama ?? "Belum dipilih"}
            sub={`${items.length} kode, ${stokPcs} pcs`}
            amount={record.total_upah}
            onEdit={() => setShowForm(true)}
            onDelete={() => handleDelete(record.id)}
          />
          {wide ? (
            <FinishingTable items={items} />
          ) : (
            <ul className="rounded-[22px] bg-aurum-surface px-4 py-1 divide-y divide-aurum-border font-body">
              {items.map((it, i) => (
                <li key={i} className="flex items-baseline justify-between gap-3 py-2.5">
                  <span className="shrink-0 max-w-[60%] text-base font-bold text-aurum-text break-words">
                    {it.kode_produk || `Produk ${i + 1}`}
                  </span>
                  <span className="min-w-0 text-right text-sm font-semibold tabular-nums text-aurum-text-muted">
                    {[
                      `${it.jumlah} pcs`,
                      it.kancing_qty ? `${it.kancing_qty} kancing` : "",
                      it.pakai_lubang && it.lubang_qty ? `${it.lubang_qty} lubang` : "",
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {showForm && !locked && (
        <FinishingForm
          gajianId={gajianId}
          initial={record}
          karyawanList={karyawanList}
          onClose={() => setShowForm(false)}
          onSave={() => setShowForm(false)}
        />
      )}
      {reconcile && (
        <FinishingStockModal
          items={reconcile.items}
          gajianFinishingId={reconcile.gajianFinishingId}
          onClose={() => setReconcile(null)}
        />
      )}
    </BarPage>
  );
}

function FinishingTable({ items }: { items: FinishingItem[] }) {
  return (
    <DataTable
      caption="Kode yang sudah finishing"
      rows={items.map((it, i) => ({ it, kode: it.kode_produk || `Produk ${i + 1}`, i }))}
      rowKey={(r) => String(r.i)}
      columns={[
        {
          key: "kode",
          label: "Kode",
          grow: true,
          cell: (r) => <span className="font-extrabold">{r.kode}</span>,
        },
        { key: "pcs", label: "Pcs", align: "right", cell: (r) => r.it.jumlah },
        { key: "kancing", label: "Kancing", align: "right", cell: (r) => r.it.kancing_qty || "" },
        {
          key: "lubang",
          label: "Lubang",
          align: "right",
          cell: (r) => (r.it.pakai_lubang && r.it.lubang_qty) || "",
        },
      ]}
    />
  );
}
