import { Button, Modal, NumberField } from "@deera/shared/components/aurum";
import { type FormEvent, useId, useState } from "react";
import { inputCls, labelCls } from "../../../shared/lib/format";
import { leftOf } from "../finishingLeft";
import { useFinishingStatus } from "../hooks";
import type { ProdukOption } from "../schema";
import CodePicker from "./CodePicker";
import { leftText } from "./ProdukFinishing";

interface AddFinishingSheetProps {
  produkList: ProdukOption[];
  /** Codes still to pay, offered first. */
  unpaid: string[];
  /** Pcs per code this week's entry had when it was opened. */
  savedPcs: Record<string, number>;
  /** Codes in the form already. */
  listed: string[];
  onAdd: (kode: string, pcs: number) => void;
  onOpenListed: (kode: string) => void;
  onClose: () => void;
}

/** Any code, picked like a sewing card, with the pcs that are still to pay filled in. */
export default function AddFinishingSheet({
  produkList,
  unpaid,
  savedPcs,
  listed,
  onAdd,
  onOpenListed,
  onClose,
}: AddFinishingSheetProps) {
  const formId = useId();
  const [kode, setKode] = useState("");
  /** null: nothing typed, so the number that is left is used. */
  const [typed, setTyped] = useState<string | null>(null);
  const [missing, setMissing] = useState("");

  const isListed = listed.includes(kode);
  const { status, loading, failed } = useFinishingStatus(isListed ? "" : kode);
  const savedHere = savedPcs[kode] ?? 0;
  const left = status ? leftOf(status, savedHere) : 0;
  const pcs = typed ?? (left > 0 ? String(left) : "");

  function pick(next: string) {
    setKode(next);
    setTyped(null);
    setMissing("");
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (isListed) return onOpenListed(kode);
    const problem = !kode ? "Pilih kodenya dulu." : Number(pcs) > 0 ? "" : "Isi jumlahnya dulu.";
    setMissing(problem);
    if (!problem) onAdd(kode, Number(pcs));
  }

  function hint() {
    if (loading) return "Menghitung yang belum digaji...";
    if (failed) return "Sisanya belum bisa dihitung, jadi isi jumlahnya sendiri.";
    if (!status || status.cut === 0) return "Kode ini tidak ada di catatan produksi.";
    return leftText(status, savedHere);
  }

  return (
    <Modal
      open
      title="Tambah kode"
      onClose={onClose}
      compact
      closeOnBack
      footer={
        <div className="w-full space-y-2">
          {missing && (
            <p role="alert" className="font-body text-sm font-bold text-aurum-danger">
              {missing}
            </p>
          )}
          <Button type="submit" form={formId} variant="highlight" className="w-full">
            {isListed ? "Buka di daftar" : "Tambah ke daftar"}
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-5">
        <CodePicker value={kode} produkList={produkList} own={unpaid} onPick={pick} />
        {isListed && (
          <p className="font-body text-sm font-semibold text-aurum-text-muted">
            {kode} sudah ada di daftar.
          </p>
        )}
        {kode && !isListed && (
          <div className="space-y-1.5">
            <label htmlFor={`${formId}-pcs`} className={labelCls}>
              Jumlah (pcs)
            </label>
            <NumberField
              id={`${formId}-pcs`}
              kind="integer"
              min={0}
              value={pcs}
              onChange={(v) => {
                setTyped(v);
                setMissing("");
              }}
              placeholder="0"
              className={inputCls}
            />
            <p role="status" className="font-body text-sm font-semibold text-aurum-text-muted">
              {hint()}
            </p>
          </div>
        )}
      </form>
    </Modal>
  );
}
