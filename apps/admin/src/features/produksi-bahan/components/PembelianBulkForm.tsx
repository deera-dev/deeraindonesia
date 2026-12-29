import { NumberField } from "@deera/shared/components/aurum";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import type { FormEvent } from "react";
import { useState } from "react";
import type { BahanItemRow } from "../schema";
import { addFourMonths, fmtRp, inputCls, labelCls } from "../utils";
import FotoUpload from "./FotoUpload";

export default function PembelianBulkForm({
  onSave,
  onCancel,
}: {
  onSave: (payload: Partial<BahanItemRow>[]) => Promise<unknown>;
  onCancel: () => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const [tanggal, setTanggal] = useState(today);
  const [jatuhTempo, setJatuhTempo] = useState(addFourMonths(today));
  const [catatan, setCatatan] = useState("");
  const [rows, setRows] = useState([newRow()]);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  function newRow() {
    return {
      _id: Math.random(),
      nama_bahan: "",
      kode_bahan: "",
      jumlah: "",
      harga_satuan: "",
      foto_url: "",
    };
  }
  const addRow = () => setRows((p) => [...p, newRow()]);
  const removeRow = (id: number) => setRows((p) => p.filter((r) => r._id !== id));
  const updateRow = (id: number, f: keyof ReturnType<typeof newRow>, v: string) =>
    setRows((p) => p.map((r) => (r._id === id ? { ...r, [f]: v } : r)));

  function handleTanggal(val: string) {
    setTanggal(val);
    setJatuhTempo(addFourMonths(val));
  }

  const grandTotal = rows.reduce(
    (s, r) => s + Math.round((Number(r.jumlah) || 0) * (Number(r.harga_satuan) || 0)),
    0,
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const valid = rows.filter((r) => r.nama_bahan.trim() && Number(r.jumlah) > 0);
    if (valid.length === 0) return setErr("Isi minimal 1 bahan dengan jumlah > 0.");
    setErr("");
    setSaving(true);
    try {
      await onSave(
        valid.map((r) => ({
          tanggal,
          nama_bahan: r.nama_bahan.trim(),
          kode_bahan: r.kode_bahan.trim() || null,
          satuan: "yard",
          jumlah: Number(r.jumlah),
          harga_satuan: Number(r.harga_satuan) || 0,
          total_harga: Math.round((Number(r.jumlah) || 0) * (Number(r.harga_satuan) || 0)),
          jatuh_tempo: jatuhTempo,
          catatan: catatan || null,
          foto_url: r.foto_url || null,
          status_bayar: "belum" as const,
        })),
      );
    } catch (e) {
      setErr(friendlyError("menyimpan pembelian bahan", e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pb-2">
      <div className="space-y-3">
        <div>
          <label className={labelCls}>Tanggal Terima</label>
          <input
            type="date"
            className={inputCls}
            value={tanggal}
            onChange={(e) => handleTanggal(e.target.value)}
            required
          />
        </div>
        <div>
          <label className={labelCls}>Jatuh Tempo</label>
          <input
            type="date"
            className={inputCls}
            value={jatuhTempo}
            onChange={(e) => setJatuhTempo(e.target.value)}
            required
          />
          <p className="text-xs text-aurum-text-muted mt-1">Default: 4 bulan dari tanggal terima</p>
        </div>
        <div>
          <label className={labelCls}>Catatan (berlaku untuk semua bahan)</label>
          <textarea
            rows={2}
            className={inputCls}
            placeholder="Opsional..."
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-body text-aurum-text-muted">
            Daftar Bahan <span className="normal-case">({rows.length})</span>
          </p>
          <button
            type="button"
            onClick={addRow}
            className="text-xs font-body text-aurum-accent hover:text-aurum-accent transition"
          >
            + Tambah Baris
          </button>
        </div>

        {rows.map((row, idx) => {
          const subtotal = Math.round((Number(row.jumlah) || 0) * (Number(row.harga_satuan) || 0));
          return (
            <div
              key={row._id}
              className="border border-aurum-border p-3 space-y-2.5 bg-aurum-surface-raised"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-aurum-text">Bahan {idx + 1}</span>
                {rows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeRow(row._id)}
                    className="text-aurum-danger hover:text-aurum-danger text-xl leading-none transition"
                  >
                    ×
                  </button>
                )}
              </div>
              <input
                type="text"
                placeholder="Nama bahan (cth: Wolfis, Sifon)"
                className={inputCls}
                value={row.nama_bahan}
                onChange={(e) => updateRow(row._id, "nama_bahan", e.target.value)}
              />
              <input
                type="text"
                placeholder="Kode bahan (opsional)"
                className={inputCls}
                value={row.kode_bahan}
                onChange={(e) => updateRow(row._id, "kode_bahan", e.target.value)}
              />
              <div className="flex gap-2">
                <div className="flex-1 min-w-0">
                  <label className={labelCls}>Jumlah (yard)</label>
                  <NumberField
                    kind="decimal"
                    min={0}
                    placeholder="0"
                    className={inputCls}
                    value={row.jumlah}
                    onChange={(v) => updateRow(row._id, "jumlah", v)}
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <label className={labelCls}>Harga / yard</label>
                  <NumberField
                    kind="money"
                    min={0}
                    placeholder="0"
                    className={inputCls}
                    value={row.harga_satuan}
                    onChange={(v) => updateRow(row._id, "harga_satuan", v)}
                  />
                </div>
              </div>
              {subtotal > 0 && (
                <div className="flex justify-between text-xs px-0.5">
                  <span className="text-aurum-text-muted">Subtotal</span>
                  <span className="font-semibold text-aurum-accent">{fmtRp(subtotal)}</span>
                </div>
              )}
              <div>
                <label className={labelCls}>Foto (opsional)</label>
                <FotoUpload
                  value={row.foto_url}
                  onChange={(url) => updateRow(row._id, "foto_url", url)}
                />
              </div>
            </div>
          );
        })}
      </div>

      {grandTotal > 0 && (
        <div className="flex justify-between items-center px-3 py-2.5 border-2 border-aurum-accent">
          <span className="text-xs font-body text-aurum-text-muted">Total Keseluruhan</span>
          <span className="font-bold text-aurum-accent">{fmtRp(grandTotal)}</span>
        </div>
      )}

      {err && <p className="text-sm text-aurum-danger">{err}</p>}

      <div className="flex gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-3 font-body text-sm border border-aurum-border text-aurum-text transition"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={saving}
          className="flex-1 py-3 font-body text-sm text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-60"
        >
          {saving ? "Menyimpan..." : `Simpan (${rows.filter((r) => r.nama_bahan).length})`}
        </button>
      </div>
    </form>
  );
}
