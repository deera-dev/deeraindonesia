import { Button, Modal } from "@deera/shared/components/aurum";
import { type FormEvent, useState } from "react";
import { fmtRp } from "../../../shared/lib/format";
import { type KartuDraft, kartuSub } from "../jahitDraft";
import KartuEditor from "./KartuEditor";

interface KartuSheetProps {
  it: KartuDraft;
  nama: string;
  /** Cards of the same code in this person's list, this one included. */
  sameKode: number;
  lastRate: number | null;
  onSave: (patch: Partial<KartuDraft>) => void;
  onSaveRateForKode: (patch: Partial<KartuDraft>) => void;
  onRemove: () => void;
  onClose: () => void;
}

export default function KartuSheet({
  it,
  nama,
  sameKode,
  lastRate,
  onSave,
  onSaveRateForKode,
  onRemove,
  onClose,
}: KartuSheetProps) {
  const [draft, setDraft] = useState(it);
  const rate = { upah: draft.upah, rateMissing: false };

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    e.stopPropagation();
    onSave({ jumlah: draft.jumlah, ...rate });
    if ((e.nativeEvent as SubmitEvent).submitter?.getAttribute("data-all") === "1") {
      onSaveRateForKode(rate);
    }
  }

  return (
    <Modal
      open
      title={it.kode}
      subtitle={[nama, it.ukuran, it.warna, fmtRp(kartuSub(draft))].filter(Boolean).join(", ")}
      onClose={onClose}
      compact
      closeOnBack
      footer={
        <div className="w-full space-y-2">
          {sameKode > 1 && (
            <Button
              type="submit"
              form="kartu-form"
              variant="outline"
              className="w-full"
              data-all="1"
            >
              Pakai upah ini ke {sameKode} kartu {it.kode}
            </Button>
          )}
          <Button type="submit" form="kartu-form" variant="highlight" className="w-full">
            Simpan kartu ini
          </Button>
        </div>
      }
    >
      <form id="kartu-form" onSubmit={handleSubmit} className="space-y-4">
        <KartuEditor
          fixed
          it={draft}
          index={0}
          produkList={[]}
          lastRate={lastRate}
          onChange={(k, v) => setDraft((d) => ({ ...d, [k]: v }))}
        />
        <Button variant="ghost" size="sm" className="text-aurum-danger" onClick={onRemove}>
          Keluarkan dari daftar
        </Button>
      </form>
    </Modal>
  );
}
