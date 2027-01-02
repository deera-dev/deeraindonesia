import { Button, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { type FormEvent, useState } from "react";
import InfoTip from "../../../shared/components/InfoTip";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, labelCls } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useFinanceConfig } from "../../pengaturan/hooks";
import {
  deriveItem,
  draftFor,
  draftKode,
  draftsFromFinishing,
  type FinishingDraft,
  isUntouched,
} from "../finishingDraft";
import { finishedPerKode } from "../finishingLeft";
import { useKancingHppMap, useProdukList, useSaveFinishing, useUnpaidFinishing } from "../hooks";
import type { FinishingItem, GajiFinishing } from "../schema";
import {
  calcFinishingPerPcs,
  calcSavedManual,
  calcUpahFinishing,
  onlyMember,
  resolveManual,
  summarizeFinishingItems,
} from "../utils";
import AddFinishingSheet from "./AddFinishingSheet";
import FinishingCodes from "./FinishingCodes";
import FinishingHitungan from "./FinishingHitungan";
import KaryawanSelect from "./KaryawanSelect";
import ManualSection from "./ManualSection";
import { ModalFooter } from "./ModalFooter";
import ProdukFinishing from "./ProdukFinishing";

interface FinishingFormProps {
  gajianId: string;
  initial?: GajiFinishing | null;
  karyawanList: Karyawan[];
  onSave: (result: { items: FinishingItem[]; gajianFinishingId: string | null }) => void;
  onClose: () => void;
}

