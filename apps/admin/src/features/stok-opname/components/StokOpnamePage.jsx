import { useState, useMemo } from "react";
import { useProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import BackToTop from "@deera/shared/components/BackToTop";
import AdminBottomNav from "../../../shared/components/AdminBottomNav";
import AdminSidebar from "../../../shared/components/AdminSidebar";
import {
  sortRows,
  sortProductsTerbaru,
  LOCS,
  LOC_TABS,
  blockingOver,
  changedToFullRows,
  locLabelOf,
  dikerjakanKey,
  fillMissingStokRows,
  productLocTotal,
  productStatus,
  pendingWarnaPcs,
  bukuSummary,
  bukuCompare,
  buildOverflowChanges,
  applyOverflowPlan,
  isRiskyUncounted,
} from "../utils";
import {
  useStokWarnaAll,
  useJahitDikerjakan,
  useSaveStokOpname,
  usePlanOpnameOverflow,
  useCheckStokSemua,
  useStokOpnameSession,
  useBukuPotonganInfo,
} from "../hooks";
import GuideCard from "./GuideCard";
import ProductCountSheet from "./ProductCountSheet";
import OverflowConfirm from "./OverflowConfirm";
import AllLocCountSheet from "./AllLocCountSheet";
import JadwalTab from "./JadwalTab";
import RiwayatSelisihModal from "./RiwayatSelisihModal";
import { PindahStokLokasiModal } from "../../pindah-stok-lokasi";

const FILTERS = [
  ["semua", "Semua"],
  ["belum", "Belum"],
  ["sudah", "Sudah"],
  ["beda", "Beda buku"],
  ["beresiko", "⚠ Ada stok, belum dihitung"],
];

const STATUS_UI = {
  belum: ["Belum dihitung", "text-skin-text2 border-skin-bdr"],
  sudah: ["✓ Sudah dihitung", "text-emerald-600 border-emerald-500/50"],
};

export default function StokOpnamePage() {
  const { products, loading: prodLoading } = useProducts();
  const { stokRows, loading: stokLoading } = useStokWarnaAll();
  const { rows: dikerjakanRows } = useJahitDikerjakan();
  const buku = useBukuPotonganInfo();
  const saveStokOpname = useSaveStokOpname();
  const planOverflow = usePlanOpnameOverflow();
  const checkSemua = useCheckStokSemua();
  const [confirmAsk, setConfirmAsk] = useState(null);
  const { loc, counted, guideDismissed, setLoc, markCounted, resetCounted, dismissGuide, showGuide } =
    useStokOpnameSession();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("semua");
  const [openKode, setOpenKode] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showPindahStok, setShowPindahStok] = useState(false);
  const [view, setView] = useState("hitung");
  const [riwayatSelisih, setRiwayatSelisih] = useState(null);

  const locTotals = useMemo(() => {
    const t = { gudang: 0, cideng: 0, tegalgubug: 0, ngorder: 0 };
    for (const r of stokRows) for (const k of Object.keys(t)) t[k] += r[k] ?? 0;
    return { ...t, semua: t.gudang + t.cideng + t.tegalgubug + t.ngorder };
  }, [stokRows]);

  const stokByKode = useMemo(() => {
    const map = {};
    for (const row of stokRows) (map[row.kode] ??= []).push(row);
    for (const p of products ?? []) map[p.kode] = fillMissingStokRows(p, map[p.kode] ?? []);
    for (const kode of Object.keys(map)) map[kode] = sortRows(map[kode]);
    return map;
  }, [stokRows, products]);
  const allStokRows = useMemo(() => Object.values(stokByKode).flat(), [stokByKode]);

  const dikerjakanMap = useMemo(() => {
    const map = {};
    for (const r of dikerjakanRows) map[dikerjakanKey(r.kode, r.size)] = r.total_dikerjakan;
    return map;
  }, [dikerjakanRows]);

  const locCounted = (loc && counted[loc]) || {};
  const sorted = useMemo(() => sortProductsTerbaru(products ?? []), [products]);
  const q = search.trim().toLowerCase();
  const visible = sorted.filter((p) => {
    if (q && !p.kode.toLowerCase().includes(q) && !(p.nama ?? "").toLowerCase().includes(q)) return false;
    const st = productStatus(locCounted[p.kode]);
    if (filter === "beda") return bukuCompare(buku, p.kode, stokByKode[p.kode] ?? [])?.selisih;
    if (filter === "beresiko") return isRiskyUncounted(p.kode, locCounted, stokByKode[p.kode] ?? [], loc);
    return filter === "semua" || st === filter;
  });
  const doneCount = sorted.filter((p) => locCounted[p.kode]).length;
  // Produk yg sistem masih catat ada stok di lokasi ini tapi belum
  // disentuh sesi ini — kemungkinan besar fisiknya sudah hilang dan
  // terlewat krn admin cuma buka app utk barang yg kelihatan fisiknya.
  const riskyCount = useMemo(
    () => (loc ? sorted.filter((p) => isRiskyUncounted(p.kode, locCounted, stokByKode[p.kode] ?? [], loc)).length : 0),
    [sorted, locCounted, stokByKode, loc],
  );
  const loading = prodLoading || stokLoading;
  const showHitung = view === "hitung" || loc === "semua";

  const openProduct = openKode ? sorted.find((p) => p.kode === openKode) : null;
  const nextKode = openKode
    ? sorted.find((p) => p.kode !== openKode && !locCounted[p.kode] && visible.some((v) => v.kode === p.kode))?.kode
    : null;

  function previewOverflow(changed) {
    const changes = buildOverflowChanges(changed, allStokRows, loc);
    // Ngorder = stok tersendiri, sama seperti Gudang — tidak pernah
    // otomatis mengambil dari lokasi lain.
    if (loc === "gudang" || loc === "ngorder" || changes.length === 0) {
      return Promise.resolve({ overflow: false, sizes: [] });
    }
    return planOverflow({ kode: openKode, loc, changes });
  }

  // Stok Opname adalah kebenaran lapangan — TIDAK PERNAH diblokir oleh
  // perbandingan ke produksi/buku potongan (itu angka turunan, bisa saja
  // belum lengkap/salah input, sedangkan hasil hitung fisik admin adalah
  // sumber kebenaran). Kalau hasilnya "melebihi produksi", itu sinyal utk
  // admin cek data produksi/buku potongan — bukan alasan menolak simpan.
  async function handleSubmitSemua({ changed }) {
    try {
      if (Object.keys(changed).length > 0) {
        const chk = await checkSemua({ kode: openKode, rows: changedToFullRows(changed, allStokRows) });
        const over = blockingOver(chk?.over, changed, allStokRows);
        if (over.length > 0) {
          const o = over[0];
          toast.error(
            `Perhatian: ${o.size} stok ${o.total_after} + terjual ${o.sold} melebihi produksi ${o.produced} (lebih ${o.excess}). Tetap disimpan — cek data produksi/buku potongan.`,
          );
        }
        await saveStokOpname({ changed, stokRows: allStokRows, products });
      }
      await markCounted("semua", openKode, 0);
      toast.success(`${openKode} tersimpan (semua lokasi)`);
      setOpenKode(null);
    } catch (err) {
      toast.error("Gagal simpan: " + err.message);
    }
  }

  async function handleSubmit({ changed: changedInput, selisih, next }) {
    try {
      let changed = changedInput;
      const plan = await previewOverflow(changed);
      if (plan.overflow) {
        const take = plan.sizes.reduce((s, z) => s + Number(z.take_total || 0), 0);
        const ok = await new Promise((resolve) => setConfirmAsk({ take, resolve }));
        setConfirmAsk(null);
        if (!ok) return;
        changed = applyOverflowPlan(changed, plan, allStokRows, openKode);
        toast.success(`Stok gudang ${openKode} dikurangi ${take} pcs (melebihi produksi)`);
      }
      if ((loc === "gudang" || loc === "ngorder") && Object.keys(changed).length > 0) {
        const chk = await checkSemua({ kode: openKode, rows: changedToFullRows(changed, allStokRows) });
        const over = blockingOver(chk?.over, changed, allStokRows);
        if (over.length > 0) {
          const o = over[0];
          toast.error(
            `Perhatian: ${o.size} stok ${o.total_after} + terjual ${o.sold} melebihi produksi ${o.produced} (lebih ${o.excess}). Tetap disimpan — cek data produksi/buku potongan.`,
          );
        }
      }
      if (Object.keys(changed).length > 0) {
        await saveStokOpname({ changed, stokRows: allStokRows, products });
      }
      await markCounted(loc, openKode, selisih);
      toast.success(`${openKode} tersimpan${selisih ? ` (stok ${selisih > 0 ? "+" : ""}${selisih})` : ""}`);
      if (selisih) {
        setRiwayatSelisih({ kode: openKode, nama: openProduct?.nama ?? openKode, selisih });
      }
      setOpenKode(next && nextKode ? nextKode : null);
    } catch (err) {
      toast.error("Gagal simpan: " + err.message);
    }
  }

  return (
    <main className="min-h-screen bg-skin-page text-skin-text pb-20 md:pb-6 md:pl-64">
      <header className="sticky top-0 z-30 bg-skin-card border-b-2 border-skin-bdr shadow-sm">
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 md:px-8">
          <div className="min-w-0">
            <h1 className="font-headline text-skin-accent-text text-base leading-none">Stok Opname</h1>
            <p className="text-[11px] text-skin-text4 mt-0.5">
              {loc ? (
                <>
                  Menghitung <b>{locLabelOf(loc)}</b> · {doneCount}/{sorted.length} produk dihitung
                </>
              ) : (
                "Pilih lokasi yang akan dihitung"
              )}
            </p>
          </div>
          <div className="flex items-center gap-2.5 flex-shrink-0 flex-wrap justify-end">
            <button
              onClick={() => setShowPindahStok(true)}
              className="text-[11px] underline text-skin-text3 whitespace-nowrap"
            >
              Pindahkan Stok Lokasi
            </button>
            {loc && loc !== "semua" && (
              <button
                onClick={() => setView(view === "hitung" ? "jadwal" : "hitung")}
                className="text-[11px] underline text-skin-text3 whitespace-nowrap"
              >
                {view === "hitung" ? "Jadwal Cycle Count" : "← Kembali hitung"}
              </button>
            )}
            {guideDismissed && (
              <button onClick={showGuide} className="text-[11px] underline text-skin-text3">
                Cara pakai
              </button>
            )}
          </div>
        </div>

        <div
          className="border-t border-skin-bdr-lt px-4 py-1.5 flex gap-1.5 overflow-x-auto"
          role="group"
          aria-label="Lokasi"
        >
          {LOC_TABS.map((l) => (
            <button
              key={l.key}
              onClick={() => setLoc(l.key)}
              aria-pressed={loc === l.key}
              className={`flex-shrink-0 px-2.5 py-1.5 text-xs font-bold uppercase tracking-[0.04em] border-2 whitespace-nowrap transition ${
                loc === l.key
                  ? "bg-skin-accent border-skin-accent text-skin-on-accent"
                  : "border-skin-bdr text-skin-text3 hover:border-skin-accent"
              }`}
            >
              {l.label}
              <span
                className="ml-1.5 font-semibold normal-case tracking-normal tabular-nums opacity-80"
                data-testid={`total-${l.key}`}
              >
                {locTotals[l.key].toLocaleString("id-ID")} pcs
              </span>
            </button>
          ))}
        </div>

        {loc && (
          <div className="border-t border-skin-bdr-lt px-4 py-1.5 space-y-1.5">
            <div className="h-1 bg-skin-bdr-lt" aria-hidden>
              <div
                className="h-full bg-skin-accent transition-all"
                style={{ width: `${sorted.length ? (doneCount / sorted.length) * 100 : 0}%` }}
              />
            </div>
            {riskyCount > 0 && filter !== "beresiko" && (
              <button
                onClick={() => setFilter("beresiko")}
                className="w-full text-left px-2.5 py-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400 bg-amber-500/10 border border-amber-500/30 hover:bg-amber-500/20 transition"
              >
                ⚠ {riskyCount} produk tercatat masih ada stok di {locLabelOf(loc)} tapi belum dihitung
                sesi ini — kemungkinan fisiknya sudah tidak ada. Tap untuk cek.
              </button>
            )}
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode atau nama produk..."
              className="w-full md:max-w-md bg-skin-page border border-skin-bdr px-3 py-1.5 text-sm text-skin-text focus:outline-none focus:border-skin-accent placeholder:text-skin-text4"
            />
            <div className="flex items-center gap-2">
              <div className="flex gap-1.5 overflow-x-auto flex-1 min-w-0">
                {FILTERS.map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setFilter(key)}
                    className={`flex-shrink-0 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.04em] border whitespace-nowrap transition ${
                      filter === key
                        ? "bg-skin-accent border-skin-accent text-skin-on-accent"
                        : "border-skin-bdr text-skin-text3"
                    }`}
                  >
                    {label}
                    {key === "beresiko" && riskyCount > 0 ? ` (${riskyCount})` : ""}
                  </button>
                ))}
              </div>
              {doneCount > 0 &&
                (confirmReset ? (
                  <span className="text-[11px] text-skin-text2 flex items-center gap-1.5 flex-shrink-0 whitespace-nowrap">
                    Reset penanda {locLabelOf(loc)}?
                    <button
                      className="underline font-bold text-red-500"
                      onClick={async () => {
                        setConfirmReset(false);
                        try {
                          await resetCounted(loc);
                        } catch (err) {
                          toast.error("Gagal reset sesi: " + err.message);
                        }
                      }}
                    >
                      Ya
                    </button>
                    <button className="underline" onClick={() => setConfirmReset(false)}>
                      Batal
                    </button>
                  </span>
                ) : (
                  <button
                    onClick={() => setConfirmReset(true)}
                    className="flex-shrink-0 text-[11px] underline text-skin-text3 whitespace-nowrap"
                  >
                    Mulai sesi baru
                  </button>
                ))}
            </div>
          </div>
        )}
      </header>

      <div className="px-4 py-4 md:px-8 xl:px-10 2xl:px-12">
        {!guideDismissed && <GuideCard onDismiss={dismissGuide} />}

        {!loc && (
          <p className="text-center text-sm text-skin-text3 py-12">
            Pilih lokasi di atas dulu. Semua hitungan berlaku untuk satu lokasi saja, jadi tidak ada risiko salah
            kolom.
          </p>
        )}

        {loc && loc !== "semua" && view === "jadwal" && (
          <JadwalTab products={sorted} loc={loc} onPilihKode={(kode) => { setOpenKode(kode); setView("hitung"); }} />
        )}

        {loc && showHitung && loading && <p className="text-center text-sm text-skin-text3 py-12">Memuat data...</p>}
        {loc && showHitung && !loading && visible.length === 0 && (
          <p className="text-center text-sm text-skin-text4 py-12">
            {q ? `Tidak ada produk "${search}"` : "Tidak ada produk di filter ini"}
          </p>
        )}

        {loc && showHitung && !loading && (
          <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3">
            {visible.map((p) => {
              const rows = stokByKode[p.kode] ?? [];
              const c = locCounted[p.kode];
              const st = productStatus(c);
              const pend = pendingWarnaPcs(rows, loc);
              const berisiko = isRiskyUncounted(p.kode, locCounted, rows, loc);
              const buk = bukuCompare(buku, p.kode, rows);
              return (
                <li key={p.kode}>
                  <button
                    onClick={() => setOpenKode(p.kode)}
                    className={`w-full h-full flex flex-col overflow-hidden bg-skin-card border-2 text-left transition ${
                      berisiko
                        ? "border-amber-500/60 hover:border-amber-500"
                        : "border-skin-bdr hover:border-skin-accent"
                    }`}
                  >
                    <div className="relative aspect-square bg-skin-raised overflow-hidden">
                      {p.image ? (
                        <img
                          src={cldUrl(p.image, { width: 320 })}
                          alt={p.kode}
                          loading="lazy"
                          className="object-cover w-full h-full"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-skin-text4 text-3xl">—</div>
                      )}
                      <span
                        className={`absolute top-1.5 left-1.5 px-2 py-0.5 text-[11px] font-semibold shadow ${STATUS_UI[st][1]} bg-skin-card/90`}
                      >
                        {STATUS_UI[st][0]}
                      </span>
                      {berisiko && (
                        <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center text-sm font-bold shadow">
                          ⚠
                        </span>
                      )}
                    </div>
                    <div className="p-2.5 flex-1 flex flex-col gap-1">
                      <p className="font-mono text-base font-bold text-skin-text leading-tight">{p.kode}</p>
                      <p className="text-xs text-skin-text3 truncate">{p.nama}</p>
                      <p className="text-sm font-bold tabular-nums text-skin-text">
                        stok {productLocTotal(rows, loc)} pcs
                      </p>
                      {bukuSummary(buku, p.kode) && (
                        <p className="text-[11px] text-skin-text3">
                          📒 Buku potongan: seharusnya {bukuSummary(buku, p.kode).seharusnya} pcs
                        </p>
                      )}
                      {buk && (
                        <p
                          className={`text-[11px] font-semibold ${
                            buk.selisih === 0 ? "text-emerald-600" : "text-amber-600"
                          }`}
                        >
                          {buk.selisih === 0 ? "✓ cocok buku" : `⚠ beda buku ${buk.selisih > 0 ? "+" : ""}${buk.selisih}`}
                        </p>
                      )}
                      {pend > 0 && (
                        <p className="text-[11px] text-red-500 font-bold">⚠ {pend} pcs belum masukin warna</p>
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {openProduct && loc === "semua" && (
        <AllLocCountSheet
          key={`${openProduct.kode}-semua`}
          product={openProduct}
          rows={stokByKode[openProduct.kode] ?? []}
          onClose={() => setOpenKode(null)}
          onCheck={(rows) => checkSemua({ kode: openKode, rows })}
          onSubmit={handleSubmitSemua}
        />
      )}
      {openProduct && loc && loc !== "semua" && (
        <ProductCountSheet
          key={`${openProduct.kode}-${loc}`}
          product={openProduct}
          rows={stokByKode[openProduct.kode] ?? []}
          loc={loc}
          dikerjakanMap={dikerjakanMap}
          buku={buku}
          hasNext={!!nextKode}
          onClose={() => setOpenKode(null)}
          onSubmit={handleSubmit}
          onPreviewOverflow={previewOverflow}
        />
      )}
      {showPindahStok && (
        <PindahStokLokasiModal onClose={() => setShowPindahStok(false)} onDone={() => setShowPindahStok(false)} />
      )}
      <AdminSidebar />
      <AdminBottomNav />
      {confirmAsk && (
        <OverflowConfirm
          kode={openKode}
          take={confirmAsk.take}
          onConfirm={() => confirmAsk.resolve(true)}
          onCancel={() => confirmAsk.resolve(false)}
        />
      )}
      {riwayatSelisih && (
        <RiwayatSelisihModal
          kode={riwayatSelisih.kode}
          nama={riwayatSelisih.nama}
          selisih={riwayatSelisih.selisih}
          onClose={() => setRiwayatSelisih(null)}
        />
      )}

      <BackToTop />
    </main>
  );
}
