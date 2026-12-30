import { Button, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useFieldPicks } from "@deera/shared/hooks/useFieldPicks";
import { matchWords } from "@deera/shared/lib/suggest";
import { type FormEvent, useState } from "react";
import TanggalField from "../../../shared/components/TanggalField";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, inputCls, labelCls, localDateStr } from "../../../shared/lib/format";
import { usePayCicilan } from "../hooks";
import type { Kasbon } from "../schema";
import { catatanPendek } from "../utils";
import JumlahCepat from "./JumlahCepat";

interface CicilanModalProps {
  kasbon: Kasbon;
  /** Every kasbon, to offer the notes of earlier payments. */
  rows?: Kasbon[];
  onClose: () => void;
  onSave: () => void;
}

export default function CicilanModal({ kasbon, rows = [], onClose, onSave }: CicilanModalProps) {
  const payCicilan = usePayCicilan();
  const [jumlah, setJumlah] = useState("");
  const [tanggal, setTanggal] = useState(localDateStr());
  const [keterangan, setKeterangan] = useState("");
  const [saving, setSaving] = useState(false);

  const noteRef = useFieldPicks(
    matchWords(
      catatanPendek(rows.flatMap((r) => (r.cicilan ?? []).map((c) => c.keterangan))),
      keterangan,
    ),
  );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const bayar = Number(jumlah);
    if (!bayar || bayar <= 0) {
      toast.error("Jumlah cicilan harus > 0.");
      return;
    }
    if (bayar > kasbon.sisa) {
      toast.error(`Cicilan melebihi sisa (${fmtRp(kasbon.sisa)}).`);
      return;
    }
    setSaving(true);
    try {
      const { newSisa, newStatus } = await payCicilan({
        kasbon,
        jumlah: bayar,
        tanggal,
        keterangan: keterangan.trim() || null,
      });
      toast.success(
        newStatus === "lunas" ? "Kasbon lunas!" : `Cicilan dicatat. Sisa: ${fmtRp(newSisa)}`,
      );
      onSave();
    } catch (err) {
      toast.error(errorText("Cicilan belum tersimpan.", err));
    } finally {
      setSaving(false);
    }
  }

  const last = Number(kasbon.cicilan?.at(-1)?.jumlah) || 0;
  const amounts = [...new Set([last, 50_000, 100_000, 200_000])].filter((n) => n > 0);

  return (
    <Modal
      open
      title="Bayar Cicilan"
      subtitle={[kasbon.karyawan?.nama, `sisa ${fmtRp(kasbon.sisa)}`].filter(Boolean).join(", ")}
      onClose={onClose}
      compact
      closeOnBack
      footer={
        <>
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button
            type="submit"
            form="cicilan-form"
            variant="highlight"
            className="flex-[1.6]"
            loading={saving}
          >
            {saving ? "Menyimpan..." : jumlah ? `Bayar ${fmtRp(Number(jumlah) || 0)}` : "Bayar"}
          </Button>
        </>
      }
    >
      <form id="cicilan-form" onSubmit={handleSubmit} className="space-y-5">
        <JumlahCepat
          id="cicilan-jumlah"
          label="Jumlah cicilan"
          value={jumlah}
          onChange={setJumlah}
          amounts={amounts}
          all={kasbon.sisa}
          max={kasbon.sisa}
        />
        <TanggalField label="Tanggal bayar" value={tanggal} onChange={setTanggal} />
        <div className="space-y-1.5">
          <label htmlFor="cicilan-keterangan" className={labelCls}>
            Keterangan, boleh kosong
          </label>
          <input
            ref={noteRef}
            id="cicilan-keterangan"
            type="text"
            value={keterangan}
            onChange={(e) => setKeterangan(e.target.value)}
            placeholder="Transfer, tunai, dll"
            className={inputCls}
          />
        </div>
      </form>
    </Modal>
  );
}