export default function FinishingForm({
  gajianId,
  initial,
  karyawanList,
  onSave,
  onClose,
}: FinishingFormProps) {
  const { config: cfg } = useFinanceConfig();
  const { produkList } = useProdukList();
  const saveFinishing = useSaveFinishing();
  const { kancingHppByKode } = useKancingHppMap();
  const savedPcs = finishedPerKode(initial ? [initial] : []);
  const unpaid = useUnpaidFinishing(gajianId, Object.keys(savedPcs));

  const [picked, setPicked] = useState(initial?.karyawan_id ?? "");
  const karyawanId = picked || (initial ? "" : onlyMember(karyawanList, "finishing"));
  const [items, setItems] = useState<FinishingDraft[]>(() => draftsFromFinishing(initial));
  const [adding, setAdding] = useState(false);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [manualJumlah, setManualJumlah] = useState("");
  const [showManual, setShowManual] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  const setItem = (i: number, patch: Partial<FinishingDraft>) =>
    setItems((p) => p.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));

  const derivedItems = items.map((it) => deriveItem(it, kancingHppByKode));
  const manualTersimpan = calcSavedManual(initial, calcUpahFinishing(initial?.items ?? [], cfg));
  const manual = resolveManual(manualJumlah, manualTersimpan);
  const manualOpen = showManual ?? manualTersimpan !== 0;
  const total = calcUpahFinishing(derivedItems, cfg) + manual;

  const listed = items.map(draftKode);
  const enteredPcs = finishedPerKode([{ items: derivedItems }]);

  function add(kode: string, pcs: number) {
    setItems((p) => [...p, draftFor(kode, pcs)]);
    setOpenIndex(null);
    setAdding(false);
  }

  function openListed(kode: string) {
    setOpenIndex(listed.indexOf(kode));
    setAdding(false);
  }

  function remove(i: number) {
    setItems((p) => p.filter((_, idx) => idx !== i));
    setOpenIndex(null);
  }

  /** A second tap takes the code out again, unless something was changed in it. */
  function toggleOffer(kode: string) {
    const pcs = unpaid.offers.find((o) => o.kode === kode)?.pcs ?? 0;
    const at = listed.indexOf(kode);
    if (at < 0) add(kode, pcs);
    else if (isUntouched(items[at] as FinishingDraft, pcs)) remove(at);
    else openListed(kode);
  }

  function toggleManual() {
    if (manualOpen) setManualJumlah(manualTersimpan !== 0 ? "0" : "");
    setShowManual(!manualOpen);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!karyawanId) {
      toast.error("Pilih karyawan.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        gajian_id: gajianId,
        karyawan_id: karyawanId,
        items: items
          .filter((it) => it.jumlah !== "" || it._o?.jumlah)
          .map((it) => deriveItem(it, kancingHppByKode)),
        total_upah: total,
      };
      const gajianFinishingId = await saveFinishing({ payload, editingId: initial?.id });
      toast.success("Data Finishing disimpan.");
      onSave({ items: payload.items, gajianFinishingId });
    } catch (err) {
      toast.error(errorText("Data gaji belum tersimpan.", err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Modal
        open
        title={initial ? "Edit Finishing" : "Input Finishing"}
        onClose={onClose}
        size="wide"
        compact
        closeOnBack
        footer={
          <ModalFooter formId="finishing-form" onCancel={onClose} saving={saving} total={total} />
        }
      >
        <form
          onSubmit={handleSubmit}
          id="finishing-form"
          className="space-y-5 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-x-6 lg:gap-y-5 lg:items-start lg:grid-rows-[repeat(5,auto)_1fr]"
        >
          <KaryawanSelect
            value={karyawanId}
            onChange={setPicked}
            list={karyawanList}
            timFilter="finishing"
          />

          <FinishingCodes
            offers={unpaid.offers}
            loading={unpaid.loading}
            failed={unpaid.failed}
            onRetry={unpaid.retry}
            picked={listed}
            onToggle={toggleOffer}
          />
          <Button variant="outline" className="w-full" onClick={() => setAdding(true)}>
            + Tambah kode lain
          </Button>

          <section className="lg:col-start-2 lg:row-start-1 lg:row-span-6">
            <h3 className={labelCls}>Jumlah per kode</h3>
            {items.length === 0 && (
              <p className="py-3 font-body text-base font-semibold text-aurum-text-muted">
                Belum ada kode.
              </p>
            )}
            <div className="divide-y divide-aurum-border">
              {items.map((it, i) => {
                const d = derivedItems[i] as (typeof derivedItems)[number];
                return (
                  <ProdukFinishing
                    key={i}
                    it={it}
                    index={i}
                    kode={d.kode_produk}
                    kancingPerPcs={d.kancing_per_pcs}
                    subtotal={calcUpahFinishing([d], cfg)}
                    open={openIndex === i}
                    onOpen={() => setOpenIndex((p) => (p === i ? null : i))}
                    onChange={(patch) => setItem(i, patch)}
                    onRemove={() => remove(i)}
                    status={unpaid.statuses.find((s) => s.kode === d.kode_produk)}
                    entered={enteredPcs[d.kode_produk] ?? 0}
                    savedHere={savedPcs[d.kode_produk] ?? 0}
                    kancingHpp={kancingHppByKode[d.kode_produk]}
                  />
                );
              })}
            </div>
          </section>

          <InfoTip title={`Upah ${fmtRp(calcFinishingPerPcs(cfg))} per pcs`}>
            Gosok {fmtRp(cfg.tarif_gosok)}, lipat {fmtRp(cfg.tarif_lipat)}, buang benang{" "}
            {fmtRp(cfg.tarif_buang_benang)}, pasang pin {fmtRp(cfg.tarif_pasang_pin)}, hangtag{" "}
            {fmtRp(cfg.tarif_hangtag)}, kode dan seri {fmtRp(cfg.tarif_seri)}. Kancing{" "}
            {fmtRp(cfg.tarif_kancing)} dan lubang {fmtRp(cfg.tarif_lubang)} per buah.
          </InfoTip>
          <FinishingHitungan breakdown={summarizeFinishingItems(derivedItems, cfg)} />
          <ManualSection
            open={manualOpen}
            onToggle={toggleManual}
            value={manualJumlah}
            onChange={setManualJumlah}
            saved={manualTersimpan}
            cancelable
          />
        </form>
      </Modal>
      {adding && (
        <AddFinishingSheet
          produkList={produkList}
          unpaid={unpaid.offers.map((o) => o.kode)}
          savedPcs={savedPcs}
          listed={listed}
          onAdd={add}
          onOpenListed={openListed}
          onClose={() => setAdding(false)}
        />
      )}
    </>
  );
}
