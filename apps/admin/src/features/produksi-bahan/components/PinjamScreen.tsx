import { Button, ChoiceChips, fieldInputClass } from "@deera/shared/components/aurum";
import { useMemo, useState } from "react";
import TaskScreen from "../../../shared/components/TaskScreen";
import { useBahanDraft, useBahanItems } from "../hooks";
import type { BahanItemRow } from "../schema";
import { fmtRp, knownBahan } from "../utils";
import DraftRowCard from "./DraftRowCard";
import { cardCls, DueFold, Field } from "./fields";

type Arah = "masuk" | "keluar";
const MAX_NAMES = 6;

export default function PinjamScreen({
  onSave,
  onClose,
}: {
  onSave: (payload: Partial<BahanItemRow>[]) => Promise<unknown>;
  onClose: () => void;
}) {
  const { items: pinjam } = useBahanItems("bahan_pinjam");
  const { items: pembelian } = useBahanItems("bahan_pembelian");
  const known = useMemo(() => knownBahan([...pinjam, ...pembelian]), [pinjam, pembelian]);
  const draft = useBahanDraft({ satuan: "meter", action: "menyimpan bahan pinjam", onSave });
  const [arah, setArah] = useState<Arah>("masuk");
  const [pemberi, setPemberi] = useState("");
  const [peminjam, setPeminjam] = useState("");

  const isIn = arah === "masuk";
  const name = isIn ? pemberi : peminjam;
  const setName = isIn ? setPemberi : setPeminjam;
  const names = [
    ...new Set(pinjam.flatMap((r) => (isIn ? r.nama_pemberi : r.nama_peminjam)?.trim() || [])),
  ].slice(0, MAX_NAMES);

  function save() {
    void draft.save(
      {
        arah_pinjam: arah,
        nama_pemberi: pemberi.trim() || null,
        nama_peminjam: peminjam.trim() || null,
      },
      !name.trim() && (isIn ? "Isi pinjam dari siapa dulu." : "Isi siapa yang pinjam dulu."),
    );
  }

  return (
    <TaskScreen
      title="Pinjam bahan"
      onBack={onClose}
      error={draft.error}
      summary={`${draft.count} bahan`}
      total={fmtRp(draft.total)}
      footer={
        <Button variant="highlight" loading={draft.saving} onClick={save}>
          Simpan
        </Button>
      }
    >
      <div className="max-w-5xl space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-4 lg:items-start">
        <section aria-label="Siapa yang pinjam" className={cardCls}>
          <ChoiceChips<Arah>
            label="Arahnya"
            options={[
              { value: "masuk", label: "Kita pinjam" },
              { value: "keluar", label: "Kita pinjamin" },
            ]}
            value={[arah]}
            onToggle={setArah}
          />
          {names.length > 0 && (
            <ChoiceChips
              label={isIn ? "Dari siapa?" : "Ke siapa?"}
              options={names.map((n) => ({ value: n, label: n }))}
              value={[name.trim()]}
              onToggle={(n) => setName(n === name ? "" : n)}
            />
          )}
          <Field label={isIn ? "Nama yang minjemin" : "Nama yang pinjam"}>
            {(id) => (
              <input
                id={id}
                value={name}
                placeholder={isIn ? "Nama supplier atau toko" : "Nama yang pinjam ke kita"}
                onChange={(e) => setName(e.target.value)}
                className={fieldInputClass}
              />
            )}
          </Field>
        </section>
        <div className="space-y-3">
          {draft.rows.map((row, i) => (
            <DraftRowCard key={row.id} row={row} index={i} draft={draft} known={known} withUnit />
          ))}
          <Button variant="outline" className="w-full" onClick={draft.addRow}>
            + Bahan lain
          </Button>
        </div>
        <DueFold draft={draft} />
      </div>
    </TaskScreen>
  );
}
