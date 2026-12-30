import { Button, ChoiceChips, Modal, NumberField } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useFieldPicks } from "@deera/shared/hooks/useFieldPicks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { matchWords } from "@deera/shared/lib/suggest";
import { type FormEvent, useRef, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import {
  amountCls,
  fmtRp,
  fmtTanggalPendek,
  inputCls,
  labelCls,
  linkCls,
  localDateStr,
} from "../../../shared/lib/format";
import { useSavePettycash } from "../hooks";
import type { Pettycash } from "../schema";
import { catatanSering, PETTYCASH_KATEGORI_OPTIONS } from "../utils";

interface PettycashFormProps {
  initial?: Pettycash | null;
  /** What a new entry starts as. */
  jenis?: "isi" | "keluar";
  /** Earlier entries, to offer the notes used most. */
  rows?: Pettycash[];
  onSave: () => void;
  onDelete?: () => void;
  onClose: () => void;
}

export default function PettycashForm({
  initial,
  jenis = "keluar",
  rows = [],
  onSave,
  onDelete,
  onClose,
}: PettycashFormProps) {
  const isEdit = !!initial?.id;
  const wide = useWideScreen(TABLE_WIDTH);
  const savePettycash = useSavePettycash();
  const [form, setForm] = useState({
    tanggal: initial?.tanggal ?? localDateStr(),
    jenis: initial?.jenis ?? jenis,
    kategori: initial?.kategori ?? "",
    keterangan: "",
    jumlah: "",
  });
  const [detail, setDetail] = useState(false);
  const [saving, setSaving] = useState(false);
  const amountRef = useRef<HTMLInputElement>(null);

  function set<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  const isIsi = form.jenis === "isi";
  const kategori = form.kategori || (isIsi ? "Operasional" : "");
  const rJumlah = form.jumlah !== "" ? Number(form.jumlah) : (initial?.jumlah ?? 0);
  const notes = catatanSering(rows, form.kategori, form.jenis);
  const noteRef = useFieldPicks(
    matchWords(catatanSering(rows, form.kategori, form.jenis, 50), form.keterangan),
  );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const again =
      (e.nativeEvent as SubmitEvent).submitter?.getAttribute("data-again") === "1" && !isEdit;
    if (rJumlah <= 0) {
      toast.error("Jumlah harus lebih dari 0.");
      return;
    }
    if (!kategori) {
      toast.error("Pilih dulu buat apa.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        tanggal: form.tanggal,
        jenis: form.jenis,
        kategori,
        keterangan: form.keterangan.trim() || initial?.keterangan || null,
        jumlah: rJumlah,
      };
      await savePettycash(payload, isEdit ? initial : null);
      toast.success(
        `${isIsi ? "Isi ulang" : "Pengeluaran"} Rp ${rJumlah.toLocaleString("id-ID")} ${isEdit ? "diperbarui" : "dicatat"}.`,
      );
      if (again) {
        setForm((f) => ({ ...f, kategori: "", keterangan: "", jumlah: "" }));
        amountRef.current?.focus();
      } else {
        onSave();
      }
    } catch (err) {
      toast.error(errorText("Kas belum tersimpan.", err));
    } finally {
      setSaving(false);
    }
  }

  const title = isEdit ? "Edit entri kas" : isIsi ? "Isi saldo" : "Catat pengeluaran";
  const tanggal = form.tanggal === localDateStr() ? "Hari ini" : fmtTanggalPendek(form.tanggal);

  return (
    <Modal
      open
      title={title}
      onClose={onClose}
      size={wide ? "wide" : "default"}
      compact
      closeOnBack
      footer={
        <>
          {/* First in the page, so Enter in a field presses this one. */}
          <Button
            type="submit"
            form="pettycash-form"
            variant="highlight"
            className="flex-[1.4] order-last"
            loading={saving}
          >
            {saving ? "Menyimpan..." : rJumlah > 0 ? `Simpan ${fmtRp(rJumlah)}` : "Simpan"}
          </Button>
          {isEdit && onDelete ? (
            <Button
              variant="ghost"
              className="text-aurum-danger"
              onClick={onDelete}
              disabled={saving}
            >
              Hapus
            </Button>
          ) : (
            <Button
              type="submit"
              form="pettycash-form"
              variant="outline"
              className="flex-1"
              data-again="1"
              disabled={saving}
            >
              Simpan & lagi
            </Button>
          )}
        </>
      }
    >
      <form
        id="pettycash-form"
        onSubmit={handleSubmit}
        className="space-y-5 lg:space-y-0 lg:grid lg:grid-cols-2 lg:grid-rows-[auto_auto_1fr] lg:gap-x-6 lg:gap-y-5 lg:items-start"
      >
        <div>
          <label htmlFor="pettycash-jumlah" className={labelCls}>
            Berapa?
          </label>
          <div className="flex items-baseline gap-2 font-body text-aurum-text-muted">
            <span className="text-[22px] font-extrabold">Rp</span>
            <NumberField
              ref={amountRef}
              id="pettycash-jumlah"
              kind="money"
              min={1}
              autoFocus={!isEdit}
              value={form.jumlah}
              onChange={(v) => set("jumlah", v)}
              placeholder={initial?.jumlah != null ? String(initial.jumlah) : "0"}
              className={amountCls}
            />
          </div>
        </div>

        <div className="lg:col-start-1 lg:row-start-2 lg:row-span-2">
          <ChoiceChips
            label="Buat apa?"
            options={PETTYCASH_KATEGORI_OPTIONS.map((k) => ({ value: k, label: k }))}
            value={[kategori]}
            onToggle={(k) => set("kategori", k)}
          />
        </div>

        <div className="space-y-2 lg:col-start-2 lg:row-start-1 lg:row-span-2">
          <label htmlFor="pettycash-keterangan" className={labelCls}>
            Keterangan, boleh kosong
          </label>
          {notes.length > 0 && (
            <ChoiceChips
              label="Keterangan yang sering dipakai"
              hideLabel
              options={notes.map((n) => ({ value: n, label: n }))}
              value={[form.keterangan]}
              onToggle={(n) => set("keterangan", form.keterangan === n ? "" : n)}
            />
          )}
          <input
            ref={noteRef}
            id="pettycash-keterangan"
            type="text"
            value={form.keterangan}
            onChange={(e) => set("keterangan", e.target.value)}
            placeholder={initial?.keterangan || "Contoh: makan siang"}
            className={inputCls}
          />
        </div>

        {detail ? (
          <div className="space-y-4 lg:col-start-2">
            <ChoiceChips
              label="Jenis"
              options={[
                { value: "keluar", label: "Pengeluaran" },
                { value: "isi", label: "Isi saldo" },
              ]}
              value={[form.jenis]}
              onToggle={(v) => set("jenis", v)}
            />
            <div className="space-y-1.5">
              <label htmlFor="pettycash-tanggal" className={labelCls}>
                Tanggal
              </label>
              <input
                id="pettycash-tanggal"
                type="date"
                value={form.tanggal}
                onChange={(e) => set("tanggal", e.target.value)}
                required
                className={inputCls}
              />
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 lg:col-start-2">
            <span className="font-body text-sm font-semibold text-aurum-text-muted">
              {tanggal}, {isIsi ? "isi saldo" : "pengeluaran"}
            </span>
            <button
              type="button"
              aria-label="Ganti tanggal atau jenis"
              onClick={() => setDetail(true)}
              className={`${linkCls} min-h-11 px-1`}
            >
              Ganti
            </button>
          </div>
        )}
      </form>
    </Modal>
  );
}
