import {
  Button,
  fieldInputClass,
  fieldLabelClass,
  NumberField,
} from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useEffect, useId, useState } from "react";
import { type Shipment, useUpdateHargaUpahKirim } from "../hooks";
import type { TandaiDibayarTarget } from "../schema";
import { calcTotalBersihKirim, fmtRp } from "../utils";
import { cardCls } from "./fields";
import MoneyLines from "./MoneyLines";

const asText = (upah: number | null | undefined) => (Number(upah) ? String(upah) : "");

/** Wage per piece with the total that follows from it, and the direct payment. */
export default function WageCard({
  shipment,
  onPaid,
  onDraft,
}: {
  shipment: Shipment;
  onPaid: (target: TandaiDibayarTarget) => void;
  /** Told whether the wage was changed but not saved yet. */
  onDraft?: (isChanged: boolean) => void;
}) {
  const { group, kasbon, tab, dibayar } = shipment;
  const id = useId();
  const { updateHargaUpah, saving } = useUpdateHargaUpahKirim();
  const [draft, setDraft] = useState(() => asText(group.hargaUpah));
  useEffect(() => setDraft(asText(group.hargaUpah)), [group.hargaUpah]);

  const isChanged = draft !== asText(group.hargaUpah);
  useEffect(() => onDraft?.(isChanged), [isChanged, onDraft]);
  const money = calcTotalBersihKirim({ ...group, hargaUpah: Number(draft) || 0 }, kasbon);

  async function save() {
    try {
      await updateHargaUpah({ kirimNo: group.kirimNo, hargaUpah: draft });
      toast.success("Upah kesimpan.");
    } catch (err) {
      toast.error(friendlyError("menyimpan harga upah", err));
    }
  }

  return (
    <section aria-label="Upah" className={cardCls}>
      <div>
        <label htmlFor={id} className={fieldLabelClass}>
          Upah per pcs
        </label>
        <div className="flex gap-2 lg:max-w-sm">
          <NumberField
            kind="money"
            id={id}
            min={0}
            value={draft}
            onChange={setDraft}
            placeholder="Belum sepakat? Kosongin aja"
            className={`${fieldInputClass} flex-1 min-w-0`}
          />
          {isChanged && (
            <Button loading={saving} onClick={() => void save()}>
              Simpan
            </Button>
          )}
        </div>
      </div>
      {money.totalModal > 0 && (
        <MoneyLines
          vendor={group.namaVendor}
          totalModal={money.totalModal}
          kasbonDipakai={money.kasbonDipakai}
          totalBersih={money.totalBersih}
        />
      )}
      {group.status !== "batal" && kasbon > 0 && (
        <p className="font-body text-sm font-semibold text-aurum-warning">
          Kasbon {group.namaVendor} belum lunas {fmtRp(kasbon)}
        </p>
      )}
      {dibayar && (
        <p className="font-body text-sm font-semibold text-aurum-success">Udah dibayar.</p>
      )}
      {tab === "bayar" && (
        <div className="space-y-2">
          <Button
            variant="outline"
            className="w-full lg:w-auto lg:min-w-[200px]"
            disabled={isChanged}
            onClick={() => onPaid({ group, ...money })}
          >
            Dibayar langsung
          </Button>
          <p className="font-body text-sm text-aurum-text-muted">
            {isChanged
              ? "Simpan upahnya dulu."
              : "Biasanya vendor dibayar lewat Gajian di Finance. Pakai ini cuma kalau dibayar di tempat."}
          </p>
        </div>
      )}
    </section>
  );
}
