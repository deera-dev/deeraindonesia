import { Button, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { warnaName } from "../../../shared/warna";
import { useApplyKoreksiStok, usePolaBukuPotongan, useStokWarnaRows } from "../hooks";
import { buildTargetWarna, KOREKSI_LOC_LABEL, planKoreksiStok, totalStok } from "../utils";

interface KoreksiStokModalProps {
  kode: string;
  size: string;
  target: number;
  currentTotal: number;
  onClose: () => void;
}

export default function KoreksiStokModal({
  kode,
  size,
  target,
  currentTotal,
  onClose,
}: KoreksiStokModalProps) {
  const { rows, loading: loadingRows } = useStokWarnaRows(kode, size);
  const { pola, loading: loadingPola } = usePolaBukuPotongan(kode);
  const loading = loadingRows || loadingPola;
  const { apply, applying } = useApplyKoreksiStok();
  const deficit = Math.max(0, (currentTotal ?? 0) - (target ?? 0));
  const targetWarna = pola ? buildTargetWarna(pola, kode, size) : null;
  const { changes, sisaKurang, pakaiPola } = planKoreksiStok(rows, deficit, { targetWarna });

  const removed = changes.reduce((s, c) => s + c.from - c.to, 0);
  const left = rows.reduce((s, r) => s + totalStok(r), 0) - removed;

  async function handleTerapkan() {
    try {
      await apply({ kode, size, rows, changes });
      toast.success(`Stok ${size} dikoreksi ke ${left}.`);
      onClose();
    } catch (err) {
      toast.error(`Gagal koreksi stok: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  return (
    <Modal
      open
      compact
      closeOnBack
      title={`Benarkan stok ${size}`}
      subtitle={kode}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={applying}>
            Batal
          </Button>
          <Button
            className="flex-1"
            onClick={handleTerapkan}
            loading={applying}
            disabled={loading || changes.length === 0}
          >
            {applying ? "Menerapkan..." : "Terapkan"}
          </Button>
        </>
      }
    >
      <div className="space-y-3 font-body text-base text-aurum-text">
        <p>
          Stok tercatat <strong>{currentTotal}</strong>, seharusnya <strong>{target}</strong>. Akan
          dikurangi <strong>{deficit}</strong>, dari Gudang dulu, baru lokasi lain kalau Gudang
          tidak cukup.
        </p>
        {!loading && deficit > 0 && (
          <p className="text-sm text-aurum-text-muted">
            {pakaiPola
              ? "Pembagian mengikuti Buku Potongan: warna yang paling kelebihan dibanding potongan dikurangi terjual dipotong duluan."
              : "Buku Potongan ukuran ini belum lengkap, jadi warna yang stoknya paling banyak dipotong duluan sampai rata."}
          </p>
        )}

        {loading ? (
          <p className="text-aurum-text-muted">Memuat data stok...</p>
        ) : changes.length === 0 ? (
          <p className="text-aurum-text-muted">
            Tidak ada stok yang bisa dikurangi untuk ukuran ini.
          </p>
        ) : (
          <ul className="divide-y divide-aurum-border">
            {changes.map((c) => (
              <li
                key={`${c.warna}-${c.location}`}
                className="flex items-center justify-between gap-3 py-2"
              >
                <span className="min-w-0 font-semibold">
                  {c.warna === "_" ? "Tanpa warna" : warnaName(c.warna)},{" "}
                  {KOREKSI_LOC_LABEL[c.location]}
                </span>
                <span className="shrink-0 font-extrabold tabular-nums">
                  {c.from} → {c.to}
                </span>
              </li>
            ))}
          </ul>
        )}

        {sisaKurang > 0 && (
          <p className="p-3 rounded-2xl bg-aurum-warning-soft text-sm font-semibold text-aurum-warning">
            Stok yang ada tidak cukup, hanya bisa dikurangi {deficit - sisaKurang} dari {deficit}{" "}
            yang dibutuhkan. Sisa {sisaKurang} mungkin salah di data terjual, dikirim, atau
            produksi, bukan di stok.
          </p>
        )}
      </div>
    </Modal>
  );
}
