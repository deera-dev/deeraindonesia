import {
  Button,
  ChoiceChips,
  EmptyState,
  Modal,
  NumberStepper,
  OverflowMenu,
  PageHeader,
  RowList,
  StickyActions,
} from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { useProducts } from "@deera/shared/features/products/hooks";
import { useSearchDialog, useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast, useToastStore } from "@deera/shared/features/toast/hooks";
import type { Transfer } from "@deera/shared/features/transfers/schema";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import GroupChips from "../../../shared/components/GroupChips";
import PhotoLightbox from "../../../shared/components/PhotoLightbox";
import { NgorderPack } from "../../ngorder-pack";
import { useCreateTransfer, usePasarRestock, useTargetSeriQty } from "../hooks";
import {
  chosenPicks,
  getDefaultTargetMarket,
  MARKETS,
  marketLabel,
  RESTOCK_SORTS,
  type RestockSelection,
  type RestockSort,
  restockPicks,
  restockSortLabel,
  selectAll,
  sortRestockList,
  sumPicks,
  toggleColor,
  toggleProduct,
} from "../utils";
import ColorSheet from "./ColorSheet";
import IdleProducts from "./IdleProducts";
import RestockRow from "./RestockRow";

const TRANSFER_PAGE = "/stok/transfer";
const TOAST_MS = 10_000;
const NGORDER = "ngorder";
const PLACES = [
  ...MARKETS.map((m) => ({ value: m, label: marketLabel(m) })),
  { value: NGORDER, label: "Ngorder" },
];

