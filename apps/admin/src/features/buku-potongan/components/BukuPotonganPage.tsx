import { Button } from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { useProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useMemo, useState } from "react";
import AdminBottomNav from "../../../shared/components/AdminBottomNav";
import AdminSidebar from "../../../shared/components/AdminSidebar";
import CocokkanStokHeader from "../../../shared/components/CocokkanStokHeader";
import { useBukuPotonganData, useSaveExpectedStok } from "../hooks";
import type { ExpectedStokRow } from "../schema";
import { flattenVariantMap, rowKey, sortRows } from "../utils";
import ProductBukuCard, { type BukuRow } from "./ProductBukuCard";

export default function BukuPotonganPage() {
  const { products, loading: prodLoading } = useProducts();
  const {
    stokRows,
    expectedRows,
    soldMap,
    dikirimMap,
    tableError,
    loading: dataLoading,
    reload,
  } = useBukuPotonganData();
  const { saveExpectedStok, saving } = useSaveExpectedStok();
  const [changed, setChanged] = useState<Record<string, number>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [search, setSearch] = useState("");
  const [onlySelisih, setOnlySelisih] = useState(false);

  const actualMap = useMemo(() => {
    const m: Record<string, number> = {};
    for (const row of stokRows) {
      const w = row.warna ?? "_";
      const k = `${row.kode}__${row.size}__${w}`;
      m[k] = (m[k] ?? 0) + (row.gudang ?? 0) + (row.cideng ?? 0) + (row.tegalgubug ?? 0);
    }
    return m;
  }, [stokRows]);

  const soldTotalMap = useMemo(() => flattenVariantMap(soldMap), [soldMap]);
  const dikirimTotalMap = useMemo(() => flattenVariantMap(dikirimMap), [dikirimMap]);

  const expectedMap = useMemo(() => {
    const m: Record<string, number> = {};
    for (const row of expectedRows) {
      m[`${row.kode}__${row.size}__${row.warna ?? "_"}`] = row.expected_qty ?? 0;
    }
    return m;
  }, [expectedRows]);

  const rowsByKode = useMemo(() => {
    const map: Record<string, Map<string, BukuRow>> = {};
    for (const row of stokRows) {
      const w = row.warna ?? "_";
      const k = `${row.kode}__${row.size}__${w}`;
      if (!map[row.kode]) map[row.kode] = new Map();
      map[row.kode]!.set(k, { kode: row.kode, size: row.size, warna: w });
    }
    for (const row of expectedRows) {
      const w = row.warna ?? "_";
      const k = `${row.kode}__${row.size}__${w}`;
      if (!map[row.kode]) map[row.kode] = new Map();
      if (!map[row.kode]!.has(k))
        map[row.kode]!.set(k, { kode: row.kode, size: row.size, warna: w });
    }
    const result: Record<string, BukuRow[]> = {};
    for (const [kode, rowMap] of Object.entries(map)) {
      result[kode] = sortRows([...rowMap.values()]);
    }
    return result;
  }, [stokRows, expectedRows]);

  function handleChangeExpected(kode: string, size: string, warna: string, val: string) {
    const k = rowKey(kode, size, warna);
    const numVal = Math.max(0, Number.parseInt(val, 10) || 0);
    const original = expectedMap[k] ?? 0;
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

  function expandAll() {
    const m: Record<string, boolean> = {};
    for (const p of products ?? []) m[p.kode] = true;
    setExpanded(m);
  }
  function collapseAll() {
    setExpanded({});
  }
  function toggleProduct(kode: string) {
    setExpanded((prev) => ({ ...prev, [kode]: !prev[kode] }));
  }

  const changedCount = Object.keys(changed).length;
  const q = search.trim().toLowerCase();

  const filteredProducts = useMemo(() => {
    return (products ?? []).filter((p) => {
      if (q && !p.kode.toLowerCase().includes(q) && !(p.nama ?? "").toLowerCase().includes(q))
        return false;
      if (onlySelisih) {
        const rows = rowsByKode[p.kode] ?? [];
        return rows.some((r) => {
          const k = rowKey(r.kode, r.size, r.warna);
          const exp = changed[k] ?? expectedMap[k] ?? 0;
          const act = actualMap[k] ?? 0;
          const sold = soldTotalMap[k] ?? 0;
          const dikirim = dikirimTotalMap[k] ?? 0;
          return exp !== act + dikirim + sold;
        });
      }
      return true;
    });
  }, [
    products,
    q,
    onlySelisih,
    changed,
    expectedMap,
    actualMap,
    soldTotalMap,
    dikirimTotalMap,
    rowsByKode,
  ]);

  const loading = prodLoading || dataLoading;

  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <header className="sticky top-0 z-30 bg-aurum-surface border-b-2 border-aurum-border shadow-sm">
        <CocokkanStokHeader
          active="target"
          action={
            <Button onClick={handleSave} disabled={changedCount === 0} loading={saving}>
              {changedCount > 0 ? `Simpan (${changedCount})` : "Simpan"}
            </Button>
          }
        />
        {changedCount > 0 && (
          <p className="px-4 pt-2 text-xs text-aurum-warning font-medium">
            {changedCount} baris diubah, belum disimpan
          </p>
        )}

        <div className="border-t border-aurum-border px-4 py-2 flex items-center gap-2 flex-wrap">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari kode atau nama produk..."
            className="flex-1 min-w-[160px] bg-aurum-bg border border-aurum-border px-3 py-2 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition placeholder:text-aurum-text-muted/70"
          />
          <button
            onClick={() => setOnlySelisih((v) => !v)}
            className={`px-3 py-2 text-xs font-semibold transition border flex-shrink-0 ${
              onlySelisih
                ? "bg-aurum-danger text-white border-aurum-danger"
                : "border-aurum-border text-aurum-text-muted hover:border-aurum-danger hover:text-aurum-danger"
            }`}
          >
            Hanya Selisih
          </button>
          <button
            onClick={expandAll}
            className="px-3 py-2 text-xs font-semibold transition border border-aurum-border text-aurum-text-muted hover:text-aurum-text hover:border-aurum-text flex-shrink-0"
          >
            Buka Semua
          </button>
          <button
            onClick={collapseAll}
            className="px-3 py-2 text-xs font-semibold transition border border-aurum-border text-aurum-text-muted hover:text-aurum-text hover:border-aurum-text flex-shrink-0"
          >
            Tutup Semua
          </button>
        </div>
      </header>

      {tableError && (
        <div className="mx-4 mt-4 md:mx-8 xl:mx-10 2xl:mx-12 px-4 py-3 bg-aurum-warning-soft border border-aurum-warning/30 text-sm text-aurum-warning leading-relaxed">
          <p className="font-semibold mb-1">Data target produksi belum bisa dimuat.</p>
          <p>Hubungi admin untuk memeriksa tabel target produksi di database.</p>
        </div>
      )}

      {!loading && !tableError && (
        <div className="px-4 pt-3 pb-1 md:px-8 xl:px-10 2xl:px-12 flex flex-wrap gap-4 text-xs text-aurum-text-muted">
          <span>
            <span className="text-aurum-success font-bold">✓</span> = sesuai
          </span>
          <span>
            <span className="text-aurum-warning font-bold">+n</span> = lebih dari target
          </span>
          <span>
            <span className="text-aurum-danger font-bold">−n</span> = kurang dari target
          </span>
          <span className="text-aurum-text-muted/70 w-full">
            Selisih = (Sisa Stok + Dikirim + Terjual) − Target Produksi. Terjual sudah dikurangi
            retur. Dikirim = keep yang sudah dikirim, belum dibayar.
          </span>
        </div>
      )}

      <div className="px-4 py-4 md:px-8 xl:px-10 2xl:px-12">
        {loading && (
          <p className="text-center text-sm text-aurum-text-muted py-12">Memuat data...</p>
        )}
        {!loading && filteredProducts.length === 0 && (
          <p className="text-center text-sm text-aurum-text-muted/70 py-16">
            {onlySelisih
              ? "Tidak ada selisih ditemukan"
              : q
                ? `Tidak ada produk "${search}"`
                : "Belum ada produk"}
          </p>
        )}
        <div className="space-y-2 lg:space-y-0 lg:grid lg:grid-cols-2 2xl:grid-cols-3 lg:gap-3 lg:items-start">
          {!loading &&
            filteredProducts.map((product) => (
              <div key={product.kode}>
                <ProductBukuCard
                  product={product}
                  rows={rowsByKode[product.kode] ?? []}
                  isOpen={!!expanded[product.kode]}
                  onToggle={toggleProduct}
                  changed={changed}
                  expectedMap={expectedMap}
                  actualMap={actualMap}
                  soldMap={soldTotalMap}
                  dikirimMap={dikirimTotalMap}
                  onChangeExpected={handleChangeExpected}
                />
              </div>
            ))}
        </div>
      </div>

      <AdminSidebar />
      <AdminBottomNav />
      <BackToTop />
    </main>
  );
}
