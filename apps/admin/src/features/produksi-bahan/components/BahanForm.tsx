import {
  Button,
  ChoiceChips,
  fieldInputClass,
  NumberField,
  OverflowMenu,
  type OverflowMenuItem,
} from "@deera/shared/components/aurum";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import TaskScreen from "../../../shared/components/TaskScreen";
import type { BahanItemRow } from "../schema";
import { addFourMonths, dueNote, fmtRp } from "../utils";
import FotoUpload from "./FotoUpload";
import { cardCls, Field, SATUAN } from "./fields";

type Arah = "masuk" | "keluar";

function initialForm(row: BahanItemRow) {
  return {
    tanggal: row.tanggal ?? localDateStr(),
    nama_pemberi: row.dari_siapa ?? row.nama_pemberi ?? "",
    nama_peminjam: row.nama_peminjam ?? "",
    nama_bahan: row.nama_bahan ?? "",
    kode_bahan: row.kode_bahan ?? "",
    satuan: row.satuan,
    jumlah: String(row.jumlah ?? ""),
    jumlah_warna: String(row.jumlah_warna ?? "1"),
    harga_satuan: String(row.harga_satuan ?? ""),
    jatuh_tempo: row.jatuh_tempo ?? addFourMonths(localDateStr()),
    catatan: row.catatan ?? "",
    foto_url: row.foto_url ?? "",
  };
}

