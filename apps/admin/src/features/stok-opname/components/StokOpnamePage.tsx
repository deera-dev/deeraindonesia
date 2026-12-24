import BackToTop from "@deera/shared/components/BackToTop";
import { useProducts } from "@deera/shared/features/products/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import AdminBottomNav from "../../../shared/components/AdminBottomNav";
import AdminSidebar from "../../../shared/components/AdminSidebar";
import { PindahStokLokasiModal } from "../../pindah-stok-lokasi";
import {
  useBukuPotonganInfo,
  useCheckStokSemua,
  useJahitDikerjakan,
  usePlanOpnameOverflow,
  useSaveStokOpname,
  useStokOpnameSession,
  useStokWarnaAll,
} from "../hooks";
import type { ChangedMap, LocKey } from "../schema";
import {
  applyOverflowPlan,
  blockingOver,
  buildOverflowChanges,
  bukuCompare,
  bukuSummary,
  changedToFullRows,
  dikerjakanKey,
  fillMissingStokRows,
  isRiskyUncounted,
  LOC_TABS,
  locLabelOf,
  pendingWarnaPcs,
  productLocTotal,
  productStatus,
  sortProductsTerbaru,
  sortRows,
} from "../utils";
import AllLocCountSheet from "./AllLocCountSheet";
import GuideCard from "./GuideCard";
import JadwalTab from "./JadwalTab";
import OverflowConfirm from "./OverflowConfirm";
import ProductCountSheet from "./ProductCountSheet";
import RiwayatSelisihModal from "./RiwayatSelisihModal";

const FILTERS: Array<[string, string]> = [
  ["semua", "Semua"],
  ["belum", "Belum"],
  ["sudah", "Sudah"],
  ["beda", "Beda buku"],
  ["beresiko", "⚠ Ada stok, belum dihitung"],
];

const STATUS_UI: Record<"belum" | "sudah", [string, string]> = {
  belum: ["Belum dihitung", "bg-slate-600 text-white"],
  sudah: ["✓ Sudah dihitung", "bg-aurum-success text-aurum-on-accent"],
};

interface ConfirmAsk {
  take: number;
  resolve: (ok: boolean) => void;
}

