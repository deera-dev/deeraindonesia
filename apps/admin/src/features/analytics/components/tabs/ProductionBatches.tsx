import { DataTable, Modal, type TableColumn } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { useState } from "react";
import { PRODUCTION_LOW_SELL_THROUGH_PCT } from "../../constants";
import type { ProduksiBatchRow } from "../../schema";
import { fmtDate, fmtDecimal, fmtRp } from "../../utils";
import BatchDetail from "./BatchDetail";

const isLowSellThrough = (b: ProduksiBatchRow) =>
  b.sellThroughPct > 0 && b.sellThroughPct < PRODUCTION_LOW_SELL_THROUGH_PCT;

const COLUMNS: TableColumn<ProduksiBatchRow>[] = [
  { key: "kode", label: "Kode", cell: (b) => b.kodeProduk },
  {
    key: "batch",
    label: "Batch",
    priority: 2,
    cell: (b) => <span className="text-aurum-text-muted">{b.batchNo}</span>,
  },
  {
    key: "tanggal",
    label: "Tanggal",
    cell: (b) => <span className="whitespace-nowrap">{fmtDate(b.tanggalProduksi)}</span>,
  },
  { key: "baju", label: "Baju", align: "right", cell: (b) => b.totalKain },
  {
    key: "hpp",
    label: "HPP per baju",
    align: "right",
    cell: (b) =>
      b.hppPerItem > 0 ? (
        <span className="whitespace-nowrap text-aurum-accent">{fmtRp(b.hppPerItem)}</span>
      ) : (
        <span className="text-aurum-text-muted">belum ada HPP</span>
      ),
  },
  {
    key: "terjual",
    label: "Terjual",
    align: "right",
    cell: (b) =>
      b.hppPerItem > 0 && (
        <span className={isLowSellThrough(b) ? "text-amber-600" : ""}>
          {fmtDecimal(b.sellThroughPct, 1)}%
        </span>
      ),
  },
];

/** Batches of the period. On a wide screen a table with the opened batch in a column beside it. */
export default function ProductionBatches({ batches }: { batches: ProduksiBatchRow[] }) {
  const isWide = useWideScreen(TABLE_WIDTH);
  const [expandedBatch, setExpandedBatch] = useState<string | null>(null);

  if (isWide) {
    const opened = batches.find((b) => b.id === expandedBatch);
    return (
      <>
        <DataTable
          caption="Batch produksi"
          columns={COLUMNS}
          rows={batches}
          rowKey={(b) => b.id}
          selectedKey={expandedBatch}
          onOpen={(b) => setExpandedBatch(b.id)}
        />
        <Modal
          open={!!opened}
          dock
          closeOnBack
          title={opened?.kodeProduk ?? ""}
          subtitle={
            opened &&
            `${opened.batchNo} · ${fmtDate(opened.tanggalProduksi)} · ${opened.totalKain} baju`
          }
          onClose={() => setExpandedBatch(null)}
        >
          {opened && <BatchDetail batch={opened} />}
        </Modal>
      </>
    );
  }

  return (
    <div className="space-y-2">
      {batches.map((b) => {
        const isOpen = expandedBatch === b.id;
        const lowSellThrough = isLowSellThrough(b);
        return (
          <div key={b.id} className="bg-aurum-surface border border-transparent">
            <div
              className="p-3 flex items-center justify-between gap-3 cursor-pointer"
              onClick={() => setExpandedBatch(isOpen ? null : b.id)}
            >
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm text-aurum-text">{b.kodeProduk}</p>
                <p className="text-sm text-aurum-text-muted">
                  {b.batchNo} · {fmtDate(b.tanggalProduksi)} · {b.totalKain} baju
                </p>
              </div>
              <div className="text-right shrink-0">
                {b.hppPerItem > 0 ? (
                  <>
                    <p className="text-sm font-semibold text-aurum-accent">
                      {fmtRp(b.hppPerItem)}
                      <span className="text-sm font-normal text-aurum-text-muted">/baju</span>
                    </p>
                    <p
                      className={`text-sm ${lowSellThrough ? "text-amber-600" : "text-aurum-text-muted"}`}
                    >
                      {fmtDecimal(b.sellThroughPct, 1)}% terjual
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-aurum-text-muted">belum ada HPP</p>
                )}
              </div>
              <span className="text-aurum-text-muted text-sm ml-1">{isOpen ? "▴" : "▾"}</span>
            </div>
            {isOpen && (
              <div className="border-t border-aurum-border px-3 py-3">
                <BatchDetail batch={b} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
