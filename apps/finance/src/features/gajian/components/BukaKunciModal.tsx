import { Button, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import type { ReactNode } from "react";
import { useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp } from "../../../shared/lib/format";
import { useUnlockGajian, useUnlockPreview } from "../hooks";
import type { UnlockPreview } from "../schema";
import LoadError from "./LoadError";

function Line({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <li className="py-2">
      <span className="flex items-baseline justify-between gap-3 font-semibold text-aurum-text">
        <span className="min-w-0 break-words">{label}</span>
        <span className="shrink-0">{value}</span>
      </span>
      {note && <span className="block text-aurum-text-muted">{note}</span>}
    </li>
  );
}

function Effects({ kasbon, kas }: Pick<UnlockPreview, "kasbon" | "kas">) {
  if (!kasbon.length && !kas) {
    return <p>Tidak ada potongan kasbon atau isi kas yang perlu dikembalikan.</p>;
  }
  return (
    <ul className="divide-y divide-aurum-border">
      {kasbon.map((k, i) => (
        <Line
          key={`${k.nama}-${i}`}
          label={`Kasbon ${k.nama}`}
          value={k.dihapus ? "Dilewati" : `+ ${fmtRp(k.jumlah)}`}
          note={
            k.dihapus
              ? `Potongannya ${fmtRp(k.jumlah)}, tapi kasbonnya sudah dihapus.`
              : `Sisa ${fmtRp(k.sisa)} jadi ${fmtRp(k.sisa_baru)}`
          }
        />
      ))}
      {kas && (
        <Line
          label="Isi kas dari gajian ini"
          value={kas.dihapus ? "Dilewati" : `- ${fmtRp(kas.jumlah)}`}
          note={
            kas.dihapus
              ? `Dulu ${fmtRp(kas.jumlah)}, catatannya sudah dihapus dari Kas.`
              : "Catatannya dihapus dari Kas."
          }
        />
      )}
    </ul>
  );
}

/** Shows what unlocking gives back before doing it. */
export default function BukaKunciModal({
  gajianId,
  onClose,
}: {
  gajianId: string;
  onClose: () => void;
}) {
  const { preview, error, loading, reload } = useUnlockPreview(gajianId);
  const unlockGajian = useUnlockGajian();
  const [saving, setSaving] = useState(false);
  const blocked = !!preview?.problems.length;

  async function handleUnlock() {
    setSaving(true);
    try {
      await unlockGajian(gajianId);
      toast.success("Kunci gajian dibuka.");
      onClose();
    } catch (err) {
      toast.error(errorText("Kunci belum dibuka.", err));
      reload();
    } finally {
      setSaving(false);
    }
  }

  let content: ReactNode;
  if (loading) {
    content = <p className="py-4 text-center text-aurum-text-muted">Memuat...</p>;
  } else if (error || !preview) {
    content = <LoadError onRetry={reload}>{errorText("Belum bisa dicek.", error)}</LoadError>;
  } else if (blocked) {
    content = (
      <div role="alert" className="space-y-2">
        <p className="font-semibold text-aurum-danger">
          Belum bisa dibuka, karena ada yang diubah setelah dikunci. Tidak ada data yang berubah.
        </p>
        {preview.problems.map((p) => (
          <p key={p}>{p}</p>
        ))}
      </div>
    );
  } else {
    content = (
      <>
        <Effects kasbon={preview.kasbon} kas={preview.kas} />
        <p className="text-aurum-text-muted">
          Stok yang sudah masuk gudang tetap. Potongan kasbon dan isi kas dicatat lagi waktu gajian
          ini dikunci lagi.
        </p>
      </>
    );
  }

  return (
    <Modal
      open
      title="Buka kunci gajian?"
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={saving}>
            {blocked ? "Tutup" : "Batal"}
          </Button>
          {!blocked && (
            <Button
              className="flex-1"
              onClick={handleUnlock}
              loading={saving}
              disabled={loading || !preview}
            >
              {saving ? "Membuka..." : "Buka kunci"}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4 font-body text-sm text-aurum-text">{content}</div>
    </Modal>
  );
}
