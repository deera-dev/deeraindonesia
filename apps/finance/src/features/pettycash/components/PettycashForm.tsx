import { Button, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { ArrowDown, ArrowUp } from "lucide-react";
import { type FormEvent, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, inputCls, labelCls, localDateStr } from "../../../shared/lib/format";
import { useSavePettycash } from "../hooks";
import type { Pettycash } from "../schema";
import { PETTYCASH_KATEGORI_OPTIONS } from "../utils";

interface PettycashFormProps {
  initial?: Pettycash | null;
  onSave: () => void;
  onClose: () => void;
}

export default function PettycashForm({ initial, onSave, onClose }: PettycashFormProps) {
  const isEdit = !!initial?.id;
  const savePettycash = useSavePettycash();
  const [form, setForm] = useState({
    tanggal: initial?.tanggal ?? localDateStr(),
    jenis: initial?.jenis ?? "keluar",
    kategori: initial?.kategori ?? "Operasional",
    keterangan: "",
    jumlah: "",
  });
  const [saving, setSaving] = useState(false);

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  const rJumlah = form.jumlah !== "" ? Number(form.jumlah) : (initial?.jumlah ?? 0);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (rJumlah <= 0) {
      toast.error("Jumlah harus lebih dari 0.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        tanggal: form.tanggal,
        jenis: form.jenis,
        kategori: form.kategori,
        keterangan: form.keterangan.trim() || initial?.keterangan || null,
        jumlah: rJumlah,
      };
      await savePettycash(payload, isEdit ? initial : null);
      toast.success(
        `${form.jenis === "isi" ? "Isi ulang" : "Pengeluaran"} Rp ${rJumlah.toLocaleString("id-ID")} ${isEdit ? "diperbarui" : "dicatat"}.`,
      );
      onSave();
    } catch (err) {
      toast.error(errorText("Petty cash belum tersimpan.", err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title={isEdit ? "Edit Petty Cash" : "Catat Petty Cash"}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="pettycash-form" className="flex-1" loading={saving}>
            {saving ? "Menyimpan..." : "Simpan"}
          </Button>
        </>
      }
    >
      <form id="pettycash-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className={labelCls}>Jenis</label>
          <div className="flex gap-2">
            {[
              { v: "isi", label: "Isi Ulang", Icon: ArrowDown },
              { v: "keluar", label: "Pengeluaran", Icon: ArrowUp },
            ].map(({ v, label, Icon }) => (
              <button
                key={v}
                type="button"
                onClick={() => set("jenis", v)}
                className={`flex-1 py-2.5 font-body text-sm tracking-[0.15em] uppercase border-2 transition ${
                  form.jenis === v
                    ? v === "isi"
                      ? "border-aurum-success text-aurum-success bg-aurum-success/5"
                      : "border-aurum-danger text-aurum-danger bg-aurum-danger/5"
                    : "border-aurum-border text-aurum-text-muted"
                }`}
              >
                <Icon className="inline w-4 h-4 mr-1.5 -mt-0.5" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className={labelCls}>Tanggal</label>
          <input
            type="date"
            value={form.tanggal}
            onChange={(e) => set("tanggal", e.target.value)}
            required
            className={inputCls}
          />
        </div>

        <div className="space-y-1.5">
          <label className={labelCls}>Kategori</label>
          <select
            value={form.kategori}
            onChange={(e) => set("kategori", e.target.value)}
            className={inputCls}
          >
            {PETTYCASH_KATEGORI_OPTIONS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className={labelCls}>Keterangan</label>
          <input
            type="text"
            value={form.keterangan}
            onChange={(e) => set("keterangan", e.target.value)}
            placeholder={initial?.keterangan || "Deskripsi singkat"}
            className={inputCls}
          />
        </div>

        <div className="space-y-1.5">
          <label className={labelCls}>Jumlah (Rp)</label>
          <input
            type="number"
            min="1"
            value={form.jumlah}
            onChange={(e) => set("jumlah", e.target.value)}
            placeholder={initial?.jumlah != null ? String(initial.jumlah) : "0"}
            required
            className={inputCls}
          />
          {rJumlah > 0 && (
            <p className="font-body tabular-nums text-xs text-aurum-text-muted">{fmtRp(rJumlah)}</p>
          )}
        </div>
      </form>
    </Modal>
  );
}
