import { ChoiceChips, Fold, Modal, NumberField } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { type FormEvent, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, inputCls, labelCls } from "../../../shared/lib/format";
import { useCmt, useCmtVendorList, usePendingCmtSetoran, useSaveCmt } from "../hooks";
import type { GajiCmt } from "../schema";
import { calcSavedManual, cmtRates, resolveManual } from "../utils";
import ManualSection from "./ManualSection";
import { ModalFooter, wantsNext } from "./ModalFooter";

interface CmtFormProps {
  gajianId: string;
  initial?: GajiCmt | null;
  onSave: () => void;
  onSaveNext?: () => void;
  onClose: () => void;
}

export default function CmtForm({ gajianId, initial, onSave, onSaveNext, onClose }: CmtFormProps) {
  const isEdit = !!initial?.id;
  const wide = useWideScreen(TABLE_WIDTH);
  const saveCmt = useSaveCmt();
  const { vendorList } = useCmtVendorList();
  const { rows: weekRows } = useCmt(gajianId);
  const { groups: pending } = usePendingCmtSetoran();

  const [f, setF] = useState({
    nama_vendor: "",
    tanggal_kirim: initial?.tanggal_kirim ?? "",
    tanggal_terima: initial?.tanggal_terima ?? "",
    jumlah_kirim: "",
    jumlah_terima: "",
    harga_upah: "",
    catatan: "",
  });
  const [manualJumlah, setManualJumlah] = useState("");
  const [showManual, setShowManual] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  type Field = keyof typeof f;
  const init = (initial ?? {}) as Partial<Record<Field, string | number | null>>;
  const set = (k: Field, v: string) => setF((p) => ({ ...p, [k]: v }));
  const rNum = (k: Field) => (f[k] !== "" ? Number(f[k]) : Number(init[k]) || 0);
  const rStr = (k: Field) => (f[k] !== "" ? f[k] : String(init[k] ?? ""));

  const sistemCmt = rNum("jumlah_terima") * rNum("harga_upah");
  const rates = cmtRates(rStr("nama_vendor"), weekRows, pending);
  const manualTersimpan = calcSavedManual(
    initial,
    (Number(initial?.jumlah_terima) || 0) * (Number(initial?.harga_upah) || 0),
  );
  const manual = resolveManual(manualJumlah, manualTersimpan);
  const manualOpen = showManual ?? manualTersimpan !== 0;
  const total = sistemCmt + manual;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const next = wantsNext(e);
    setSaving(true);
    try {
      const payload = {
        gajian_id: gajianId,
        nama_vendor: rStr("nama_vendor").trim() || null,
        tanggal_kirim: f.tanggal_kirim || null,
        tanggal_terima: f.tanggal_terima || null,
        jumlah_kirim: rNum("jumlah_kirim"),
        jumlah_terima: rNum("jumlah_terima"),
        harga_upah: rNum("harga_upah"),
        total_upah: total,
        catatan: rStr("catatan").trim() || null,
      };
      await saveCmt({ payload, editingId: initial?.id });
      toast.success("Entri CMT disimpan.");
      if (next && onSaveNext) onSaveNext();
      else onSave();
    } catch (err) {
      toast.error(errorText("Data gaji belum tersimpan.", err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      title={isEdit ? "Edit CMT" : "Tambah CMT"}
      onClose={onClose}
      size="wide"
      compact
      closeOnBack
      footer={
        <ModalFooter
          formId="cmt-form"
          onCancel={onClose}
          saving={saving}
          withNext={!isEdit && !!onSaveNext}
          total={total}
        />
      }
    >
      <form
        onSubmit={handleSubmit}
        id="cmt-form"
        className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-x-6 lg:gap-y-4 lg:items-start"
      >
        <div className="space-y-2 lg:row-span-3">
          <label htmlFor="cmt-nama-vendor" className={labelCls}>
            Nama Vendor
          </label>
          {vendorList.length > 0 && (
            <ChoiceChips
              label="Pilih vendor"
              hideLabel
              options={vendorList.map((nama) => ({ value: nama, label: nama }))}
              value={[rStr("nama_vendor")]}
              onToggle={(nama) => set("nama_vendor", nama)}
            />
          )}
          <input
            id="cmt-nama-vendor"
            type="text"
            value={f.nama_vendor}
            onChange={(e) => set("nama_vendor", e.target.value)}
            placeholder={initial?.nama_vendor || "Atau ketik nama vendor"}
            className={inputCls}
            autoComplete="off"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1.5">
            <span className={labelCls}>Jumlah kirim</span>
            <NumberField
              kind="integer"
              min={0}
              value={f.jumlah_kirim}
              onChange={(v) => set("jumlah_kirim", v)}
              placeholder={String(initial?.jumlah_kirim ?? 0)}
              className={inputCls}
            />
          </label>
          <label className="space-y-1.5">
            <span className={labelCls}>Jumlah terima</span>
            <NumberField
              kind="integer"
              min={0}
              value={f.jumlah_terima}
              onChange={(v) => set("jumlah_terima", v)}
              quick={
                rNum("jumlah_kirim") > 0
                  ? [
                      {
                        label: `Sama kayak kirim, ${rNum("jumlah_kirim").toLocaleString("id-ID")}`,
                        value: rNum("jumlah_kirim"),
                      },
                    ]
                  : undefined
              }
              placeholder={String(initial?.jumlah_terima ?? 0)}
              className={inputCls}
            />
          </label>
        </div>

        <div className="space-y-2">
          <label htmlFor="cmt-harga-upah" className={labelCls}>
            Upah per pcs
          </label>
          {rates.length > 0 && (
            <ChoiceChips
              label="Upah yang pernah dipakai"
              hideLabel
              options={rates.map((r) => ({
                value: String(r),
                label: r.toLocaleString("id-ID"),
              }))}
              value={[String(rNum("harga_upah"))]}
              onToggle={(v) => set("harga_upah", v)}
            />
          )}
          <NumberField
            id="cmt-harga-upah"
            kind="money"
            min={0}
            value={f.harga_upah}
            onChange={(v) => set("harga_upah", v)}
            placeholder={String(initial?.harga_upah ?? 0)}
            className={inputCls}
          />
          {sistemCmt > 0 && (
            <p className="font-body text-sm font-semibold tabular-nums text-aurum-text-muted">
              {rNum("jumlah_terima")} pcs diterima = {fmtRp(sistemCmt)}
            </p>
          )}
        </div>

        <ManualSection
          open={manualOpen}
          onToggle={() => setShowManual(!manualOpen)}
          value={manualJumlah}
          onChange={setManualJumlah}
          saved={manualTersimpan}
        />
        <div className="lg:col-span-2">
          <Fold
            title="Tanggal dan catatan"
            defaultOpen={wide}
            summary={f.tanggal_terima || f.tanggal_kirim || rStr("catatan") || "Boleh kosong"}
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2">
                <label className="space-y-1.5">
                  <span className={labelCls}>Tanggal kirim</span>
                  <input
                    type="date"
                    value={f.tanggal_kirim}
                    onChange={(e) => set("tanggal_kirim", e.target.value)}
                    className={inputCls}
                  />
                </label>
                <label className="space-y-1.5">
                  <span className={labelCls}>Tanggal terima</span>
                  <input
                    type="date"
                    value={f.tanggal_terima}
                    onChange={(e) => set("tanggal_terima", e.target.value)}
                    className={inputCls}
                  />
                </label>
              </div>
              <label className="block space-y-1.5">
                <span className={labelCls}>Catatan</span>
                <input
                  type="text"
                  value={f.catatan}
                  onChange={(e) => set("catatan", e.target.value)}
                  placeholder={initial?.catatan || "Boleh kosong"}
                  className={inputCls}
                />
              </label>
            </div>
          </Fold>
        </div>
      </form>
    </Modal>
  );
}
