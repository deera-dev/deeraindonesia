import {
  Button,
  ChipSelect,
  ConfirmDialog,
  EmptyState,
  PhotoRow,
  RowList,
  RowMeta,
} from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import { useCmtFullKirim, useCmtSetoranFull, useDeleteCmtFullKirim } from "../hooks";
import type { CmtSetoranFullRow } from "../schema";
import { fmtRp, fmtTanggal, namaWarna } from "../utils";
import KirimBahanForm from "./KirimBahanForm";
import SetoranFullForm from "./SetoranFullForm";

export type FullKind = "bahan" | "barang";

function perSize(row: CmtSetoranFullRow): string[] {
  const sizes = new Map<string, string[]>();
  for (const it of row.items ?? []) {
    sizes.set(it.size, [...(sizes.get(it.size) ?? []), `${namaWarna(it.warna)} ${it.qty}`]);
  }
  return [...sizes].map(([size, list]) => `${size}: ${list.join(", ")}`);
}

export default function CmtFullTab({
  kind,
  onKind,
  isFormOpen,
  onCloseForm,
  photoOf,
}: {
  kind: FullKind;
  onKind: (kind: FullKind) => void;
  isFormOpen: boolean;
  onCloseForm: () => void;
  photoOf: (kode: string) => string | null | undefined;
}) {
  const { rows: bahanRows, loading: loadingBahan } = useCmtFullKirim();
  const { rows: barangRows, loading: loadingBarang } = useCmtSetoranFull();
  const deleteKirimBahan = useDeleteCmtFullKirim();
  const [hapusId, setHapusId] = useState<string | null>(null);
  const [menghapus, setMenghapus] = useState(false);
  const loading = kind === "bahan" ? loadingBahan : loadingBarang;
  const isEmpty = (kind === "bahan" ? bahanRows : barangRows).length === 0;

  async function handleDelete() {
    if (!hapusId) return;
    setMenghapus(true);
    try {
      await deleteKirimBahan(hapusId);
      toast.success("Catatan kiriman bahan dihapus.");
      setHapusId(null);
    } catch (err) {
      toast.error(friendlyError("menghapus catatan pengiriman bahan", err));
    } finally {
      setMenghapus(false);
    }
  }

  return (
    <div className="space-y-3">
      <ChipSelect<FullKind>
        label="Isi CMT Full"
        value={kind}
        onChange={onKind}
        items={[
          { value: "bahan", label: "Bahan dikirim" },
          { value: "barang", label: "Barang diterima" },
        ]}
      />
      {loading ? (
        <p className="py-10 text-center font-body text-sm text-aurum-text-muted">Memuat...</p>
      ) : isEmpty ? (
        <EmptyState
          message={
            kind === "bahan"
              ? "Belum ada bahan yang dikirim ke vendor."
              : "Belum ada barang jadi yang diterima."
          }
        />
      ) : kind === "bahan" ? (
        <RowList>
          {bahanRows.map((r) => (
            <div key={r.id} data-record={r.id}>
              <PhotoRow
                showPhoto={false}
                title={r.nama_vendor}
                className="pl-4"
                action={
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label={`Hapus kiriman bahan ${r.nama_vendor}`}
                    onClick={() => setHapusId(r.id)}
                  >
                    Hapus
                  </Button>
                }
              >
                {(r.bahan ?? []).map((b, i) => (
                  <RowMeta key={`${b.nama_bahan}-${i}`} tone="strong">
                    {b.nama_bahan}, {b.jumlah} {b.satuan}
                  </RowMeta>
                ))}
                <RowMeta>
                  Dikirim {fmtTanggal(r.tanggal_kirim)}
                  {r.estimasi_selesai ? `, balik ${fmtTanggal(r.estimasi_selesai)}` : ""}
                </RowMeta>
              </PhotoRow>
            </div>
          ))}
        </RowList>
      ) : (
        <RowList>
          {barangRows.map((r) => (
            <div key={r.id} data-record={r.id}>
              <PhotoRow
                photo={photoOf(r.kode_produk)}
                title={r.kode_produk}
                aside={fmtRp(r.total_upah)}
              >
                <RowMeta tone="strong">
                  {r.nama_vendor}, {fmtTanggal(r.tanggal_setor)}
                </RowMeta>
                {perSize(r).map((line) => (
                  <RowMeta key={line}>{line}</RowMeta>
                ))}
              </PhotoRow>
            </div>
          ))}
        </RowList>
      )}

      {isFormOpen && kind === "bahan" && <KirimBahanForm onClose={onCloseForm} />}
      {isFormOpen && kind === "barang" && <SetoranFullForm onClose={onCloseForm} />}
      <ConfirmDialog
        open={hapusId !== null}
        title="Hapus kiriman bahan?"
        message="Catatan ini hilang dari daftar bahan yang dikirim ke vendor."
        confirmLabel="Ya, hapus"
        danger
        loading={menghapus}
        onConfirm={() => void handleDelete()}
        onCancel={() => setHapusId(null)}
      />
    </div>
  );
}
