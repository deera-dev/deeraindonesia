import {
  Button,
  EmptyState,
  OverflowMenu,
  PhotoRow,
  RowList,
  RowMeta,
} from "@deera/shared/components/aurum";
import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import FinanceLayout from "../../../shared/components/FinanceLayout";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, fmtTanggalPendek, linkCls } from "../../../shared/lib/format";
import BuatPeriodeModal from "../components/BuatPeriodeModal";
import { useDeleteGajianPeriode, useGajianList } from "../hooks";
import type { GajianMinggu } from "../schema";

export default function GajianListPage() {
  const navigate = useNavigate();
  const { gajianList, loading } = useGajianList();
  const deleteGajianPeriode = useDeleteGajianPeriode();
  const [showBuat, setShowBuat] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  useSearchTarget("/gajian", ({ create }) => {
    if (create) setShowBuat(true);
  });

  const askConfirm = useConfirm();

  async function handleDelete(g: GajianMinggu) {
    if (g.status === "final" && !g.unlock_log) {
      toast.error(
        "Gajian ini sudah dikunci. Baru bisa dihapus setelah Buka kunci dipasang di server.",
      );
      return;
    }
    if (g.status === "final") {
      const open = await askConfirm({
        title: "Gajian ini masih dikunci",
        message: "Buka kuncinya dulu supaya potongan kasbon dan isi kasnya balik, baru hapus.",
        confirmLabel: "Lihat gajian",
      });
      if (open) navigate({ to: "/gajian/$id", params: { id: g.id }, search: { bagian: "Cek" } });
      return;
    }
    const ok = await askConfirm({
      title: `Hapus periode Sabtu ${fmtTanggalPendek(g.tanggal_sabtu)}?`,
      message: `Semua data gaji periode ini ikut terhapus.`,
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
    <Button size="sm" className="whitespace-nowrap" onClick={() => setShowBuat(true)}>
      + Periode Baru
    </Button>
  );

  return (
    <FinanceLayout title="Gajian" headerAction={headerAction}>
      {loading ? (
        <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>
      ) : gajianList.length === 0 ? (
        <EmptyState
          message="Belum ada periode gajian."
          action={{ label: "Buat Periode Pertama", onClick: () => setShowBuat(true) }}
        />
      ) : (
        <RowList className="xl:grid-cols-3">
          {gajianList.map((g) => {
            const tanggal = fmtTanggalPendek(g.tanggal_sabtu);
            const isFinal = g.status === "final";
            return (
              <PhotoRow
                key={g.id}
                showPhoto={false}
                className="pl-4"
                title={`Sabtu, ${tanggal}`}
                aside={g.total_request ? fmtRp(g.total_request) : "—"}
                onOpen={() => navigate({ to: "/gajian/$id", params: { id: g.id } })}
                openLabel={`Buka gajian Sabtu, ${tanggal}`}
                dimmed={deleting === g.id}
                action={
                  <OverflowMenu
                    label={`Menu gajian Sabtu, ${tanggal}`}
                    items={[
                      {
                        key: "hapus",
                        label: "Hapus periode",
                        destructive: true,
                        onClick: () => handleDelete(g),
                      },
                    ]}
                  />
                }
              >
                <span className="flex flex-wrap items-baseline gap-x-3">
                  <RowMeta tone={isFinal ? "success" : "warning"}>
                    {isFinal ? "Final" : "Draf, belum dikunci"}
                  </RowMeta>
                  <span className={linkCls}>Buka</span>
                </span>
              </PhotoRow>
            );
          })}
        </RowList>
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
