import { Button, Modal } from "@deera/shared/components/aurum";
import { type FormEvent, useRef, useState } from "react";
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
  const formRef = useRef<HTMLFormElement>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    e.stopPropagation();
    const samePay = draft.upah === it.upah && draft.rateMissing === it.rateMissing;
    onSave({
      jumlah: draft.jumlah,
      ...(!samePay && { upah: draft.upah, rateMissing: draft.rateMissing }),
    });
  }

  function saveForAll() {
    if (!formRef.current?.reportValidity()) return;
    const rate = { upah: draft.upah, rateMissing: false };
    onSave({ jumlah: draft.jumlah, ...rate });
    onSaveRateForKode(rate);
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
            <Button variant="outline" className="w-full" onClick={saveForAll}>
              Pakai upah ini ke {sameKode} kartu {it.kode}
            </Button>
          )}
          <Button type="submit" form="kartu-form" variant="highlight" className="w-full">
            Simpan kartu ini
          </Button>
        </div>
      }
    >
      <form ref={formRef} id="kartu-form" onSubmit={handleSubmit} className="space-y-4">
        <KartuEditor
          fixed
          it={draft}
          index={0}
          produkList={[]}
          lastRate={lastRate}
          onChange={(k, v, rateMissing = false) =>
            setDraft((d) => ({ ...d, [k]: v, ...(k === "upah" && { rateMissing }) }))
          }
        />
        {draft.rateMissing && (
          <p className="font-body text-sm font-semibold text-aurum-warning">
            Upahnya belum ada di batch, sementara dihitung {fmtRp(Number(draft.upah) || 0)}. Pilih
            upahnya dulu.
          </p>
        )}
        <Button variant="ghost" size="sm" className="text-aurum-danger" onClick={onRemove}>
          Keluarkan dari daftar
        </Button>
      </form>
    </Modal>
  );
}
