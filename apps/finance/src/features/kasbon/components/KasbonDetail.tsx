import { Button, Modal } from "@deera/shared/components/aurum";
import { fmtRp, fmtTanggalPendek, linkCls } from "../../../shared/lib/format";
import type { Kasbon } from "../schema";
import { persenTerbayar, potonganGajianTanggal, type RiwayatEntry, riwayatKasbon } from "../utils";

interface KasbonDetailProps {
  k: Kasbon;
  onClose: () => void;
  onEdit: () => void;
  onCicilan: () => void;
  onDelete: () => void;
  onEditRiwayat: (entry: RiwayatEntry) => void;
}

function describe(r: RiwayatEntry) {
  if (r.jenis === "tambah") return { label: "tambah pinjaman", note: r.keterangan };
  const gajian = potonganGajianTanggal(r.keterangan);
  return gajian
    ? { label: "dipotong dari gaji", note: `Gajian Sabtu ${fmtTanggalPendek(gajian)}` }
    : { label: "bayar", note: r.keterangan };
}

/** Everything about one kasbon: history, change, delete. */
export default function KasbonDetail({
  k,
  onClose,
  onEdit,
  onCicilan,
  onDelete,
  onEditRiwayat,
}: KasbonDetailProps) {
  const riwayat = riwayatKasbon(k);
  return (
    <Modal
      open
      title={k.karyawan?.nama ?? "—"}
      subtitle={`Sisa ${fmtRp(k.sisa)} dari ${fmtRp(k.jumlah)}`}
      onClose={onClose}
      compact
      closeOnBack
      dock
      footer={
        <>
          <Button variant="outline" className="flex-1" onClick={onEdit}>
            Ubah kasbon
          </Button>
          {k.status !== "lunas" && (
            <Button variant="highlight" className="flex-1" onClick={onCicilan}>
              Bayar
            </Button>
          )}
        </>
      }
    >
      <div className="font-body text-sm font-semibold text-aurum-text-muted">
        <p>
          Pinjam {fmtTanggalPendek(k.tanggal)}, {persenTerbayar(k)}% terbayar
        </p>
        {k.keterangan && <p>{k.keterangan}</p>}
      </div>
      {riwayat.length === 0 ? (
        <p className="py-4 font-body text-sm text-aurum-text-muted">Belum ada riwayat.</p>
      ) : (
        <ul className="mt-2 divide-y divide-aurum-border font-body">
          {riwayat.map((r) => {
            const { label, note } = describe(r);
            const isTambah = r.jenis === "tambah";
            return (
              <li key={`${r.jenis}-${r.index}`} className="flex items-center gap-3 py-1.5">
                <div className="flex-1 min-w-0">
                  <p className="text-base font-bold text-aurum-text">
                    {fmtTanggalPendek(r.tanggal)}
                  </p>
                  <p className="text-sm font-semibold text-aurum-text-muted">{label}</p>
                  {note && <p className="text-sm text-aurum-text-muted break-words">{note}</p>}
                </div>
                <p
                  className={`shrink-0 text-base font-extrabold tabular-nums ${isTambah ? "text-aurum-warning" : "text-aurum-success"}`}
                >
                  {isTambah ? "+" : "−"}
                  {fmtRp(r.jumlah)}
                </p>
                <button
                  type="button"
                  data-testid={`riwayat-edit-${r.jenis}-${r.index}`}
                  onClick={() => onEditRiwayat(r)}
                  className={`${linkCls} shrink-0 min-h-11 px-1`}
                >
                  Ubah
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <Button variant="ghost" size="sm" className="mt-3 text-aurum-danger" onClick={onDelete}>
        Hapus kasbon
      </Button>
    </Modal>
  );
}
