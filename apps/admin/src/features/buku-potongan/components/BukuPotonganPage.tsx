import {
  Button,
  FilterBar,
  InfoTip,
  OneLineChips,
  RowList,
  StickyActions,
} from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { useProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useMemo, useState } from "react";
import CocokkanStokHeader from "../../../shared/components/CocokkanStokHeader";
import { useSaveExpectedStok } from "../hooks";
import type { ExpectedStokRow } from "../schema";
import { useBukuList } from "../useBukuList";
import { bukuLines, rowKey } from "../utils";
import BukuTable from "./BukuTable";
import ProductBukuCard from "./ProductBukuCard";

type View = "semua" | "selisih";
const empty = "py-14 text-center font-body text-base text-aurum-text-muted";

export default function BukuPotonganPage() {
  const { products, loading: prodLoading } = useProducts();
  const { maps, rowsByKode, tableError, loading: dataLoading, reload } = useBukuList();
  const { saveExpectedStok, saving } = useSaveExpectedStok();
  const [changed, setChanged] = useState<Record<string, number>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [search, setSearch] = useState("");
  const [view, setView] = useState<View>("semua");

  const asTable = useWideScreen(TABLE_WIDTH);
  const toggle = (kode: string) => setExpanded((prev) => ({ ...prev, [kode]: !prev[kode] }));

  function handleChangeExpected(kode: string, size: string, warna: string, val: string) {
    const k = rowKey(kode, size, warna);
    const numVal = Math.max(0, Number.parseInt(val, 10) || 0);
    const original = maps.expected[k] ?? 0;
    setChanged((prev) => {
      const n = { ...prev };
      if (numVal === original) delete n[k];
      else n[k] = numVal;
      return n;
    });
  }

  async function handleSave() {
    const keys = Object.keys(changed);
    if (keys.length === 0) return;
    try {
      const upsertRows: ExpectedStokRow[] = keys.map((k) => {
        const [kode, size, warna] = k.split("__");
        return { kode: kode!, size: size!, warna: warna || "_", expected_qty: changed[k]! };
      });
      await saveExpectedStok(upsertRows);
      toast.success(`${keys.length} baris target produksi tersimpan.`);
      setChanged({});
      reload();
    } catch (err: unknown) {
      toast.error(friendlyError("menyimpan target produksi", err));
    }
  }

  const items = useMemo(
    () =>
      (products ?? []).map((product) => {
        const lines = bukuLines(rowsByKode[product.kode] ?? [], maps, changed);
        // A row being typed in stays on screen, also once it matches.
        return { product, lines, beda: lines.some((l) => l.selisih !== 0 || l.changed) };
      }),
    [products, rowsByKode, maps, changed],
  );
  const q = search.trim().toLowerCase();
  const shown = items.filter(
    ({ product: p, beda }) =>
      (view === "semua" || beda) &&
      (!q || p.kode.toLowerCase().includes(q) || (p.bahan ?? "").toLowerCase().includes(q)),
  );

  const loading = prodLoading || dataLoading;
  const changedCount = Object.keys(changed).length;
  const allOpen = shown.length > 0 && shown.every(({ product }) => expanded[product.kode]);

  return (
    <main className="min-h-screen flex flex-col bg-aurum-bg text-aurum-text pb-20 md:pb-0 md:pl-64">
      <header className="sticky top-0 z-30 bg-aurum-bg">
        <CocokkanStokHeader active="target" />
      </header>

      <div className="flex-1 px-4 pt-3 pb-4 md:px-8 xl:px-10 2xl:px-12">
        {tableError && (
          <div className="mb-3 p-4 rounded-[22px] bg-aurum-warning-soft font-body text-base text-aurum-warning">
            <p className="font-bold">Data target produksi belum bisa dimuat.</p>
            <p>Hubungi admin untuk memeriksa tabel target produksi di database.</p>
          </div>
        )}
        <FilterBar
          search={search}
          onSearch={setSearch}
          placeholder="Cari kode atau bahan"
          words={[...(products ?? []).map((p) => p.kode), ...(products ?? []).map((p) => p.bahan)]}
        >
          <OneLineChips<View>
            mode="pressed"
            label="Tampilkan"
            value={view}
            onChange={setView}
            items={[
              { value: "semua", label: "Semua" },
              {
                value: "selisih",
                label: "Ada selisih",
                count: loading ? undefined : items.filter((i) => i.beda).length,
              },
            ]}
          />
        </FilterBar>
        <div className="flex items-center justify-between gap-3 font-body text-sm font-semibold text-aurum-text-muted">
          <span className="inline-flex items-center gap-2">
            {loading ? "" : `${shown.length} produk`}
            <InfoTip
              label="Arti selisih"
              text="Selisih = (Sisa Stok + Dikirim + Terjual + Reject) − Target Produksi. Plus berarti lebih dari target, minus berarti kurang. Terjual sudah dikurangi retur. Dikirim itu keep yang sudah dikirim tapi belum dibayar. Reject dari finishing di Gajian."
            />
          </span>
          {shown.length > 0 && !loading && (
            <button
              type="button"
              onClick={() =>
                setExpanded(
                  allOpen
                    ? {}
                    : Object.fromEntries(shown.map(({ product }) => [product.kode, true])),
                )
              }
              className="min-h-11 font-bold text-aurum-text underline underline-offset-4"
            >
              {allOpen ? "Tutup semua" : "Buka semua"}
            </button>
          )}
        </div>

        {loading && <p className={empty}>Memuat data...</p>}
        {!loading && shown.length === 0 && (
          <p className={empty}>
            {q
              ? `Tidak ada produk "${search}"`
              : view === "selisih"
                ? "Semua sudah cocok, tidak ada selisih"
                : "Belum ada produk"}
          </p>
        )}
        {!loading && asTable && shown.length > 0 && (
          <BukuTable
            items={shown}
            expanded={expanded}
            onToggle={toggle}
            onChangeExpected={handleChangeExpected}
          />
        )}
        {!loading && !asTable && (
          <RowList>
            {shown.map(({ product, lines }) => (
              <ProductBukuCard
                key={product.kode}
                product={product}
                lines={lines}
                isOpen={!!expanded[product.kode]}
                onToggle={toggle}
                onChangeExpected={handleChangeExpected}
              />
            ))}
          </RowList>
        )}
      </div>

      {changedCount > 0 && (
        <StickyActions summary="Belum disimpan" total={`${changedCount} target diubah`}>
          <Button variant="highlight" onClick={handleSave} loading={saving}>
            Simpan
          </Button>
        </StickyActions>
      )}
      <BackToTop offsetPx={changedCount > 0 ? 160 : undefined} />
    </main>
  );
}