export default function StokOpnamePage() {
  const { products, loading: prodLoading } = useProducts();
  const { stokRows, loading: stokLoading } = useStokWarnaAll();
  const { rows: dikerjakanRows } = useJahitDikerjakan();
  const buku = useBukuPotonganInfo();
  const saveStokOpname = useSaveStokOpname();
  const planOverflow = usePlanOpnameOverflow();
  const checkSemua = useCheckStokSemua();
  const [confirmAsk, setConfirmAsk] = useState<ConfirmAsk | null>(null);
  const { loc, counted, guideDismissed, setLoc, markCounted, resetCounted, dismissGuide } =
    useStokOpnameSession();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("semua");
  const [openKode, setOpenKode] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showPindahStok, setShowPindahStok] = useState(false);
  const [view, setView] = useState<"hitung" | "jadwal">("hitung");
  const [riwayatSelisih, setRiwayatSelisih] = useState<{
    kode: string;
    nama: string;
    selisih: number;
  } | null>(null);

  const locTotals = useMemo(() => {
    const t: Record<string, number> = { gudang: 0, cideng: 0, tegalgubug: 0, ngorder: 0 };
    for (const r of stokRows)
      for (const k of Object.keys(t)) t[k] = (t[k] ?? 0) + (r[k as LocKey] ?? 0);
    return { ...t, semua: t.gudang! + t.cideng! + t.tegalgubug! + t.ngorder! };
  }, [stokRows]);

  const stokByKode = useMemo(() => {
    const map: Record<string, typeof stokRows> = {};
    for (const row of stokRows) (map[row.kode] ??= []).push(row);
    for (const p of products ?? []) map[p.kode] = fillMissingStokRows(p, map[p.kode] ?? []);
    for (const kode of Object.keys(map)) map[kode] = sortRows(map[kode]!);
    return map;
  }, [stokRows, products]);
  const allStokRows = useMemo(() => Object.values(stokByKode).flat(), [stokByKode]);

  const dikerjakanMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of dikerjakanRows) map[dikerjakanKey(r.kode, r.size)] = r.total_dikerjakan;
    return map;
  }, [dikerjakanRows]);

  const locCounted = (loc && counted[loc]) || {};
  const sorted = useMemo(() => sortProductsTerbaru(products ?? []), [products]);
  const q = search.trim().toLowerCase();
  const visible = sorted.filter((p) => {
    if (q && !p.kode.toLowerCase().includes(q) && !(p.nama ?? "").toLowerCase().includes(q))
      return false;
    const st = productStatus(!!locCounted[p.kode]);
    if (filter === "beda") return bukuCompare(buku, p.kode, stokByKode[p.kode] ?? [])?.selisih;
    if (filter === "beresiko")
      return isRiskyUncounted(p.kode, locCounted, stokByKode[p.kode] ?? [], loc ?? "");
    return filter === "semua" || st === filter;
  });
  const doneCount = sorted.filter((p) => locCounted[p.kode]).length;
  const riskyCount = useMemo(
    () =>
      loc
        ? sorted.filter((p) => isRiskyUncounted(p.kode, locCounted, stokByKode[p.kode] ?? [], loc))
            .length
        : 0,
    [sorted, locCounted, stokByKode, loc],
  );
  const loading = prodLoading || stokLoading;
  const showHitung = view === "hitung" || loc === "semua";

  const openProduct = openKode ? sorted.find((p) => p.kode === openKode) : null;
  const nextKode = openKode
    ? sorted.find(
        (p) => p.kode !== openKode && !locCounted[p.kode] && visible.some((v) => v.kode === p.kode),
      )?.kode
    : null;

  function previewOverflow(changed: ChangedMap) {
    const changes = buildOverflowChanges(changed, allStokRows, loc as LocKey);
    // Ngorder = stok tersendiri, sama seperti Gudang — tidak pernah
    // otomatis mengambil dari lokasi lain.
    if (loc === "gudang" || loc === "ngorder" || changes.length === 0) {
      return Promise.resolve({ overflow: false, sizes: [] });
    }
    return planOverflow({ kode: openKode as string, loc: loc as string, changes });
  }

  // Stok Opname adalah kebenaran lapangan — TIDAK PERNAH diblokir oleh
  // perbandingan ke produksi/buku potongan (itu angka turunan, bisa saja
  // belum lengkap/salah input, sedangkan hasil hitung fisik admin adalah
  // sumber kebenaran). Kalau hasilnya "melebihi produksi", itu sinyal utk
  // admin cek data produksi/buku potongan — bukan alasan menolak simpan.
  async function handleSubmitSemua({ changed }: { changed: ChangedMap }) {
    try {
      if (Object.keys(changed).length > 0) {
        const chk = await checkSemua({
          kode: openKode as string,
          rows: changedToFullRows(changed, allStokRows),
        });
        const over = blockingOver(chk?.over, changed, allStokRows);
        if (over.length > 0) {
          const o = over[0]!;
          toast.error(
            `Perhatian: ${o.size} stok ${o.total_after} + terjual ${o.sold} melebihi produksi ${o.produced} (lebih ${o.excess}). Tetap disimpan — cek data produksi/buku potongan.`,
          );
        }
        await saveStokOpname({ changed, stokRows: allStokRows });
      }
      await markCounted("semua", openKode as string, 0);
      toast.success(`${openKode} tersimpan (semua lokasi)`);
      setOpenKode(null);
    } catch (err) {
      toast.error("Gagal simpan: " + (err as Error).message);
    }
  }

  async function handleSubmit({
    changed: changedInput,
    selisih,
    next,
  }: {
    changed: ChangedMap;
    selisih: number;
    next: boolean;
  }) {
    try {
      let changed = changedInput;
      const plan = await previewOverflow(changed);
      if (plan.overflow) {
        const take = plan.sizes.reduce((s, z) => s + Number(z.take_total || 0), 0);
        const ok = await new Promise<boolean>((resolve) => setConfirmAsk({ take, resolve }));
        setConfirmAsk(null);
        if (!ok) return;
        changed = applyOverflowPlan(changed, plan, allStokRows, openKode as string);
        toast.success(`Stok gudang ${openKode} dikurangi ${take} pcs (melebihi produksi)`);
      }
      if ((loc === "gudang" || loc === "ngorder") && Object.keys(changed).length > 0) {
        const chk = await checkSemua({
          kode: openKode as string,
          rows: changedToFullRows(changed, allStokRows),
        });
        const over = blockingOver(chk?.over, changed, allStokRows);
        if (over.length > 0) {
          const o = over[0]!;
          toast.error(
            `Perhatian: ${o.size} stok ${o.total_after} + terjual ${o.sold} melebihi produksi ${o.produced} (lebih ${o.excess}). Tetap disimpan — cek data produksi/buku potongan.`,
          );
        }
      }
      if (Object.keys(changed).length > 0) {
        await saveStokOpname({ changed, stokRows: allStokRows });
      }
      await markCounted(loc as string, openKode as string, selisih);
      toast.success(
        `${openKode} tersimpan${selisih ? ` (stok ${selisih > 0 ? "+" : ""}${selisih})` : ""}`,
      );
      if (selisih) {
        setRiwayatSelisih({
          kode: openKode as string,
          nama: openProduct?.nama ?? (openKode as string),
          selisih,
        });
      }
      setOpenKode(next && nextKode ? nextKode : null);
    } catch (err) {
      toast.error("Gagal simpan: " + (err as Error).message);
    }
  }

  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <header className="sticky top-0 z-30 bg-aurum-surface border-b-2 border-aurum-border shadow-sm">
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 md:px-8">
          <h1 className="font-display text-aurum-accent text-base leading-none flex-shrink-0">
            Stok Opname
          </h1>
          <div className="flex items-center gap-2.5 flex-shrink-0 flex-wrap justify-end">
            <Link
              to="/stok-opname/benarkan-stok"
              className="text-[11px] underline text-aurum-text-muted whitespace-nowrap"
            >
              Benarkan Stok Massal
            </Link>
            <button
              onClick={() => setShowPindahStok(true)}
              className="text-[11px] underline text-aurum-text-muted whitespace-nowrap"
            >
              Pindahkan Stok Lokasi
            </button>
            {loc && loc !== "semua" && (
              <button
                onClick={() => setView(view === "hitung" ? "jadwal" : "hitung")}
                className="text-[11px] underline text-aurum-text-muted whitespace-nowrap"
              >
                {view === "hitung" ? "Jadwal Cycle Count" : "← Kembali hitung"}
              </button>
            )}
          </div>
        </div>

        <div className="border-t border-aurum-border px-4 py-2">
          <select
            aria-label="Lokasi"
            value={loc ?? ""}
            onChange={(e) => setLoc(e.target.value)}
            className="w-full bg-aurum-surface border-2 border-aurum-border px-3 py-2 text-sm font-bold uppercase tracking-[0.04em] text-aurum-text focus:outline-none focus:border-aurum-accent"
          >
            <option value="" disabled>
              Pilih lokasi
            </option>
            {LOC_TABS.map((l) => (
              <option key={l.key} value={l.key} data-testid={`total-${l.key}`}>
                {l.label} ·{" "}
                {((locTotals as Record<string, number>)[l.key] ?? 0).toLocaleString("id-ID")} pcs
              </option>
            ))}
          </select>
        </div>

        {loc && (
          <div className="border-t border-aurum-border px-4 py-1.5 space-y-1.5">
            <div className="h-1 bg-aurum-border" aria-hidden>
              <div
                className="h-full bg-aurum-accent transition-all"
                style={{ width: `${sorted.length ? (doneCount / sorted.length) * 100 : 0}%` }}
              />
            </div>
            {riskyCount > 0 && filter !== "beresiko" && (
              <button
                onClick={() => setFilter("beresiko")}
                className="w-full text-left px-2.5 py-1.5 text-[11px] font-semibold text-aurum-warning bg-aurum-warning/10 border border-aurum-warning/30 hover:bg-aurum-warning/20 transition"
              >
                ⚠ {riskyCount} produk tercatat masih ada stok di {locLabelOf(loc)} tapi belum
                dihitung sesi ini — kemungkinan fisiknya sudah tidak ada. Tap untuk cek.
              </button>
            )}
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode atau nama produk..."
              className="w-full md:max-w-md bg-aurum-bg border border-aurum-border px-3 py-1.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent placeholder:text-aurum-text-muted/70"
            />
            <div className="flex items-center gap-2">
              <div className="flex gap-1.5 overflow-x-auto flex-1 min-w-0">
                {FILTERS.map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setFilter(key)}
                    className={`flex-shrink-0 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.04em] border whitespace-nowrap transition ${
                      filter === key
                        ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
                        : "border-aurum-border text-aurum-text-muted"
                    }`}
                  >
                    {label}
                    {key === "beresiko" && riskyCount > 0 ? ` (${riskyCount})` : ""}
                  </button>
                ))}
              </div>
              {doneCount > 0 &&
                (confirmReset ? (
                  <span className="text-[11px] text-aurum-text flex items-center gap-1.5 flex-shrink-0 whitespace-nowrap">
                    Reset penanda {locLabelOf(loc)}?
                    <button
                      className="underline font-bold text-aurum-danger"
                      onClick={async () => {
                        setConfirmReset(false);
                        try {
                          await resetCounted(loc);
                        } catch (err) {
                          toast.error(
                            `Gagal reset sesi: ${err instanceof Error ? err.message : String(err)}`,
                          );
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
                    className="flex-shrink-0 text-[11px] underline text-aurum-text-muted whitespace-nowrap"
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
          <p className="text-center text-sm text-aurum-text-muted py-12">
            Pilih lokasi di atas dulu. Semua hitungan berlaku untuk satu lokasi saja, jadi tidak ada
            risiko salah kolom.
          </p>
        )}

        {loc && loc !== "semua" && view === "jadwal" && (
          <JadwalTab
            products={sorted}
            loc={loc}
            onPilihKode={(kode) => {
              setOpenKode(kode);
              setView("hitung");
            }}
          />
        )}

        {loc && showHitung && loading && (
          <p className="text-center text-sm text-aurum-text-muted py-12">Memuat data...</p>
        )}
        {loc && showHitung && !loading && visible.length === 0 && (
          <p className="text-center text-sm text-aurum-text-muted/70 py-12">
            {q ? `Tidak ada produk "${search}"` : "Tidak ada produk di filter ini"}
          </p>
        )}

        {loc && showHitung && !loading && (
          <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3">
            {visible.map((p) => {
              const rows = stokByKode[p.kode] ?? [];
              const c = locCounted[p.kode];
              const st = productStatus(!!c);
              const pend = pendingWarnaPcs(rows, loc as LocKey);
              const berisiko = isRiskyUncounted(p.kode, locCounted, rows, loc);
              const buk = bukuCompare(buku, p.kode, rows);
              return (
                <li key={p.kode}>
                  <button
                    onClick={() => setOpenKode(p.kode)}
                    className={`w-full h-full flex flex-col overflow-hidden bg-aurum-surface border-2 text-left transition ${
                      berisiko
                        ? "border-aurum-warning/60 hover:border-aurum-warning"
                        : "border-aurum-border hover:border-aurum-accent"
                    }`}
                  >
                    <div className="relative aspect-square bg-aurum-surface-raised overflow-hidden">
                      {p.image ? (
                        <img
                          src={cldUrl(p.image, { width: 320 })}
                          alt={p.kode}
                          loading="lazy"
                          className="object-cover w-full h-full"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-aurum-text-muted/70 text-3xl">
                          —
                        </div>
                      )}
                      <span
                        className={`absolute top-1.5 left-1.5 px-2 py-0.5 text-[11px] font-semibold shadow ${STATUS_UI[st][1]}`}
                      >
                        {STATUS_UI[st][0]}
                      </span>
                      {berisiko && (
                        <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-aurum-warning text-aurum-on-accent flex items-center justify-center text-sm font-bold shadow">
                          ⚠
                        </span>
                      )}
                    </div>
                    <div className="p-2.5 flex-1 flex flex-col gap-1">
                      <p className="font-mono text-base font-bold text-aurum-text leading-tight">
                        {p.kode}
                      </p>
                      <p className="text-xs text-aurum-text-muted truncate">{p.nama}</p>
                      <p className="text-sm font-bold tabular-nums text-aurum-text">
                        stok {productLocTotal(rows, loc)} pcs
                      </p>
                      {bukuSummary(buku, p.kode) && (
                        <p className="text-[11px] text-aurum-text-muted">
                          📒 Buku potongan: seharusnya {bukuSummary(buku, p.kode)?.seharusnya} pcs
                        </p>
                      )}
                      {buk && (
                        <p
                          className={`text-[11px] font-semibold ${
                            buk.selisih === 0 ? "text-aurum-success" : "text-aurum-warning"
                          }`}
                        >
                          {buk.selisih === 0
                            ? "✓ cocok buku"
                            : `⚠ beda buku ${buk.selisih > 0 ? "+" : ""}${buk.selisih}`}
                        </p>
                      )}
                      {pend > 0 && (
                        <p className="text-[11px] text-aurum-danger font-bold">
                          ⚠ {pend} pcs belum masukin warna
                        </p>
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
          onCheck={(rows) => checkSemua({ kode: openKode as string, rows })}
          onSubmit={handleSubmitSemua}
        />
      )}
      {openProduct && loc && loc !== "semua" && (
        <ProductCountSheet
          key={`${openProduct.kode}-${loc}`}
          product={openProduct}
          rows={stokByKode[openProduct.kode] ?? []}
          loc={loc as LocKey}
          dikerjakanMap={dikerjakanMap}
          buku={buku}
          hasNext={!!nextKode}
          onClose={() => setOpenKode(null)}
          onSubmit={handleSubmit}
          onPreviewOverflow={previewOverflow}
        />
      )}
      {showPindahStok && (
        <PindahStokLokasiModal
          onClose={() => setShowPindahStok(false)}
          onDone={() => setShowPindahStok(false)}
        />
      )}
      <AdminSidebar />
      <AdminBottomNav />
      {confirmAsk && (
        <OverflowConfirm
          kode={openKode as string}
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
