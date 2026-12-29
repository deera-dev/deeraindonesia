import { NumberField } from "@deera/shared/components/aurum";
import { useAuth } from "@deera/shared/features/auth/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { localDateStr } from "@deera/shared/lib/bepUtils";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import { useCreateCmtKasbon } from "../hooks";

export default function KasbonVendorForm({
  namaVendor,
  onDone,
}: {
  namaVendor: string;
  onDone: () => void;
}) {
  const { user } = useAuth();
  const { createKasbon, creating } = useCreateCmtKasbon();
  const [jumlah, setJumlah] = useState("");
  const [tanggal, setTanggal] = useState(() => localDateStr());
  const [keterangan, setKeterangan] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await createKasbon({ namaVendor, tanggal, jumlah, keterangan, user });
      toast.success(`Kasbon ${namaVendor} dicatat.`);
      onDone();
    } catch (err) {
      toast.error(friendlyError("menyimpan kasbon vendor", err));
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2 border border-aurum-border p-2.5">
      <p className="text-[10px] text-aurum-text-muted/70">Kasbon baru · {namaVendor}</p>
      <div className="flex gap-2">
        <NumberField
          kind="money"
          min={1}
          required
          placeholder="Jumlah"
          aria-label="Jumlah kasbon"
          value={jumlah}
          onChange={setJumlah}
          className="flex-1 min-w-0 border border-aurum-border bg-aurum-surface px-2.5 py-1.5 text-sm text-aurum-text"
        />
        <input
          type="date"
          required
          aria-label="Tanggal kasbon"
          value={tanggal}
          onChange={(e) => setTanggal(e.target.value)}
          className="flex-1 min-w-0 border border-aurum-border bg-aurum-surface px-2.5 py-1.5 text-sm text-aurum-text"
        />
      </div>
      <input
        type="text"
        placeholder="Keterangan (opsional)"
        value={keterangan}
        onChange={(e) => setKeterangan(e.target.value)}
        className="w-full border border-aurum-border bg-aurum-surface px-2.5 py-1.5 text-sm text-aurum-text"
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onDone}
          className="flex-1 py-2 text-xs font-body border border-aurum-border text-aurum-text"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={creating}
          className="flex-1 py-2 text-xs font-body text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-50"
        >
          {creating ? "Menyimpan..." : "Simpan Kasbon"}
        </button>
      </div>
    </form>
  );
}
