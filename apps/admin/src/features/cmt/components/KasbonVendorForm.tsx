import { Button, fieldInputClass, NumberField } from "@deera/shared/components/aurum";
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
    <form onSubmit={handleSubmit} className="space-y-3">
      <h2 className="font-body text-base font-extrabold">Kasbon baru buat {namaVendor}</h2>
      <NumberField
        kind="money"
        min={1}
        required
        placeholder="Jumlah"
        aria-label="Jumlah kasbon"
        value={jumlah}
        onChange={setJumlah}
        className={fieldInputClass}
      />
      <input
        type="date"
        required
        aria-label="Tanggal kasbon"
        value={tanggal}
        onChange={(e) => setTanggal(e.target.value)}
        className={fieldInputClass}
      />
      <input
        placeholder="Keterangan (opsional)"
        value={keterangan}
        onChange={(e) => setKeterangan(e.target.value)}
        className={fieldInputClass}
      />
      <div className="flex gap-2">
        <Button variant="outline" onClick={onDone}>
          Batal
        </Button>
        <Button type="submit" className="flex-1" loading={creating}>
          Simpan Kasbon
        </Button>
      </div>
    </form>
  );
}
