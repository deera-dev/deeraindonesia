import {
  Button,
  EmptyState,
  FilterBar,
  Fold,
  type TabItem,
  Tabs,
} from "@deera/shared/components/aurum";
import ScanKartuModal from "@deera/shared/components/ScanKartuModal";
import { useProducts } from "@deera/shared/features/products/hooks";
import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { ScanLine } from "lucide-react";
import { useMemo, useState } from "react";
import ProduksiLayout from "../../../shared/components/ProduksiLayout";
import {
  useAssignCards,
  useJahitCards,
  useKaryawanJahit,
  useLookupJahitCard,
  useMarkCardDone,
  useReceiveCard,
  useUnassignCard,
} from "../hooks";
import type { JahitCard, KaryawanJahit } from "../schema";
import { filterCards, groupByPenjahit, groupByStatus, parseJahitQr } from "../utils";
import BagikanModal from "./BagikanModal";
import CardActionSheet, { cardActions } from "./CardActionSheet";
import JahitDoneSection from "./JahitDoneSection";
import PenjahitGroupCard from "./PenjahitGroupCard";
import PrintKartuBatchModal from "./PrintKartuBatchModal";
import PrintKartuModal from "./PrintKartuModal";
import ReceiveCardModal from "./ReceiveCardModal";

type JahitTab = "semua" | "penjahit" | "setor" | "selesai";

