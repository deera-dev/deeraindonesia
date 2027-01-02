import { Button, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { linkCls } from "../../../shared/lib/format";
import { firstChoice, planStock, type StockChoice, toSettle } from "../finishingStock";
import { useFinishingStock, useSettleFinishingStock } from "../hooks";
import type { FinishingItem } from "../schema";
import { gudangChange } from "./gudangText";
import StockCode from "./StockCode";

interface FinishingStockModalProps {
  items: FinishingItem[];
  gajianFinishingId: string | null;
  onClose: () => void;
}

/** What needs an answer first, then what changes. Goes by how it opened, so no code moves while it is answered. */
const ORDER = ["pick", "counted", "blocked", "ready", "later", "same"];

export default function FinishingStockModal({
  items,
  gajianFinishingId,
  onClose,
}: FinishingStockModalProps) {
  const kodes = [...new Set(items.map((it) => it.kode_produk).filter((k): k is string => !!k))];
  const { stocks, loading, error, retry } = useFinishingStock(kodes, gajianFinishingId);
  const { settle, saving } = useSettleFinishingStock();
  const [choices, setChoices] = useState<Record<string, StockChoice>>({});

  const codes = kodes
    .flatMap((kode) => {
      const stock = stocks?.[kode];
      if (!stock) return [];
      const first = firstChoice(stock);
      const choice = choices[kode] ?? first;
      const rank = ORDER.indexOf(planStock(stock, first).status);
      return [{ kode, stock, choice, rank, plan: planStock(stock, choice) }];
    })
    .sort((a, b) => a.rank - b.rank);
  const ready = codes.filter((c) => c.plan.status === "ready" || c.plan.status === "same");
  const open = codes.length - ready.length;
  const moves = ready.flatMap((c) => c.plan.changes.map((m) => m.to - m.from));
  const added = moves.reduce((s, n) => s + Math.max(0, n), 0);
  const taken = moves.reduce((s, n) => s + Math.max(0, -n), 0);

  async function save() {
    try {
      const done = await settle({
        gajianFinishingId,
        codes: ready.map((c) => toSettle(c.kode, c.stock, c.choice, c.plan)),
      });
      const change = gudangChange(done.ditambahkan, done.dikurangi);
      toast.success(
        done.ditambahkan + done.dikurangi > 0
          ? `Stok Gudang tersimpan (${change} pcs).`
          : "Stok Gudang sudah cocok dengan finishing.",
      );
      onClose();
    } catch (err) {
      toast.error(errorText("Stok belum tersimpan.", err));
      retry();
    }
  }

  return (
    <Modal
      open
      title="Masukkan ke Stok Gudang"
      onClose={onClose}
      size="wide"
      compact
      closeOnBack
      footer={
        <div className="w-full space-y-2">
          {codes.length > 0 && (
            <p className="text-center font-body text-sm font-bold text-aurum-text">
              {added + taken > 0
                ? `Gudang ${gudangChange(added, taken)} pcs`
                : "Tidak ada stok yang berubah"}
              {open > 0 && ready.length > 0 && `, ${open} kode belum ikut`}
            </p>
          )}
          <Button
            variant="highlight"
            className="w-full"
            onClick={save}
            loading={saving}
            disabled={saving || loading || ready.length === 0}
          >
            {open > 0 && ready.length > 0 ? `Simpan ${ready.length} kode` : "Simpan"}
          </Button>
        </div>
      }
    >
      {loading ? (
        <p className="py-8 text-center font-body text-sm font-semibold text-aurum-text-muted">
          Menghitung sisa stok...
        </p>
      ) : error ? (
        <div
          role="alert"
          className="py-6 space-y-2 font-body text-sm font-semibold text-aurum-text"
        >
          <p>{errorText("Sisa stok belum bisa dihitung.", error)}</p>
          <button type="button" onClick={retry} className={`${linkCls} min-h-11`}>
            Coba lagi
          </button>
        </div>
      ) : (
        <div className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-3 lg:items-start">
          {codes.map(({ kode, stock, choice, plan }) => (
            <StockCode
              key={kode}
              kode={kode}
              stock={stock}
              plan={plan}
              choice={choice}
              onChange={(next) => setChoices((p) => ({ ...p, [kode]: next }))}
            />
          ))}
        </div>
      )}
    </Modal>
  );
}