export default function PasarRestockPage() {
  const [market, setMarket] = useState(() => getDefaultTargetMarket() ?? "cideng");
  const isNgorder = market === NGORDER;
  const { target, setTarget } = useTargetSeriQty(market);
  const { restockList, tidakBergerakList, loading } = usePasarRestock(
    isNgorder ? null : market,
    target,
  );
  const { products } = useProducts();
  const imageByKode = useMemo(
    () => Object.fromEntries((products ?? []).map((p) => [p.kode, p.image])),
    [products],
  );
  const createTransfer = useCreateTransfer();
  const navigate = useNavigate();
  const { setTarget: setSearchTarget } = useSearchDialog();
  const [selected, setSelected] = useState<RestockSelection>(new Map());
  const [submitting, setSubmitting] = useState(false);
  const [sortBy, setSortBy] = useState<RestockSort>("terbaru");
  const [colorKode, setColorKode] = useState<string | null>(null);
  const [editsTarget, setEditsTarget] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);

  const cards = useMemo(() => sortRestockList(restockList, sortBy), [restockList, sortBy]);
  const picks = [...selected.keys()].flatMap((kode) => {
    const card = restockList.find((c) => c.kode === kode);
    return card ? chosenPicks(card, selected) : [];
  });
  const kodeCount = new Set(picks.map((p) => p.kode)).size;
  const pickable = useMemo(() => restockList.flatMap(restockPicks).length, [restockList]);
  const hasAll = pickable > 0 && picks.length === pickable;
  const colorCard = restockList.find((c) => c.kode === colorKode);

  function handleMarketChange(m: string) {
    setMarket(m);
    setSelected(new Map());
  }

  useSearchTarget("/stok/pasar", ({ tab }) => {
    if (tab) handleMarketChange(tab);
  });

  function openTransfer(transfer: Transfer | undefined) {
    setSearchTarget({ page: TRANSFER_PAGE, tab: "pending", open: transfer?.id });
    navigate({ to: TRANSFER_PAGE });
  }

  async function handleBuatTransfer() {
    if (picks.length === 0) return;
    setSubmitting(true);
    try {
      const transfer = await createTransfer({
        fromLocation: "gudang",
        toLocation: market,
        items: picks,
        notes: `Restock pasar ${marketLabel(market)} (Persiapan Pasar)`,
      });
      useToastStore
        .getState()
        .push("success", `Transfer ${sumPicks(picks)} pcs dibuat, tinggal disetujui.`, {
          action: { label: "Buka transfer", onClick: () => openTransfer(transfer) },
          duration: TOAST_MS,
        });
      setSelected(new Map());
    } catch (err: unknown) {
      toast.error(friendlyError("membuat transfer", err));
    } finally {
      setSubmitting(false);
    }
  }

  const places = (
    <ChoiceChips
      label="Pasar"
      hideLabel
      options={PLACES}
      value={[market]}
      onToggle={handleMarketChange}
    />
  );

  if (isNgorder) {
    return (
      <main className="min-h-screen flex flex-col bg-aurum-bg text-aurum-text pb-20 md:pb-0 md:pl-64">
        <header className="sticky top-0 z-30 bg-aurum-bg">
          <PageHeader title="Persiapan Pasar" />
          <GroupChips />
        </header>
        <NgorderPack>{places}</NgorderPack>
        <BackToTop offsetPx={160} />
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col bg-aurum-bg text-aurum-text pb-20 md:pb-0 md:pl-64">
      <header className="sticky top-0 z-30 bg-aurum-bg">
        <PageHeader
          title="Persiapan Pasar"
          menu={
            <OverflowMenu
              items={[
                {
                  key: "target",
                  label: `Ubah target minimal (${target} per warna)`,
                  onClick: () => setEditsTarget(true),
                },
              ]}
            />
          }
        />
        <GroupChips />
      </header>

      <div className="flex-1 px-4 py-3 md:px-8 xl:px-10 2xl:px-12 space-y-3">
        {places}

        {loading ? (
          <p className="py-10 text-center font-body text-sm text-aurum-text-muted">Memuat...</p>
        ) : restockList.length === 0 ? (
          <EmptyState message={`Semua stok di ${marketLabel(market)} masih aman.`} />
        ) : (
          <section aria-label="Perlu dibawa" className="space-y-2">
            <div className="space-y-2 lg:space-y-0 lg:flex lg:flex-row-reverse lg:items-center lg:justify-end lg:gap-5">
              <p className="px-1 font-body text-sm font-bold text-aurum-text-muted">
                {restockList.length} produk perlu dibawa, target {target} per warna
              </p>
              <div className="flex items-center justify-between gap-2">
                <ChoiceChips
                  label="Urutan"
                  hideLabel
                  options={RESTOCK_SORTS.map((s) => ({ value: s, label: restockSortLabel(s) }))}
                  value={[sortBy]}
                  onToggle={setSortBy}
                />
                <button
                  type="button"
                  onClick={() => setSelected(hasAll ? new Map() : selectAll(restockList))}
                  disabled={pickable === 0}
                  className="shrink-0 min-h-11 px-1 font-body text-sm font-bold text-aurum-text underline underline-offset-4 disabled:opacity-40"
                >
                  {hasAll ? "Batal semua" : "Pilih semua"}
                </button>
              </div>
            </div>
            <RowList>
              {cards.map((card) => (
                <RestockRow
                  key={card.kode}
                  card={card}
                  image={imageByKode[card.kode]}
                  selected={selected}
                  onToggle={() => setSelected((prev) => toggleProduct(prev, card))}
                  onColors={() => setColorKode(card.kode)}
                />
              ))}
            </RowList>
          </section>
        )}

        {!loading &&
          (tidakBergerakList.length === 0 ? (
            <p className="py-4 text-center font-body text-sm text-aurum-text-muted">
              Semua produk di {marketLabel(market)} masih bergerak.
            </p>
          ) : (
            <IdleProducts cards={tidakBergerakList} imageByKode={imageByKode} onPhoto={setPhoto} />
          ))}
      </div>

      {!loading && restockList.length > 0 && (
        <StickyActions
          summary={picks.length > 0 ? `${kodeCount} produk` : "Belum ada pilihan"}
          total={picks.length > 0 ? `${sumPicks(picks)} pcs` : undefined}
        >
          <Button
            variant="highlight"
            onClick={handleBuatTransfer}
            disabled={picks.length === 0}
            loading={submitting}
          >
            Buat Transfer
          </Button>
        </StickyActions>
      )}

      <BackToTop offsetPx={160} />

      {colorCard && (
        <ColorSheet
          card={colorCard}
          image={imageByKode[colorCard.kode]}
          market={market}
          target={target}
          selected={selected}
          onToggle={(key) => setSelected((prev) => toggleColor(prev, colorCard, key))}
          onPhoto={setPhoto}
          onClose={() => setColorKode(null)}
        />
      )}

      <Modal
        open={editsTarget}
        compact
        closeOnBack
        title={`Target minimal ${marketLabel(market)}`}
        subtitle="Jumlah per warna yang harus ada di pasar"
        onClose={() => setEditsTarget(false)}
        footer={
          <Button className="flex-1" onClick={() => setEditsTarget(false)}>
            Selesai
          </Button>
        }
      >
        <div className="py-2 flex justify-center">
          <NumberStepper
            label={`target ${marketLabel(market)}`}
            min={1}
            value={target}
            onChange={(n) => setTarget(Math.max(1, n ?? 1))}
          />
        </div>
      </Modal>

      <PhotoLightbox
        images={photo ? [cldUrl(photo, { width: 1400 })] : []}
        index={photo ? 0 : null}
        onClose={() => setPhoto(null)}
        onNavigate={() => {}}
      />
    </main>
  );
}
