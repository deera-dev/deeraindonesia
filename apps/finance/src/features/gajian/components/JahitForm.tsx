import { Modal } from "@deera/shared/components/aurum";
import ScanKartuModal from "@deera/shared/components/ScanKartuModal";
import { toast } from "@deera/shared/features/toast/hooks";
import { Check, Inbox, ScanLine, TriangleAlert } from "lucide-react";
import { type FormEvent, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, inputCls, labelCls } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import {
  useJahitSetoran,
  useLookupJahitCard,
  useProdukList,
  useSaveJahit,
  useUpahJahitHistoryMap,
  useUpahJahitMap,
} from "../hooks";
import type { GajiJahit, KartuItem, NumLike, PermakItem } from "../schema";
import {
  calcSavedManual,
  calcUpahJahit,
  JAHIT_MARKS,
  kartuDariCard,
  newKartu,
  newPermak,
  parseJahitQr,
  resolveManual,
  tambahKartu,
} from "../utils";
import KaryawanSelect from "./KaryawanSelect";
import ManualTersimpan from "./ManualTersimpan";
import { ModalFooter, wantsNext } from "./ModalFooter";
import RangeSlider from "./RangeSlider";
import TotalBar from "./TotalBar";

interface KartuDraft {
  _o?: KartuItem;
  kode: string;
  warna: string;
  ukuran: string;
  jumlah: string;
  upah: NumLike;
  historicalUpah?: number | null;
  jahitCardId?: string;
  cardStatus?: string | null;
}

interface PermakDraft {
  _o?: PermakItem;
  keterangan: string;
  jumlah: string;
  upah: string;
}

interface JahitFormProps {
  gajianId: string;
  initial?: GajiJahit | null;
  karyawanList: Karyawan[];
  onSave: () => void;
  onSaveNext?: () => void;
  onClose: () => void;
}