export default function ProduksiJahitPage() {
  const { cards, loading } = useJahitCards();
  const { karyawanList } = useKaryawanJahit();
  const { products } = useProducts();
  const { lookup } = useLookupJahitCard();
  const { receive, receiving } = useReceiveCard();
  const { assign, assigning } = useAssignCards();
  const unassignCard = useUnassignCard();
  const markCardDone = useMarkCardDone();

  const [tab, setTab] = useState<JahitTab>("semua");
  const [search, setSearch] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [fromScan, setFromScan] = useState(false);
  const [actionCard, setActionCard] = useState<JahitCard | null>(null);
  const [receiveTarget, setReceiveTarget] = useState<JahitCard | null>(null);
  const [bagikanTarget, setBagikanTarget] = useState<JahitCard[] | null>(null);
  const [lastPenjahit, setLastPenjahit] = useState<string | null>(null);
  const [printTarget, setPrintTarget] = useState<JahitCard | null>(null);
  const [printGroupTarget, setPrintGroupTarget] = useState<JahitCard[] | null>(null);

  useSearchTarget("/produksi/jahit", ({ tab: nextTab, q, create }) => {
    if (create) setScannerOpen(true);
    if (!nextTab) return;
    setTab(nextTab as JahitTab);
    setSearch(q ?? "");
  });

  const photos = useMemo(
    () => new Map((products ?? []).map((p) => [p.kode, p.image ?? null])),
    [products],
  );
  const found = useMemo(() => filterCards(cards, search), [cards, search]);
  const status = useMemo(() => groupByStatus(found), [found]);
  const everyone = useMemo(() => groupByPenjahit(found), [found]);
  const diPenjahit = useMemo(() => groupByPenjahit(status.belum_diterima), [status]);
  const disetor = useMemo(() => groupByPenjahit(status.ready_finishing), [status]);

  const tabs: TabItem<JahitTab>[] = [
    { value: "semua", label: "Semua" },
    { value: "penjahit", label: "Di penjahit", count: status.belum_diterima.length },
    { value: "setor", label: "Disetor", count: status.ready_finishing.length },
    { value: "selesai", label: "Selesai" },
  ];

  const scanNext = () => {
    if (fromScan) setScannerOpen(true);
  };

  async function handleScanResult(text: string) {
    setScannerOpen(false);
    const cardId = parseJahitQr(text);
    if (!cardId) {
      toast.error("QR tidak dikenali, bukan kartu jahit.");
      return;
    }
    try {
      const card = await lookup(cardId);
      if (!card) return void toast.error("Kartu tidak ditemukan.");
      if (card.status === "done") return void toast.error("Kartu ini sudah selesai.");
      if (card.status === "ready_finishing") return void toast.error("Kartu ini sudah disetor.");
      setFromScan(true);
      if (card.karyawan_id) setReceiveTarget(card);
      else setBagikanTarget([card]);
    } catch (err) {
      toast.error(friendlyError("mengambil data kartu", err));
    }
  }

  async function handleBagikan({
    cardIds,
    karyawan,
  }: {
    cardIds: string[];
    karyawan: KaryawanJahit;
  }) {
    const first = bagikanTarget?.[0];
    try {
      await assign({
        cardIds,
        karyawanId: karyawan.id,
        karyawanNama: karyawan.nama,
        kode: first?.kode_produk ?? "",
      });
      setLastPenjahit(karyawan.id);
      toast.success(`${cardIds.length} kartu dibagikan ke ${karyawan.nama}`);
      setBagikanTarget(null);
      scanNext();
    } catch (err) {
      toast.error(friendlyError("membagikan kartu", err));
    }
  }

  async function handleLepas(card: JahitCard) {
    try {
      await assign({
        cardIds: [card.id],
        karyawanId: null,
        karyawanNama: null,
        kode: card.kode_produk,
      });
    } catch (err) {
      toast.error(friendlyError("mengubah kartu", err));
    }
  }

  async function handleReceive(p: {
    cardId: string;
    karyawanId: string;
    karyawanNama: string;
    qty: number;
  }) {
    try {
      await receive({
        ...p,
        kode: receiveTarget?.kode_produk as string,
      });
      toast.success(`Setoran ${p.karyawanNama} ${p.qty} pcs disimpan`);
      setReceiveTarget(null);
      scanNext();
    } catch (err) {
      toast.error(friendlyError("menyimpan setoran", err));
    }
  }

  async function handleBatalSetor(card: JahitCard) {
    try {
      await unassignCard({ cardId: card.id, kode: card.kode_produk });
    } catch (err) {
      toast.error(friendlyError("membatalkan setoran", err));
    }
  }

  async function handleSelesai(card: JahitCard) {
    try {
      await markCardDone({ cardId: card.id, kode: card.kode_produk });
      toast.success(`${card.kode_produk} ditandai selesai`);
    } catch (err) {
      toast.error(friendlyError("menandai selesai", err));
    }
  }

  const handlers = {
    onSetor: (c: JahitCard) => {
      setFromScan(false);
      setReceiveTarget(c);
    },
    onBagikan: (c: JahitCard) => {
      setFromScan(false);
      setBagikanTarget([c]);
    },
    onLepas: handleLepas,
    onBatalSetor: handleBatalSetor,
    onSelesai: handleSelesai,
    onPrint: setPrintTarget,
  };

  const groups = tab === "semua" ? everyone : tab === "penjahit" ? diPenjahit : disetor;

  function shareCards(list: JahitCard[]) {
    setFromScan(false);
    setBagikanTarget(list.filter((c) => c.status !== "ready_finishing"));
  }

  return (
    <ProduksiLayout
      headerAction={
        <Button onClick={() => setScannerOpen(true)}>
          <ScanLine size={18} aria-hidden />
          Scan
        </Button>
      }
    >
      <div className="-mx-4 -mt-2 mb-2">
        <Tabs tabs={tabs} value={tab} onChange={setTab} label="Status kartu jahit" />
      </div>
      <div className="pb-24 space-y-3">
        {tab === "selesai" ? (
          <JahitDoneSection embedded onPrint={setPrintTarget} onPrintGroup={setPrintGroupTarget} />
        ) : (
          <>
            {cards.length > 0 && (
              <FilterBar
                search={search}
                onSearch={setSearch}
                placeholder="Cari kode, warna, penjahit"
                words={cards.map((c) => c.kode_produk)}
              />
            )}
            {tab === "setor" && groups.length > 0 && (
              <p className="font-body text-xs text-aurum-text-muted px-1">
                Upah setoran ini dihitung di Gajian Finance, tim Jahit.
              </p>
            )}
            {loading ? (
              <p className="font-body text-sm text-aurum-text-muted text-center py-10">Memuat...</p>
            ) : groups.length === 0 ? (
              <EmptyState
                message={
                  tab === "setor"
                    ? "Belum ada setoran."
                    : "Belum ada kartu. Kartu terbuat otomatis saat batch produksi disimpan."
                }
              />
            ) : (
              <div className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-3 lg:items-start">
                {groups.map((g) => (
                  <PenjahitGroupCard
                    key={g.key}
                    group={g}
                    photos={photos}
                    onRow={setActionCard}
                    showStatus={tab === "semua"}
                    onBagikan={tab === "setor" ? undefined : shareCards}
                    onPrintAll={setPrintGroupTarget}
                  />
                ))}
              </div>
            )}
            {tab === "semua" && !loading && (
              <Fold title="Udah selesai" summary="Buka arsipnya">
                <JahitDoneSection
                  embedded
                  onPrint={setPrintTarget}
                  onPrintGroup={setPrintGroupTarget}
                />
              </Fold>
            )}
          </>
        )}
      </div>

      {scannerOpen && (
        <ScanKartuModal onDetect={handleScanResult} onClose={() => setScannerOpen(false)} />
      )}
      {actionCard && (
        <CardActionSheet
          card={actionCard}
          actions={cardActions(actionCard, handlers)}
          onClose={() => setActionCard(null)}
        />
      )}
      {bagikanTarget && (
        <BagikanModal
          cards={bagikanTarget}
          karyawanList={karyawanList}
          defaultKaryawanId={bagikanTarget[0]?.karyawan_id ?? lastPenjahit}
          busy={assigning}
          onConfirm={handleBagikan}
          onClose={() => setBagikanTarget(null)}
        />
      )}
      {receiveTarget && (
        <ReceiveCardModal
          card={receiveTarget}
          karyawanList={karyawanList}
          receiving={receiving}
          onConfirm={handleReceive}
          onClose={() => setReceiveTarget(null)}
        />
      )}
      {printTarget && <PrintKartuModal card={printTarget} onClose={() => setPrintTarget(null)} />}
      {printGroupTarget && (
        <PrintKartuBatchModal cards={printGroupTarget} onClose={() => setPrintGroupTarget(null)} />
      )}
    </ProduksiLayout>
  );
}
