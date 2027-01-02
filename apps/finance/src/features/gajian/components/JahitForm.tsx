import { Button, Modal } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { type FormEvent, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import { labelCls, linkCls } from "../../../shared/lib/format";
import type { Karyawan } from "../../karyawan/schema";
import { useJahitCatalog, useLookupJahitCard, useSaveJahit } from "../hooks";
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
import { parseJahitQr, tambahKartu } from "../utils";
import AddCardsSheet from "./AddCardsSheet";
import KartuLine from "./KartuLine";
import KartuScanner from "./KartuScanner";
import KartuSheet from "./KartuSheet";
import KaryawanSelect from "./KaryawanSelect";
import ManualSection from "./ManualSection";
import { ModalFooter } from "./ModalFooter";
import PermakList from "./PermakList";

interface JahitFormProps {
  gajianId: string;
  /** The entry this person has this week, if any. */
  initial: GajiJahit | null;
  karyawanId: string;
  /** Cards already picked for them; without it the form shows the entry as it is. */
  start?: JahitDraft;
  karyawanList: Karyawan[];
  /** People who have an entry this week. */
  paidIds?: string[];
  onSave: () => void | Promise<void>;
  onClose: () => void;
}

/** Everything one sewer is paid for this week: cards, alterations and extras. */
export default function JahitForm({
  gajianId,
  initial,
  karyawanId: openedFor,
  start,
  karyawanList,
  paidIds = [],
  onSave,
  onClose,
}: JahitFormProps) {
  const catalog = useJahitCatalog();
  const saveJahit = useSaveJahit();
  const { lookup } = useLookupJahitCard();

  const [karyawanId, setKaryawanId] = useState(openedFor);
  const [changingPerson, setChangingPerson] = useState(false);
  const [draft, setDraft] = useState<JahitDraft>(() => start ?? draftFromEntry(initial));
  const [openCard, setOpenCard] = useState(-1);
  const [adding, setAdding] = useState(false);
  const [scanned, setScanned] = useState<string[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [manualJumlah, setManualJumlah] = useState("");
  const [showManual, setShowManual] = useState<boolean | null>(null);

  const { kartus, permaks } = draft;
  const nama =
    karyawanList.find((k) => k.id === karyawanId)?.nama ?? initial?.karyawan?.nama ?? "Tim Jahit";
  const card = kartus[openCard];
  const isSameKode = (it: KartuDraft) =>
    !!card && kartuText(it, "kode") === kartuText(card, "kode");

  const setKartus = (change: (p: KartuDraft[]) => KartuDraft[]) =>
    setDraft((d) => ({ ...d, kartus: change(d.kartus) }));

  async function handleScanResult(text: string): Promise<boolean> {
    const cardId = parseJahitQr(text);
    if (!cardId) {
      toast.error("QR tidak dikenali, bukan barcode kartu jahit.");
      return true;
    }
    try {
      const found = await lookup(cardId);
      if (!found) {
        toast.error("Kartu tidak ditemukan.");
        return true;
      }
      setKartus((prev) => tambahKartu(prev, [draftFromCard(found)]));
      const line = [found.kode_produk, found.size, found.warna, `${found.qty} pcs`]
        .filter(Boolean)
        .join(", ");
      setScanned((p) => [line, ...(p ?? [])]);
      return true;
    } catch (err) {
      toast.error(errorText("Data kartu jahit belum bisa diambil.", err));
      return false;
    }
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
    if (!initial && kartus.length + permaks.length === 0 && total === 0) {
      toast.error("Belum ada yang diisi. Tambah kartu, permak, atau tambahan dulu.");
      return;
    }
    setSaving(true);
    try {
      const payload = buildJahitPayload({ gajianId, karyawanId, draft, total });
      await saveJahit({ payload, editingId: initial?.id });
      toast.success(`Gaji ${nama} disimpan.`);
      await onSave();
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
        title={nama}
        subtitle="Kartu, permak, dan tambahan minggu ini"
        onClose={onClose}
        size="wide"
        compact
        closeOnBack
        footer={
          <ModalFooter formId="jahit-form" onCancel={onClose} saving={saving} total={total} />
        }
      >
        <form onSubmit={handleSubmit} id="jahit-form" className="space-y-5">
          <section>
            <h3 className={labelCls}>Kartu jahit</h3>
            {kartus.length === 0 && (
              <p className="py-3 font-body text-base font-semibold text-aurum-text-muted">
                Belum ada kartu.
              </p>
            )}
            <div className="divide-y divide-aurum-border">
              {kartus.map((it, i) => (
                <KartuLine key={i} it={it} onOpen={() => setOpenCard(i)} />
              ))}
            </div>
            <Button variant="outline" className="mt-1 w-full" onClick={() => setAdding(true)}>
              + Tambah kartu
            </Button>
          </section>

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

          {initial &&
            (changingPerson ? (
              <div className="space-y-2">
                <KaryawanSelect
                  value={karyawanId}
                  onChange={setKaryawanId}
                  list={karyawanList}
                  timFilter="jahit"
                />
                {karyawanId !== initial.karyawan_id && paidIds.includes(karyawanId) && (
                  <p className="font-body text-sm font-semibold text-aurum-warning">
                    {nama} sudah masuk gajian minggu ini. Kalau disimpan, jadi dua baris.
                  </p>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setChangingPerson(true)}
                className={`${linkCls} min-h-11`}
              >
                Salah orang? Ganti penjahitnya
              </button>
            ))}
        </form>
      </Modal>
      {adding && (
        <AddCardsSheet
          person={{ id: karyawanId, nama }}
          people={[]}
          cardsOf={() => kartus}
          catalog={catalog}
          onAdd={(cards) => {
            setKartus((p) => [...p, ...cards]);
            setAdding(false);
          }}
          onScan={() => {
            setAdding(false);
            setScanned([]);
          }}
          onClose={() => setAdding(false)}
        />
      )}
      {card && (
        <KartuSheet
          key={openCard}
          it={card}
          nama={nama}
          sameKode={kartus.filter(isSameKode).length}
          catalog={catalog}
          onSave={(patch) => {
            setKartus((p) => p.map((it, i) => (i === openCard ? { ...it, ...patch } : it)));
            setOpenCard(-1);
          }}
          onSaveRateForKode={(patch) =>
            setKartus((p) => p.map((it) => (isSameKode(it) ? { ...it, ...patch } : it)))
          }
          onRemove={() => {
            setKartus((p) => p.filter((_, i) => i !== openCard));
            setOpenCard(-1);
          }}
          onClose={() => setOpenCard(-1)}
        />
      )}
      {scanned && (
        <KartuScanner onScan={handleScanResult} onClose={() => setScanned(null)} lines={scanned} />
      )}
    </>
  );
}