export default function JahitForm({
  gajianId,
  initial,
  karyawanList,
  onSave,
  onSaveNext,
  onClose,
}: JahitFormProps) {
  const isEdit = !!initial?.id;
  const { produkList } = useProdukList();
  const { upahJahitByKode } = useUpahJahitMap();
  const { upahHistoryByKode } = useUpahJahitHistoryMap();
  const saveJahit = useSaveJahit();
  const { lookup } = useLookupJahitCard();
  const { ambilSetoran, mengambil } = useJahitSetoran();

  const [karyawanId, setKaryawanId] = useState(initial?.karyawan_id ?? "");
  const [kartus, setKartus] = useState<KartuDraft[]>(
    initial?.kartu_items?.length
      ? initial.kartu_items.map((it) => ({
          _o: it,
          kode: "",
          warna: "",
          ukuran: "",
          jumlah: "",
          upah: it.upah ?? 20000,
        }))
      : [newKartu() as KartuDraft],
  );
  const [scannerOpen, setScannerOpen] = useState(false);
  const [permaks, setPermaks] = useState<PermakDraft[]>(
    initial?.permak_items?.length
      ? initial.permak_items.map((it) => ({ _o: it, keterangan: "", jumlah: "", upah: "" }))
      : [],
  );
  const [saving, setSaving] = useState(false);
  const [manualJumlah, setManualJumlah] = useState("");
  const [manualCatatan, setManualCatatan] = useState("");
  const [showManual, setShowManual] = useState<boolean | null>(null);

  const setKartu = (i: number, k: keyof KartuDraft, v: string | number) =>
    setKartus((p) =>
      p.map((it, idx) => {
        if (idx !== i) return it;
        const next = { ...it, [k]: v } as KartuDraft;
        if (k === "kode") {
          const kode = v as string;
          const produk = produkList.find((prod) => prod.kode === kode);
          const sizes = (produk?.variants ?? []).map((vr) => vr.size).filter(Boolean);
          next.ukuran = sizes.length === 1 ? (sizes[0] as string) : "";
          next.warna = "";
          const historical = Number(upahHistoryByKode[kode]) || 0;
          const looked = historical > 0 ? historical : upahJahitByKode[kode];
          if ((looked ?? 0) > 0) next.upah = looked;
          next.historicalUpah = historical > 0 ? historical : null;
        }
        return next;
      }),
    );
  const setPermak = (i: number, k: keyof PermakDraft, v: string) =>
    setPermaks((p) => p.map((it, idx) => (idx === i ? { ...it, [k]: v } : it)));

  async function handleScanResult(text: string) {
    setScannerOpen(false);
    const cardId = parseJahitQr(text);
    if (!cardId) {
      toast.error("QR tidak dikenali — bukan barcode kartu jahit.");
      return;
    }
    try {
      const card = await lookup(cardId);
      if (!card) {
        toast.error("Kartu tidak ditemukan.");
        return;
      }
      setKartus((prev) => tambahKartu(prev, [kartuDariCard(card) as KartuDraft]));
      toast.success(`Kartu ${card.kode_produk} · ${card.size} · ${card.warna} berhasil di-scan.`);
    } catch (err) {
      toast.error(errorText("Data kartu jahit belum bisa diambil.", err));
    }
  }

  async function isiSetoran(id: string, diam = false) {
    if (!id) return;
    try {
      const cards = await ambilSetoran(id);
      const ada = new Set(kartus.map((it) => it.jahitCardId ?? it._o?.jahit_card_id));
      const baru = cards.filter((c) => !ada.has(c.id)).map((c) => kartuDariCard(c) as KartuDraft);
      if (baru.length === 0) {
        if (!diam) toast.warn("Belum ada setoran baru dari penjahit ini.");
        return;
      }
      setKartus((prev) => tambahKartu(prev, baru));
      toast.success(`${baru.length} setoran masuk ke daftar kartu.`);
    } catch (err) {
      toast.error(errorText("Setoran jahit belum bisa diambil.", err));
    }
  }

  function pilihKaryawan(id: string) {
    setKaryawanId(id);
    if (!isEdit) void isiSetoran(id, true);
  }

  const rKartuNum = (it: KartuDraft, k: "jumlah") =>
    it[k] !== "" ? Number(it[k]) : Number(it._o?.[k]) || 0;
  const rPermakNum = (it: PermakDraft, k: "jumlah" | "upah") =>
    it[k] !== "" ? Number(it[k]) : Number(it._o?.[k]) || 0;

  const totalKartu = kartus.reduce(
    (s, it) => s + rKartuNum(it, "jumlah") * (Number(it.upah) || 0),
    0,
  );
  const totalPermak = permaks.reduce(
    (s, it) => s + rPermakNum(it, "jumlah") * rPermakNum(it, "upah"),
    0,
  );
  const manualTersimpan = calcSavedManual(initial, calcUpahJahit(initial ?? {}));
  const manual = resolveManual(manualJumlah, manualTersimpan);
  const manualOpen = showManual ?? manualTersimpan !== 0;
  const total = totalKartu + totalPermak + manual;

  function toggleManual() {
    if (manualOpen) setManualJumlah(manualTersimpan !== 0 ? "0" : "");
    setShowManual(!manualOpen);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const next = wantsNext(e);
    if (!karyawanId) {
      toast.error("Pilih karyawan.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        gajian_id: gajianId,
        karyawan_id: karyawanId,
        kartu_items: kartus
          .filter((it) => it.jumlah !== "" || it._o?.jumlah)
          .map((it) => ({
            kode: it.kode !== "" ? it.kode : (it._o?.kode ?? ""),
            warna: it.warna !== "" ? it.warna : (it._o?.warna ?? ""),
            ukuran: it.ukuran !== "" ? it.ukuran : (it._o?.ukuran ?? ""),
            jumlah: rKartuNum(it, "jumlah"),
            upah: it.upah,
            jahit_card_id: it.jahitCardId ?? it._o?.jahit_card_id ?? null,
          })),
        permak_items: permaks
          .filter((it) => it.jumlah !== "" || it._o?.jumlah)
          .map((it) => ({
            keterangan: it.keterangan !== "" ? it.keterangan : (it._o?.keterangan ?? ""),
            jumlah: rPermakNum(it, "jumlah"),
            upah: rPermakNum(it, "upah"),
          })),
        total_upah: total,
      };
      await saveJahit({ payload, editingId: initial?.id });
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
      title={isEdit ? "Edit Tim Jahit" : "Tambah Tim Jahit"}
      onClose={onClose}
      size="wide"
      footer={
        <ModalFooter
          formId="jahit-form"
          onCancel={onClose}
          saving={saving}
          withNext={!isEdit && !!onSaveNext}
        />
      }
    >
      <form onSubmit={handleSubmit} id="jahit-form" className="space-y-5">
        <KaryawanSelect
          value={karyawanId}
          onChange={pilihKaryawan}
          list={karyawanList}
          timFilter="jahit"
        />

        <div>
          <p className="font-body text-[10px] tracking-[0.2em] uppercase text-aurum-text-muted mb-3">
            Kartu Jahit
          </p>
          <div className="space-y-4 md:grid md:grid-cols-2 md:gap-4 md:space-y-0 md:items-start">
            {kartus.map((it, i) => {
              const produk = produkList.find((p) => p.kode === (it.kode || it._o?.kode));
              const ukuranOpts = (produk?.variants ?? [])
                .map((v) => v.size)
                .filter((s): s is string => Boolean(s));
              const warnaOpts = (produk?.warna ?? []).filter(Boolean);
              return (
                <div key={i} className="bg-aurum-surface-raised p-3 space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className={labelCls}>Kode</label>
                      <input
                        type="text"
                        list={`kode-produk-datalist-${i}`}
                        data-testid={`kode-input-${i}`}
                        value={it.kode}
                        onChange={(e) => setKartu(i, "kode", e.target.value)}
                        placeholder={it._o?.kode ? `↩ ${it._o.kode}` : "— Pilih/cari kode —"}
                        className={inputCls}
                        autoComplete="off"
                      />
                      <datalist id={`kode-produk-datalist-${i}`}>
                        {produkList.map((p) => (
                          <option key={p.kode} value={p.kode} />
                        ))}
                      </datalist>
                    </div>
                    <div className="space-y-1">
                      <label className={labelCls}>Ukuran</label>
                      <select
                        value={it.ukuran}
                        onChange={(e) => setKartu(i, "ukuran", e.target.value)}
                        className={inputCls}
                        disabled={!produk}
                      >
                        <option value="">
                          {it._o?.ukuran ? `↩ ${it._o.ukuran}` : "— Pilih ukuran —"}
                        </option>
                        {ukuranOpts.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className={labelCls}>Warna</label>
                      <select
                        value={it.warna}
                        onChange={(e) => setKartu(i, "warna", e.target.value)}
                        className={inputCls}
                        disabled={!produk || warnaOpts.length === 0}
                      >
                        <option value="">
                          {it._o?.warna
                            ? `↩ ${it._o.warna}`
                            : warnaOpts.length
                              ? "— Pilih warna —"
                              : "— Tanpa warna —"}
                        </option>
                        {warnaOpts.map((w) => (
                          <option key={w} value={w}>
                            {w}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className={labelCls}>Jumlah (pcs)</label>
                      <input
                        type="number"
                        min="0"
                        value={it.jumlah}
                        onChange={(e) => setKartu(i, "jumlah", e.target.value)}
                        placeholder={it._o?.jumlah != null ? String(it._o.jumlah) : "0"}
                        className={inputCls}
                      />
                    </div>
                  </div>
                  <RangeSlider
                    label="Upah / pcs"
                    value={Number(it.upah) || 20000}
                    min={20000}
                    max={35000}
                    step={1000}
                    marks={JAHIT_MARKS}
                    onChange={(v) => setKartu(i, "upah", v)}
                  />
                  {it.historicalUpah != null && Number(it.upah) !== it.historicalUpah && (
                    <p className="font-body text-[11px] text-aurum-warning">
                      Sebelumnya upah kode ini {fmtRp(it.historicalUpah)}
                    </p>
                  )}
                  {it.jahitCardId && (
                    <p className="font-body text-[11px] text-aurum-success">
                      <Check
                        className="inline w-3.5 h-3.5 mr-1 -mt-0.5 align-middle"
                        aria-hidden="true"
                      />
                      Dari kartu jahit
                    </p>
                  )}
                  {it.jahitCardId && it.cardStatus === "done" && (
                    <p className="font-body text-[11px] text-aurum-warning">
                      <TriangleAlert
                        className="inline w-3.5 h-3.5 mr-1 -mt-0.5 align-middle"
                        aria-hidden="true"
                      />
                      Kartu ini sudah pernah digajikan. Cek dulu.
                    </p>
                  )}
                  {rKartuNum(it, "jumlah") > 0 && (
                    <p className="font-body text-xs text-aurum-text-muted text-right">
                      Subtotal:{" "}
                      <span className="font-body tabular-nums">
                        {fmtRp(rKartuNum(it, "jumlah") * (Number(it.upah) || 0))}
                      </span>
                    </p>
                  )}
                  {kartus.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setKartus((p) => p.filter((_, idx) => idx !== i))}
                      className="text-xs font-body text-aurum-danger"
                    >
                      − Hapus kartu
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-4">
            <button
              type="button"
              onClick={() => void isiSetoran(karyawanId)}
              disabled={!karyawanId || mengambil}
              className="inline-flex items-center gap-1.5 font-body text-xs text-aurum-accent hover:text-aurum-accent transition disabled:opacity-50"
            >
              <Inbox className="w-4 h-4" aria-hidden="true" />
              {mengambil ? "Mengambil…" : "Ambil setoran"}
            </button>
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="inline-flex items-center gap-1.5 font-body text-xs text-aurum-accent hover:text-aurum-accent transition"
            >
              <ScanLine className="w-4 h-4" aria-hidden="true" />
              Scan kartu
            </button>
            <button
              type="button"
              onClick={() => setKartus((p) => [...p, newKartu() as KartuDraft])}
              className="font-body text-xs text-aurum-accent hover:text-aurum-accent transition"
            >
              + Tambah kartu manual
            </button>
          </div>
        </div>

        <div>
          <p className="font-body text-[10px] tracking-[0.2em] uppercase text-aurum-text-muted mb-3">
            Permak
          </p>
          <div className="space-y-3 md:grid md:grid-cols-2 md:gap-3 md:space-y-0 md:items-start">
            {permaks.map((it, i) => (
              <div key={i} className="bg-aurum-surface-raised p-3 space-y-2">
                <div className="space-y-1">
                  <label className={labelCls}>Keterangan</label>
                  <input
                    type="text"
                    value={it.keterangan}
                    onChange={(e) => setPermak(i, "keterangan", e.target.value)}
                    placeholder={it._o?.keterangan || "Deskripsi permak"}
                    className={inputCls}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className={labelCls}>Jumlah</label>
                    <input
                      type="number"
                      min="0"
                      value={it.jumlah}
                      onChange={(e) => setPermak(i, "jumlah", e.target.value)}
                      placeholder={it._o?.jumlah != null ? String(it._o.jumlah) : "0"}
                      className={inputCls}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className={labelCls}>Upah / item</label>
                    <input
                      type="number"
                      min="0"
                      value={it.upah}
                      onChange={(e) => setPermak(i, "upah", e.target.value)}
                      placeholder={it._o?.upah != null ? String(it._o.upah) : "0"}
                      className={inputCls}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPermaks((p) => p.filter((_, idx) => idx !== i))}
                  className="text-xs font-body text-aurum-danger"
                >
                  − Hapus
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPermaks((p) => [...p, newPermak()])}
            className="mt-2 font-body text-xs text-aurum-accent hover:text-aurum-accent transition"
          >
            + Tambah permak
          </button>
        </div>

        <div className="border-t border-aurum-border pt-3">
          <button
            type="button"
            onClick={toggleManual}
            className="font-body text-[10px] tracking-[0.2em] uppercase text-aurum-accent hover:text-aurum-accent transition"
          >
            {manualOpen ? "− Batalkan Tambahan Manual" : "+ Tambahan Manual"}
          </button>
          {manualOpen && (
            <div className="mt-3 space-y-3">
              <div className="space-y-1">
                <label className={labelCls}>Nominal (Rp)</label>
                <input
                  type="number"
                  min="0"
                  value={manualJumlah}
                  onChange={(e) => setManualJumlah(e.target.value)}
                  placeholder={manualTersimpan !== 0 ? `↩ ${manualTersimpan}` : "0"}
                  className={inputCls}
                />
                <ManualTersimpan jumlah={manualTersimpan} />
              </div>
              <div className="space-y-1">
                <label className={labelCls}>Keterangan</label>
                <input
                  type="text"
                  value={manualCatatan}
                  onChange={(e) => setManualCatatan(e.target.value)}
                  placeholder="Alasan tambahan manual"
                  className={inputCls}
                />
              </div>
            </div>
          )}
        </div>
        <TotalBar label="Total Upah" value={total} />
      </form>
      {scannerOpen && (
        <ScanKartuModal onDetect={handleScanResult} onClose={() => setScannerOpen(false)} />
      )}
    </Modal>
  );
}
