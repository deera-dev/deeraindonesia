import { useAuth } from "@deera/shared/features/auth/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { localDateStr } from "@deera/shared/lib/bepUtils";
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
      toast.error("Gagal: " + (err as Error).message);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2 border border-skin-bdr-lt p-2.5">
      <p className="text-[10px] text-skin-text4 uppercase tracking-[0.06em]">
        Kasbon baru · {namaVendor}
      </p>
      <div className="flex gap-2">
        <input
          type="number"
          min="1"
          required
          placeholder="Jumlah"
          aria-label="Jumlah kasbon"
          value={jumlah}
          onChange={(e) => setJumlah(e.target.value)}
          className="flex-1 min-w-0 border border-skin-bdr bg-skin-card px-2.5 py-1.5 text-sm text-skin-text"
        />
        <input
          type="date"
          required
          aria-label="Tanggal kasbon"
          value={tanggal}
          onChange={(e) => setTanggal(e.target.value)}
          className="flex-1 min-w-0 border border-skin-bdr bg-skin-card px-2.5 py-1.5 text-sm text-skin-text"
        />
      </div>
      <input
        type="text"
        placeholder="Keterangan (opsional)"
        value={keterangan}
        onChange={(e) => setKeterangan(e.target.value)}
        className="w-full border border-skin-bdr bg-skin-card px-2.5 py-1.5 text-sm text-skin-text"
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onDone}
          className="flex-1 py-2 text-xs font-editorial tracking-[0.08em] uppercase border border-skin-bdr text-skin-text2"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={creating}
          className="flex-1 py-2 text-xs font-editorial tracking-[0.08em] uppercase text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition disabled:opacity-50"
        >
          {creating ? "Menyimpan..." : "Simpan Kasbon"}
        </button>
      </div>
    </form>
  );
}
