import { Button, Input } from "@deera/shared/components/aurum";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { type FormEvent, useState } from "react";
import type { LocalPelanggan } from "../../../lib/db";
import type { PelangganInput } from "../hooks";

export default function PelangganForm({
  initial,
  onSave,
  onCancel,
  onDelete,
  saving,
}: {
  initial?: Partial<LocalPelanggan> | null;
  onSave: (data: PelangganInput) => Promise<void> | void;
  onCancel: () => void;
  onDelete?: () => void;
  saving: boolean;
}) {
  const [nama, setNama] = useState(initial?.nama ?? "");
  const [noHp, setNoHp] = useState(initial?.no_hp ?? "");
  const [alamat, setAlamat] = useState(initial?.alamat ?? "");
  const [err, setErr] = useState("");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!nama.trim()) return setErr("Nama pelanggan belum diisi.");
    try {
      await onSave({ nama, no_hp: noHp, alamat });
    } catch (ex) {
      setErr(friendlyError("menyimpan pelanggan", ex));
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 font-body">
      <Input
        label="Nama"
        value={nama}
        onChange={(e) => setNama(e.target.value.toUpperCase())}
        required
        disabled={saving}
        placeholder="IBU SARI"
        autoCapitalize="characters"
        autoFocus
      />
      <Input
        label="No HP / WhatsApp"
        type="text"
        inputMode="tel"
        value={noHp}
        onChange={(e) => setNoHp(e.target.value)}
        disabled={saving}
        placeholder="0812 3456 7890"
        hint="Boleh dikosongkan."
      />
      <div className="aurum-field">
        <label className="aurum-field__label" htmlFor="pelanggan-alamat">
          Alamat
        </label>
        <textarea
          id="pelanggan-alamat"
          value={alamat}
          onChange={(e) => setAlamat(e.target.value)}
          rows={2}
          disabled={saving}
          placeholder="Jl. Contoh No. 1, Cirebon"
          className="aurum-field__input"
        />
      </div>
      {err && <p className="text-sm text-aurum-danger">{err}</p>}
      <div className="flex gap-2 justify-end">
        {onDelete && (
          <Button variant="danger" className="mr-auto" onClick={onDelete} disabled={saving}>
            Hapus
          </Button>
        )}
        <Button variant="outline" onClick={onCancel} disabled={saving}>
          Batal
        </Button>
        <Button type="submit" loading={saving}>
          {onDelete ? "Simpan" : "Simpan Pelanggan"}
        </Button>
      </div>
    </form>
  );
}
