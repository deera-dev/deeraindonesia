import { Button } from "@deera/shared/components/aurum";
import ScanKartuModal from "@deera/shared/components/ScanKartuModal";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { ScanLine } from "lucide-react";
import { useMemo, useState } from "react";
import ProduksiLayout from "../../../shared/components/ProduksiLayout";
import {
  useJahitCards,
  useKaryawanJahit,
  useLookupJahitCard,
  useMarkCardDone,
  useMarkCardsDone,
  useReceiveCard,
  useUnassignCard,
} from "../hooks";
import type { JahitCard, KodeGroup } from "../schema";
import { filterCards, groupByStatus, parseJahitQr, STATUS_COLUMNS } from "../utils";
import ConfirmGroupDoneModal from "./ConfirmGroupDoneModal";
import JahitColumn from "./JahitColumn";
import JahitDoneSection from "./JahitDoneSection";
import PrintKartuBatchModal from "./PrintKartuBatchModal";
import PrintKartuModal from "./PrintKartuModal";
import ReceiveCardModal from "./ReceiveCardModal";

export default function ProduksiJahitPage() {
  const { cards, loading } = useJahitCards();
  const { karyawanList } = useKaryawanJahit();
  const { lookup } = useLookupJahitCard();
  const { receive, receiving } = useReceiveCard();
  const unassignCard = useUnassignCard();
  const markCardDone = useMarkCardDone();
  const { markCardsDone, marking } = useMarkCardsDone();

  const [search, setSearch] = useState("");
  const [printTarget, setPrintTarget] = useState<JahitCard | null>(null);
  const [printGroupTarget, setPrintGroupTarget] = useState<JahitCard[] | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [receiveTarget, setReceiveTarget] = useState<JahitCard | null>(null);
  const [groupDoneTarget, setGroupDoneTarget] = useState<KodeGroup | null>(null);
  const [activeStatus, setActiveStatus] = useState(STATUS_COLUMNS[0]!.key);

  const groups = useMemo(() => groupByStatus(filterCards(cards, search)), [cards, search]);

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
      setReceiveTarget(card);
    } catch (err) {
      toast.error(friendlyError("mengambil data kartu", err));
    }
  }

  async function handleReceiveConfirm({
    cardId,
    karyawanId,
    karyawanNama,
    qty,
  }: {
    cardId: string;
    karyawanId: string;
    karyawanNama: string;
    qty: number;
  }) {
    try {
      await receive({
        cardId,
        karyawanId,
        karyawanNama,
        qty,
        kode: receiveTarget?.kode_produk as string,
        nama: receiveTarget?.nama_produk as string,
      });
      toast.success(`Kartu diterima dari ${karyawanNama}.`);
      setReceiveTarget(null);
    } catch (err) {
      toast.error(friendlyError("menerima jahitan", err));
    }
  }

  async function handleUnassign(card: JahitCard) {
    try {
      await unassignCard({ cardId: card.id, kode: card.kode_produk, nama: card.nama_produk });
    } catch (err) {
      toast.error(friendlyError("membatalkan terima jahitan", err));
    }
  }

  async function handleMarkDone(card: JahitCard) {
    try {
      await markCardDone({ cardId: card.id, kode: card.kode_produk, nama: card.nama_produk });
      toast.success(`${card.kode_produk} ditandai selesai.`);
    } catch (err) {
      toast.error(friendlyError("menandai selesai", err));
    }
  }

  async function handleGroupDone() {
    const group = groupDoneTarget;
    if (!group) return;
    try {
      await markCardsDone({
        cardIds: group.cards.map((c) => c.id),
        kode: group.kode,
        nama: group.nama,
      });
      toast.success(`${group.kode}: ${group.cards.length} kartu ditandai selesai.`);
      setGroupDoneTarget(null);
    } catch (err) {
      toast.error(friendlyError("menandai selesai", err));
    }
  }

  const cardHandlers = {
    onUnassign: handleUnassign,
    onMarkDone: handleMarkDone,
    onPrint: setPrintTarget,
    onReceive: setReceiveTarget,
  };

  return (
    <ProduksiLayout
      headerAction={
        <Button onClick={() => setScannerOpen(true)}>
          <ScanLine size={18} aria-hidden />
          Scan Kartu & Terima Jahitan
        </Button>
      }
    >
      <div>
        {!loading && cards.length > 0 && (
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode, nama, warna, penjahit..."
            className="w-full mb-4 h-11 bg-aurum-surface border-2 border-aurum-border px-4 text-base text-aurum-text focus:outline-none focus:border-aurum-accent transition font-body placeholder:text-aurum-text-muted/70"
          />
        )}

        {loading ? (
          <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>
        ) : cards.length === 0 ? (
          <p className="text-sm text-aurum-text-muted text-center py-8">
            Belum ada kartu Jahit. Kartu terbuat otomatis saat batch produksi baru dibuat.
          </p>
        ) : (
          <>
            <div className="flex md:hidden border-b border-aurum-border mb-3">
              {STATUS_COLUMNS.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveStatus(key)}
                  className={`flex-1 min-w-0 py-2.5 text-center font-body text-[10px] transition border-b-2 truncate ${
                    activeStatus === key
                      ? "border-aurum-accent text-aurum-accent"
                      : "border-transparent text-aurum-text-muted hover:text-aurum-text"
                  }`}
                >
                  {label}{" "}
                  <span className="text-aurum-text-muted/70">
                    ({(groups as Record<string, JahitCard[]>)[key]?.length ?? 0})
                  </span>
                </button>
              ))}
            </div>

            <div className="flex flex-col md:flex-row gap-3 items-start">
              {STATUS_COLUMNS.map(({ key, label }) => (
                <JahitColumn
                  key={key}
                  label={label}
                  cards={(groups as Record<string, JahitCard[]>)[key] ?? []}
                  active={activeStatus === key}
                  onPrintGroup={setPrintGroupTarget}
                  onMarkGroupDone={key === "belum_diterima" ? setGroupDoneTarget : undefined}
                  {...cardHandlers}
                />
              ))}
            </div>
          </>
        )}

        <JahitDoneSection onPrint={setPrintTarget} onPrintGroup={setPrintGroupTarget} />
      </div>

      {scannerOpen && (
        <ScanKartuModal onDetect={handleScanResult} onClose={() => setScannerOpen(false)} />
      )}

      {receiveTarget && (
        <ReceiveCardModal
          card={receiveTarget}
          karyawanList={karyawanList}
          receiving={receiving}
          onConfirm={handleReceiveConfirm}
          onClose={() => setReceiveTarget(null)}
        />
      )}

      {groupDoneTarget && (
        <ConfirmGroupDoneModal
          group={groupDoneTarget}
          busy={marking}
          onConfirm={handleGroupDone}
          onClose={() => setGroupDoneTarget(null)}
        />
      )}

      {printTarget && <PrintKartuModal card={printTarget} onClose={() => setPrintTarget(null)} />}

      {printGroupTarget && (
        <PrintKartuBatchModal cards={printGroupTarget} onClose={() => setPrintGroupTarget(null)} />
      )}
    </ProduksiLayout>
  );
}
