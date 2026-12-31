import {
  ConfirmDialog,
  EmptyState,
  GroupLabel,
  OverflowMenu,
  PageHeader,
  RowList,
} from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import type { Product } from "@deera/shared/features/products/schema";
import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import GroupChips from "../../../shared/components/GroupChips";
import { PindahStokLokasiModal } from "../../pindah-stok-lokasi";
import { useStokOpnameSession } from "../hooks";
import type { LocKey } from "../schema";
import { useCountList } from "../useCountList";
import { useOpnameSubmit } from "../useOpnameSubmit";
import { type CountFilter, locLabelOf, settledByCount } from "../utils";
import AllLocCountSheet from "./AllLocCountSheet";
import CountRow from "./CountRow";
import CountToolbar from "./CountToolbar";
import LocationSheet, { LocationList } from "./LocationSheet";
import OverflowConfirm from "./OverflowConfirm";
import ProductCountSheet from "./ProductCountSheet";
import RiwayatSelisihModal from "./RiwayatSelisihModal";

const EMPTY_MESSAGE: Record<CountFilter, string> = {
  belum: "Semua kode di sini sudah dihitung.",
  beda: "Semua kode cocok dengan buku potongan.",
  tempo: "Tidak ada kode yang jatuh tempo dihitung ulang di lokasi ini.",
  sudah: "Belum ada yang dihitung.",
  semua: "Belum ada produk.",
};