/** One saved purchase or loan: everything about it, and all of it can be corrected. */
export default function BahanForm({
  mode,
  initial,
  menu,
  onSave,
  onClose,
}: {
  mode: "pembelian" | "pinjam";
  initial: BahanItemRow;
  menu: OverflowMenuItem[];
  onSave: (payload: Partial<BahanItemRow>) => Promise<unknown>;
  onClose: () => void;
}) {
  const isPinjam = mode === "pinjam";
  const [arah, setArah] = useState<Arah>(initial.arah_pinjam ?? "masuk");
  const [form, setForm] = useState(() => initialForm(initial));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const total = Math.round((Number(form.jumlah) || 0) * (Number(form.harga_satuan) || 0));
  const unit = isPinjam ? form.satuan : "yard";
  const due = dueNote(initial);

  const set = (updates: Partial<typeof form>) => setForm((prev) => ({ ...prev, ...updates }));
  const text = (
    key: "nama_bahan" | "kode_bahan" | "nama_pemberi" | "nama_peminjam" | "catatan",
  ) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => set({ [key]: e.target.value }),
    className: fieldInputClass,
  });

  async function save() {
    const problem = !form.nama_bahan.trim()
      ? "Isi nama bahannya dulu."
      : !(Number(form.jumlah) > 0)
        ? "Jumlahnya harus lebih dari 0."
        : isPinjam && arah === "masuk" && !form.nama_pemberi.trim()
          ? "Isi pinjam dari siapa dulu."
          : isPinjam && arah === "keluar" && !form.nama_peminjam.trim()
            ? "Isi siapa yang pinjam dulu."
            : !form.tanggal || !form.jatuh_tempo
              ? "Isi tanggal dan jatuh temponya dulu."
              : "";
    setError(problem);
    if (problem) return;
    setSaving(true);
    try {
      await onSave({
        tanggal: form.tanggal,
        ...(isPinjam ? { arah_pinjam: arah } : {}),
        nama_pemberi: isPinjam ? form.nama_pemberi : undefined,
        nama_peminjam: isPinjam ? form.nama_peminjam : undefined,
        nama_bahan: form.nama_bahan,
        kode_bahan: form.kode_bahan || null,
        satuan: unit,
        jumlah: Number(form.jumlah),
        jumlah_warna: isPinjam ? Number(form.jumlah_warna) || 1 : undefined,
        harga_satuan: Number(form.harga_satuan) || 0,
        total_harga: total,
        jatuh_tempo: form.jatuh_tempo,
        catatan: form.catatan || null,
        foto_url: form.foto_url || null,
      });
    } catch (e) {
      setError(friendlyError("menyimpan data bahan", e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <TaskScreen
      title={initial.nama_bahan}
      note={initial.status_bayar === "lunas" ? "Lunas" : `Belum lunas${due ? `, ${due.text}` : ""}`}
      onBack={onClose}
      action={<OverflowMenu label={`Aksi lain untuk ${initial.nama_bahan}`} items={menu} />}
      error={error}
      summary="Total"
      total={fmtRp(total)}
      footer={
        <Button variant="highlight" loading={saving} onClick={() => void save()}>
          Simpan
        </Button>
      }
    >
      <div className="max-w-5xl lg:max-w-none 2xl:max-w-[1400px] space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-4 lg:items-start">
        <section aria-label="Bahan" className={cardCls}>
          <div className="grid grid-cols-2 gap-2">
            <Field label={`Jumlah (${unit})`}>
              {(id) => (
                <NumberField
                  id={id}
                  kind="decimal"
                  min={0}
                  value={form.jumlah}
                  onChange={(jumlah) => set({ jumlah })}
                  className={fieldInputClass}
                />
              )}
            </Field>
            <Field label={`Harga per ${unit}`}>
              {(id) => (
                <NumberField
                  id={id}
                  kind="money"
                  min={0}
                  value={form.harga_satuan}
                  onChange={(harga_satuan) => set({ harga_satuan })}
                  className={fieldInputClass}
                />
              )}
            </Field>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-2">
            <Field label="Nama bahan">{(id) => <input id={id} {...text("nama_bahan")} />}</Field>
            <Field label="Kode, kalau ada">
              {(id) => <input id={id} {...text("kode_bahan")} />}
            </Field>
          </div>
          {isPinjam && (
            <>
              <ChoiceChips
                label="Satuan"
                options={[...new Set([...SATUAN, form.satuan])].map((s) => ({
                  value: s,
                  label: s,
                }))}
                value={[form.satuan]}
                onToggle={(satuan) => set({ satuan })}
              />
              <Field label="Ada berapa warna">
                {(id) => (
                  <NumberField
                    id={id}
                    kind="integer"
                    min={1}
                    value={form.jumlah_warna}
                    onChange={(jumlah_warna) => set({ jumlah_warna })}
                    className={fieldInputClass}
                  />
                )}
              </Field>
            </>
          )}
          <FotoUpload value={form.foto_url} onChange={(foto_url) => set({ foto_url })} />
          {form.foto_url && (
            <a
              href={form.foto_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center min-h-11 font-body text-sm font-bold text-aurum-accent underline underline-offset-2"
            >
              Lihat foto penuh
            </a>
          )}
        </section>
        <section
          aria-label="Tanggal dan catatan"
          className={`${cardCls} lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-4 lg:[&>*:last-child]:col-span-2 ${
            isPinjam ? "lg:[&>*:first-child]:col-span-2" : ""
          }`}
        >
          {isPinjam && (
            <>
              <ChoiceChips<Arah>
                label="Arahnya"
                options={[
                  { value: "masuk", label: "Kita pinjam" },
                  { value: "keluar", label: "Kita pinjamin" },
                ]}
                value={[arah]}
                onToggle={setArah}
              />
              <Field label="Nama yang minjemin">
                {(id) => <input id={id} {...text("nama_pemberi")} />}
              </Field>
              <Field label="Nama yang pinjam">
                {(id) => <input id={id} {...text("nama_peminjam")} />}
              </Field>
            </>
          )}
          <Field label="Tanggal terima">
            {(id) => (
              <input
                id={id}
                type="date"
                value={form.tanggal}
                onChange={(e) =>
                  set({
                    tanggal: e.target.value,
                    ...(e.target.value ? { jatuh_tempo: addFourMonths(e.target.value) } : {}),
                  })
                }
                className={fieldInputClass}
              />
            )}
          </Field>
          <Field label="Jatuh tempo" hint="Otomatis 4 bulan dari tanggal terima">
            {(id) => (
              <input
                id={id}
                type="date"
                value={form.jatuh_tempo}
                onChange={(e) => set({ jatuh_tempo: e.target.value })}
                className={fieldInputClass}
              />
            )}
          </Field>
          <Field label="Catatan">{(id) => <input id={id} {...text("catatan")} />}</Field>
        </section>
      </div>
    </TaskScreen>
  );
}
