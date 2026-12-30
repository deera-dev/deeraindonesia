import { Button, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { type FormEvent, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import type { Karyawan } from "../../karyawan/schema";
import {
  useJahitSetoran,
  useLookupJahitCard,
  useProdukList,
  useSaveJahit,
  useUpahJahitHistoryMap,
  useUpahJahitMap,
} from "../hooks";
import {
  buildJahitPayload,
  draftFromCard,
  draftFromEntry,
  type JahitDraft,
  type KartuDraft,
  kartuText,
  savedManualJahit,
  totalJahit,
} from "../jahitDraft";
import type { GajiJahit } from "../schema";
import { newKartu, parseJahitQr, tambahKartu } from "../utils";
import KartuList from "./KartuList";
import KartuScanner from "./KartuScanner";
import KaryawanSelect from "./KaryawanSelect";
import ManualSection from "./ManualSection";
import { ModalFooter, wantsNext } from "./ModalFooter";
import PermakList from "./PermakList";

interface JahitFormProps {
  gajianId: string;
  initial?: GajiJahit | null;
  /** Person and cards picked before the form opened. */
  start?: { karyawanId: string; draft: JahitDraft };
  karyawanList: Karyawan[];
  /** People who already have an entry this week. */
  paidIds?: string[];
  onSave: () => void | Promise<void>;
  onSaveNext?: () => void;
  onClose: () => void;
}

export default function JahitForm({
  gajianId,
  initial,
  start,
  karyawanList,
  paidIds = [],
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

  const [karyawanId, setKaryawanId] = useState(start?.karyawanId ?? initial?.karyawan_id ?? "");
  const [draft, setDraft] = useState<JahitDraft>(() => start?.draft ?? draftFromEntry(initial));
  const [openCard, setOpenCard] = useState(isEdit || start ? -1 : 0);
  const [scanned, setScanned] = useState<string[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [manualJumlah, setManualJumlah] = useState("");
  const [showManual, setShowManual] = useState<boolean | null>(null);

  const { kartus, permaks } = draft;
  const setKartus = (change: (p: KartuDraft[]) => KartuDraft[]) =>
    setDraft((d) => ({ ...d, kartus: change(d.kartus) }));

  const setKartu = (i: number, k: keyof KartuDraft, v: string | number, rateMissing = false) =>
    setKartus((p) =>
      p.map((it, idx) => {
        if (idx !== i) return it;
        const next = { ...it, [k]: v } as KartuDraft;
        if (k === "upah") next.rateMissing = rateMissing;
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

  function addCards(cards: KartuDraft[]) {
    setKartus((prev) => tambahKartu(prev, cards));
    setOpenCard(-1);
  }

  async function handleScanResult(text: string): Promise<boolean> {
    const cardId = parseJahitQr(text);
    if (!cardId) {
      toast.error("QR tidak dikenali, bukan barcode kartu jahit.");
      return true;
    }
    try {
      const card = await lookup(cardId);
      if (!card) {
        toast.error("Kartu tidak ditemukan.");
        return true;
      }
      addCards([draftFromCard(card)]);
      const line = [card.kode_produk, card.size, card.warna, `${card.qty} pcs`]
        .filter(Boolean)
        .join(", ");
      setScanned((p) => [line, ...(p ?? [])]);
      return true;
    } catch (err) {
      toast.error(errorText("Data kartu jahit belum bisa diambil.", err));
      return false;
    }
  }

  async function isiSetoran(id: string, diam = false) {
    if (!id) return;
    try {
      const cards = await ambilSetoran(id);
      const ada = new Set(kartus.map((it) => it.jahitCardId ?? it._o?.jahit_card_id));
      const baru = cards.filter((c) => !ada.has(c.id)).map(draftFromCard);
      if (baru.length === 0) {
        if (!diam) toast.warn("Belum ada setoran baru dari penjahit ini.");
        return;
      }
      addCards(baru);
      toast.success(`${baru.length} setoran masuk ke daftar kartu.`);
    } catch (err) {
      toast.error(errorText("Setoran jahit belum bisa diambil.", err));
    }
  }

  function pilihKaryawan(id: string) {
    setKaryawanId(id);
    if (!isEdit) void isiSetoran(id, true);
  }

  function addManualCard(from?: KartuDraft) {
    const copy = from
      ? { ...newKartu(), kode: kartuText(from, "kode"), ukuran: kartuText(from, "ukuran") }
      : newKartu();
    if (from) {
      copy.upah = Number(from.upah) || 0;
      (copy as KartuDraft).historicalUpah = from.historicalUpah;
    }
    setKartus((p) => [...p, copy as KartuDraft]);
    setOpenCard(kartus.length);
  }

  const manualTersimpan = savedManualJahit(initial);
  const manualOpen = showManual ?? manualTersimpan !== 0;
  const total = totalJahit(draft, initial, manualJumlah);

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
      const payload = buildJahitPayload({ gajianId, karyawanId, draft, total });
      await saveJahit({ payload, editingId: initial?.id });
      toast.success("Entri Jahit disimpan.");
      if (next && onSaveNext) onSaveNext();
      else await onSave();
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
        title={isEdit ? "Edit Tim Jahit" : "Tambah Tim Jahit"}
        onClose={onClose}
        size="wide"
        compact
        closeOnBack
        footer={
          <ModalFooter
            formId="jahit-form"
            onCancel={onClose}
            saving={saving}
            withNext={!isEdit && !!onSaveNext}
            total={total}
          />
        }
      >
        <form
          onSubmit={handleSubmit}
          id="jahit-form"
          className="space-y-5 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-x-6 lg:gap-y-5 lg:items-start lg:grid-rows-[auto_auto_1fr]"
        >
          <div className="space-y-2">
            <KaryawanSelect
              value={karyawanId}
              onChange={pilihKaryawan}
              list={karyawanList}
              timFilter="jahit"
            />
            {!isEdit && paidIds.includes(karyawanId) && (
              <p className="font-body text-sm font-semibold text-aurum-warning">
                Orang ini sudah punya entri minggu ini. Kalau disimpan, jadi entri kedua.
              </p>
            )}
          </div>

          <div className="lg:col-start-2 lg:row-start-1 lg:row-span-3">
            <KartuList
              kartus={kartus}
              openCard={openCard}
              onOpen={setOpenCard}
              produkList={produkList}
              onChange={setKartu}
              onAdd={addManualCard}
              onRemove={(i) => {
                setKartus((p) => p.filter((_, idx) => idx !== i));
                setOpenCard(-1);
              }}
            >
              <Button variant="outline" size="sm" onClick={() => setScanned([])}>
                Scan kartu
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void isiSetoran(karyawanId)}
                disabled={!karyawanId || mengambil}
              >
                {mengambil ? "Mengambil..." : "Ambil setoran"}
              </Button>
            </KartuList>
          </div>

          <PermakList
            permaks={permaks}
            onChange={(next) => setDraft((d) => ({ ...d, permaks: next }))}
          />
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
      {scanned && (
        <KartuScanner onScan={handleScanResult} onClose={() => setScanned(null)} lines={scanned} />
      )}
    </>
  );
}