export default function StokOpnamePage() {
  const navigate = useNavigate();
  const { loc, counted, setLoc, markCounted, resetCounted } = useStokOpnameSession();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<CountFilter>("semua");
  const [openKode, setOpenKode] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"reset" | "pindah" | "lokasi" | null>(null);
  const [history, setHistory] = useState<{ kode: string; selisih: number } | null>(null);

  useSearchTarget("/stok/hitung", ({ tab, open }) => {
    if (tab === "pindah") setDialog("pindah");
    if (tab !== "jadwal") return;
    if (open) setLoc(open);
    else if (!loc || loc === "semua") setLoc("gudang");
    setFilter("tempo");
  });

  const list = useCountList({ loc, counted, filter, search, openKode });
  const { ordered, withStock, empty, openProduct, nextKode, rowsOf, locTotals } = list;
  const isSplit = filter === "belum" && withStock.length > 0 && empty.length > 0;
  const q = search.trim();

  const submit = useOpnameSubmit({
    loc,
    kode: openKode,
    stokRows: list.allStokRows,
    markCounted,
    onHistory: setHistory,
  });

  function pickLocation(next: string) {
    setLoc(next);
    setDialog(null);
    if (next === "semua" && filter === "tempo") setFilter("semua");
  }

  async function startOver() {
    setDialog(null);
    try {
      await resetCounted(loc as string);
    } catch (err) {
      toast.error(friendlyError("mengulang sesi hitung", err));
    }
  }

  const renderRows = (rows: Product[]) => (
    <RowList>
      {rows.map((p) => (
        <CountRow
          key={p.kode}
          product={p}
          rows={rowsOf(p.kode)}
          loc={loc as string}
          buku={list.buku}
          unchecked={Object.values(list.uncheckedOf(p.kode)).reduce((s, n) => s + n, 0)}
          due={filter === "tempo" ? list.due.get(p.kode) : undefined}
          done={filter !== "tempo" && !!list.locCounted[p.kode]}
          busy={submit.matching.includes(p.kode)}
          onOpen={() => setOpenKode(p.kode)}
          onMatch={
            loc === "semua"
              ? undefined
              : () =>
                  submit.confirmMatch(
                    p.kode,
                    settledByCount(rowsOf(p.kode), list.uncheckedOf(p.kode), [], null),
                  )
          }
        />
      ))}
    </RowList>
  );

  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <PageHeader
        title="Hitung Stok"
        menu={
          <OverflowMenu
            items={[
              ...(loc && list.counts.sudah > 0
                ? [
                    {
                      key: "reset",
                      label: "Mulai sesi baru",
                      onClick: () => setDialog("reset"),
                    },
                  ]
                : []),
              {
                key: "cocokkan",
                label: "Cocokkan stok semua produk",
                onClick: () => navigate({ to: "/stok/cocokkan/massal" }),
              },
              {
                key: "pindah",
                label: "Pindahkan stok lokasi",
                onClick: () => setDialog("pindah"),
              },
            ]}
          />
        }
      />
      <GroupChips />

      {!loc ? (
        <section className="px-4 py-4 md:px-8 max-w-xl space-y-3 lg:max-w-none">
          <h2 className="font-body text-base font-extrabold">Hitung di mana?</h2>
          <LocationList inRow value={null} totals={locTotals} onPick={pickLocation} />
        </section>
      ) : (
        <>
          <CountToolbar
            loc={loc}
            total={list.total}
            counts={list.counts}
            search={search}
            words={list.words}
            onSearch={setSearch}
            filter={filter}
            onFilter={setFilter}
            onLocation={() => setDialog("lokasi")}
          />
          <div className="px-4 py-2 md:px-8 xl:px-10 2xl:px-12">
            {list.loading ? (
              <p className="py-10 text-center font-body text-sm text-aurum-text-muted">
                Memuat data...
              </p>
            ) : ordered.length === 0 ? (
              <EmptyState
                message={
                  q && list.foundAny
                    ? `"${search}" ada, tapi bukan di pilihan ini.`
                    : q
                      ? `Tidak ada produk "${search}"`
                      : EMPTY_MESSAGE[filter]
                }
                action={
                  q && list.foundAny
                    ? { label: "Cari di semua kode", onClick: () => setFilter("semua") }
                    : undefined
                }
              />
            ) : isSplit ? (
              <>
                <GroupLabel aside={withStock.length}>Masih ada stok di catatan</GroupLabel>
                {renderRows(withStock)}
                <GroupLabel aside={empty.length}>Kosong di catatan</GroupLabel>
                {renderRows(empty)}
              </>
            ) : (
              renderRows(ordered)
            )}
          </div>
        </>
      )}

      {openProduct && loc === "semua" && (
        <AllLocCountSheet
          key={`${openProduct.kode}-semua`}
          product={openProduct}
          rows={rowsOf(openProduct.kode)}
          unchecked={list.uncheckedOf(openProduct.kode)}
          onClose={() => setOpenKode(null)}
          onCheck={(rows) => submit.checkSemua({ kode: openProduct.kode, rows })}
          onSubmit={async ({ changed, checked }) => {
            if (await submit.submitAllLocations(changed, checked)) setOpenKode(null);
          }}
        />
      )}
      {openProduct && loc && loc !== "semua" && (
        <ProductCountSheet
          key={`${openProduct.kode}-${loc}`}
          product={openProduct}
          rows={rowsOf(openProduct.kode)}
          loc={loc as LocKey}
          dikerjakanMap={list.dikerjakanMap}
          buku={list.buku}
          unchecked={list.uncheckedOf(openProduct.kode)}
          hasNext={!!nextKode}
          onClose={() => setOpenKode(null)}
          onSubmit={async ({ changed, selisih, checked, next }) => {
            if (await submit.submitCount(changed, selisih, checked))
              setOpenKode(next ? nextKode : null);
          }}
          onPreviewOverflow={submit.previewOverflow}
        />
      )}
      {dialog === "lokasi" && (
        <LocationSheet
          value={loc}
          totals={locTotals}
          onPick={pickLocation}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "pindah" && (
        <PindahStokLokasiModal onClose={() => setDialog(null)} onDone={() => setDialog(null)} />
      )}
      <ConfirmDialog
        open={dialog === "reset"}
        title="Mulai sesi baru?"
        message={`Tanda sudah dihitung di ${locLabelOf(loc ?? "")} dihapus. Stok tidak berubah.`}
        confirmLabel="Ya, mulai baru"
        onConfirm={startOver}
        onCancel={() => setDialog(null)}
      />
      {submit.confirmAsk && (
        <OverflowConfirm
          kode={openKode as string}
          take={submit.confirmAsk.take}
          onConfirm={() => submit.confirmAsk?.resolve(true)}
          onCancel={() => submit.confirmAsk?.resolve(false)}
        />
      )}
      {history && <RiwayatSelisihModal {...history} onClose={() => setHistory(null)} />}

      <BackToTop />
    </main>
  );
}
