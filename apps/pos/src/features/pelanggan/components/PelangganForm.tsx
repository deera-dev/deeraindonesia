import { friendlyError } from "@deera/shared/lib/friendlyError";
import { type FormEvent, useState } from "react";
import type { LocalPelanggan } from "../../../lib/db";
import type { PelangganInput } from "../hooks";

export default function PelangganForm({
  initial,
  onSave,
  onCancel,
  saving,
}: {
  initial?: Partial<LocalPelanggan> | null;
  onSave: (data: PelangganInput) => Promise<void> | void;
  onCancel: () => void;
  saving: boolean;
}) {
  const [nama, setNama] = useState(initial?.nama ?? "");
  const [noHp, setNoHp] = useState(initial?.no_hp ?? "");
  const [alamat, setAlamat] = useState(initial?.alamat ?? "");
  const [err, setErr] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!nama.trim()) return setErr("Nama wajib diisi");
    try {
      await onSave({ nama, no_hp: noHp, alamat });
    } catch (ex) {
      setErr(friendlyError("menyimpan pelanggan", ex));
    }
  }

  const cls =
    "w-full bg-aurum-surface border-2 border-aurum-border px-4 py-3 text-base text-aurum-text focus:outline-none focus:border-aurum-accent transition placeholder:text-aurum-text-muted/70 disabled:opacity-40";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div>
        <label className="block text-xs tracking-[0.15em] text-aurum-text-muted uppercase mb-1.5">
          Nama *
        </label>
        <input
          type="text"
          value={nama}
          onChange={(e) => setNama(e.target.value.toUpperCase())}
          required
          disabled={saving}
          placeholder="IBU SARI"
          className={cls}
        />
      </div>
      <div>
        <label className="block text-xs tracking-[0.15em] text-aurum-text-muted uppercase mb-1.5">
          No HP / WhatsApp
        </label>
        <input
          type="tel"
          value={noHp}
          onChange={(e) => setNoHp(e.target.value)}
          disabled={saving}
          placeholder="0812 3456 7890"
          className={cls}
        />
      </div>
      <div>
        <label className="block text-xs tracking-[0.15em] text-aurum-text-muted uppercase mb-1.5">
          Alamat
        </label>
        <textarea
          value={alamat}
          onChange={(e) => setAlamat(e.target.value)}
          rows={2}
          disabled={saving}
          placeholder="Jl. Contoh No. 1, Jakarta"
          className={cls}
        />
      </div>
      {err && <p className="text-sm text-aurum-danger">{err}</p>}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={saving}
          className="flex-1 py-3.5 bg-aurum-accent text-aurum-on-accent text-sm tracking-[0.2em] uppercase hover:bg-aurum-accent-hover transition disabled:opacity-40"
        >
          {saving ? "Menyimpan..." : "Simpan"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={saving}
          className="px-6 py-3.5 border-2 border-aurum-border text-sm text-aurum-text-muted tracking-[0.15em] uppercase hover:border-aurum-text hover:text-aurum-text transition disabled:opacity-40"
        >
          Batal
        </button>
      </div>
    </form>
  );
}
