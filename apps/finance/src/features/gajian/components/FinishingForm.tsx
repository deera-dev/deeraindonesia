import { Button, ChoiceChips, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { type FormEvent, useState } from "react";
import InfoTip from "../../../shared/components/InfoTip";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, labelCls } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useFinanceConfig } from "../../pengaturan/hooks";
import {
  deriveItem,
  draftsFromFinishing,
  type FinishingDraft,
  isBlankProduk,
} from "../finishingDraft";
import {
  useJahit,
  useKancingHppMap,
  useProdukList,
  useProduksiTotalMap,
  useSaveFinishing,
} from "../hooks";
import { pcsPerKode } from "../jahitDraft";
import type { FinishingItem, GajiFinishing } from "../schema";
import {
  calcFinishingPerPcs,
  calcSavedManual,
  calcUpahFinishing,
  newProduk,
  onlyMember,
  resolveManual,
  summarizeFinishingItems,
} from "../utils";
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
  const { produksiTotalByKode } = useProduksiTotalMap();
  const { kancingHppByKode } = useKancingHppMap();
  const sewn = pcsPerKode(useJahit(gajianId).rows);

  const [picked, setPicked] = useState(initial?.karyawan_id ?? "");
  const karyawanId = picked || (initial ? "" : onlyMember(karyawanList, "finishing"));
  const [items, setItems] = useState<FinishingDraft[]>(() => draftsFromFinishing(initial));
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

  const onlyBlank = items.length === 1 && isBlankProduk(items[0] as FinishingDraft);
  const hideBlank = onlyBlank && sewn.length > 0 && openIndex === null;
  const usedKode = derivedItems.map((d) => d.kode_produk);

  function toggleSewn(kode: string) {
    const saved = items.findIndex((it) => it._o && (it.kode_produk || it._o.kode_produk) === kode);
    if (saved >= 0) {
      setOpenIndex(saved);
      return;
    }
    const pcs = sewn.find((s) => s.kode === kode)?.pcs ?? 0;
    setOpenIndex(null);
    setItems((p) => {
      const rest = p.filter((it) => (it.kode_produk || it._o?.kode_produk) !== kode);
      if (rest.length < p.length) return rest.length > 0 ? rest : [newProduk()];
      const added = { ...newProduk(), kode_produk: kode, jumlah: String(pcs) };
      return onlyBlank ? [added] : [...p, added];
    });
  }

  function addOther() {
    if (onlyBlank) {
      setOpenIndex(0);
      return;
    }
    setItems((p) => [...p, newProduk()]);
    setOpenIndex(items.length);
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
        className="space-y-5 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-x-6 lg:gap-y-5 lg:items-start lg:grid-rows-[repeat(4,auto)_1fr]"
      >
        <KaryawanSelect
          value={karyawanId}
          onChange={setPicked}
          list={karyawanList}
          timFilter="finishing"
        />

        {sewn.length > 0 && (
          <ChoiceChips
            label="Dari Jahit minggu ini"
            options={sewn.map((s) => ({ value: s.kode, label: `${s.kode}, ${s.pcs} pcs` }))}
            value={sewn.filter((s) => usedKode.includes(s.kode)).map((s) => s.kode)}
            onToggle={toggleSewn}
          />
        )}

        <section className="lg:col-start-2 lg:row-start-1 lg:row-span-5">
          {!hideBlank && <h3 className={labelCls}>Jumlah per kode</h3>}
          <div className="divide-y divide-aurum-border">
            {!hideBlank &&
              items.map((it, i) => {
                const d = derivedItems[i] as (typeof derivedItems)[number];
                return (
                  <ProdukFinishing
                    key={i}
                    it={it}
                    index={i}
                    kode={d.kode_produk}
                    kancingPerPcs={d.kancing_per_pcs}
                    subtotal={calcUpahFinishing([d], cfg)}
                    open={openIndex === i || isBlankProduk(it)}
                    onOpen={() => setOpenIndex((p) => (p === i ? null : i))}
                    onChange={(patch) => {
                      if (isBlankProduk(it)) setOpenIndex(i);
                      setItem(i, patch);
                    }}
                    onRemove={
                      items.length > 1
                        ? () => {
                            setItems((p) => p.filter((_, idx) => idx !== i));
                            setOpenIndex(null);
                          }
                        : undefined
                    }
                    produkList={produkList}
                    produksiPcs={produksiTotalByKode[d.kode_produk] ?? 0}
                    kancingHpp={kancingHppByKode[d.kode_produk]}
                  />
                );
              })}
          </div>
          <Button variant="outline" size="sm" className="mt-2" onClick={addOther}>
            + Kode lain
          </Button>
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
  );
}
