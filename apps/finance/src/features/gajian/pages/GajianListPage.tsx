import { toast } from "@deera/shared/features/toast/hooks";
import { useNavigate } from "@tanstack/react-router";
import { type MouseEvent, useState } from "react";
import FinanceLayout from "../../../shared/components/FinanceLayout";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, fmtTanggalPendek } from "../../../shared/lib/format";
import BuatPeriodeModal from "../components/BuatPeriodeModal";
import { useDeleteGajianPeriode, useGajianList } from "../hooks";
import type { GajianMinggu } from "../schema";
import { buildRequestBreakdown } from "../utils";

const TIM_BREAKDOWN = [
  ["total_potong", "Potong"],
  ["total_jahit", "Jahit"],
  ["total_finishing", "Finishing"],
  ["total_kreatif", "Kreatif"],
  ["total_cmt", "CMT"],
] as const;

export default function GajianListPage() {
  const navigate = useNavigate();
  const { gajianList, loading } = useGajianList();
  const deleteGajianPeriode = useDeleteGajianPeriode();
  const [showBuat, setShowBuat] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const askConfirm = useConfirm();

  async function handleDelete(g: GajianMinggu, e: MouseEvent) {
    e.stopPropagation();
    const isFinal = g.status === "final";
    const ok = await askConfirm({
      title: `Hapus periode Sabtu ${fmtTanggalPendek(g.tanggal_sabtu)}?`,
      message: `${isFinal ? "Periode ini sudah final. " : ""}Semua data gaji dalam periode ini ikut terhapus dan tidak bisa dikembalikan.`,
      confirmLabel: "Ya, Hapus",
      danger: true,
    });
    if (!ok) return;
    setDeleting(g.id);
    try {
      await deleteGajianPeriode(g.id);
      toast.success("Periode dihapus.");
    } catch (err) {
      toast.error(errorText("Periode belum terhapus.", err));
    } finally {
      setDeleting(null);
    }
  }

  const headerAction = (
    <button
      onClick={() => setShowBuat(true)}
      className="px-4 py-2 font-body text-xs tracking-[0.18em] uppercase text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition whitespace-nowrap"
    >
      + Periode Baru
    </button>
  );

  return (
    <FinanceLayout title="Gajian" headerAction={headerAction}>
      {loading ? (
        <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>
      ) : gajianList.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-sm text-aurum-text-muted mb-4">Belum ada periode gajian.</p>
          <button
            onClick={() => setShowBuat(true)}
            className="px-4 py-2 font-body text-xs tracking-[0.18em] uppercase text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition"
          >
            Buat Periode Pertama
          </button>
        </div>
      ) : (
        <div className="space-y-2 md:grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 md:gap-3 md:space-y-0 md:items-start">
          {gajianList.map((g) => (
            <div
              key={g.id}
              onClick={() => navigate({ to: "/gajian/$id", params: { id: g.id } })}
              className="bg-aurum-surface border border-aurum-border p-4 cursor-pointer hover:border-aurum-accent transition"
            >
              <div className="flex items-center justify-between">
                <span className="font-body text-sm font-semibold text-aurum-text">
                  Sabtu, {fmtTanggalPendek(g.tanggal_sabtu)}
                </span>
                <span
                  className={`text-[10px] font-body tracking-[0.12em] uppercase px-2 py-0.5 border ${
                    g.status === "final"
                      ? "border-aurum-success/40 text-aurum-success"
                      : "border-aurum-warning/40 text-aurum-warning"
                  }`}
                >
                  {g.status}
                </span>
              </div>
              <p className="font-body tabular-nums text-lg leading-none text-aurum-accent mt-1.5">
                {g.total_gaji ? fmtRp(g.total_gaji) : "—"}
              </p>
              <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-2">
                {TIM_BREAKDOWN.map(([key, label]) => {
                  const val = g[key];
                  if (!val) return null;
                  return (
                    <span key={key} className="font-body text-xs text-aurum-text-muted">
                      {label}: <span className="font-body tabular-nums">{fmtRp(val)}</span>
                    </span>
                  );
                })}
              </div>
              <div className="mt-3 pt-2 border-t border-aurum-border">
                {(() => {
                  const bd = buildRequestBreakdown(g);
                  return (
                    <div className="space-y-0.5" data-testid="request-breakdown">
                      <div className="flex justify-between text-xs text-aurum-text-muted font-body">
                        <span>Total Gaji</span>
                        <span className="font-body tabular-nums">{fmtRp(bd.gaji)}</span>
                      </div>
                      {bd.parts.map((p) => (
                        <div
                          key={p.key}
                          className="flex justify-between text-xs text-aurum-text-muted font-body"
                        >
                          <span>
                            {p.sign} {p.label}
                          </span>
                          <span
                            className={`font-body tabular-nums ${p.sign === "−" ? "text-aurum-danger" : ""}`}
                          >
                            {p.sign === "−" ? "−" : ""}
                            {fmtRp(p.value)}
                          </span>
                        </div>
                      ))}
                      <div className="flex justify-between text-sm font-body font-semibold text-aurum-text pt-1">
                        <span>= Request</span>
                        <span className="font-body tabular-nums">{fmtRp(bd.request)}</span>
                      </div>
                    </div>
                  );
                })()}
                <div className="flex justify-end mt-1.5">
                  <button
                    onClick={(e) => handleDelete(g, e)}
                    disabled={deleting === g.id}
                    className="text-xs font-body text-aurum-danger hover:text-aurum-danger transition disabled:opacity-50"
                  >
                    {deleting === g.id ? "Menghapus..." : "Hapus"}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showBuat && (
        <BuatPeriodeModal
          onClose={() => setShowBuat(false)}
          onSave={(id) => {
            setShowBuat(false);
            navigate({ to: "/gajian/$id", params: { id } });
          }}
        />
      )}
    </FinanceLayout>
  );
}
