import BackToTop from "@deera/shared/components/BackToTop";
import { toast } from "@deera/shared/features/toast/hooks";
import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import AdminBottomNav from "../../../shared/components/AdminBottomNav";
import AdminSidebar from "../../../shared/components/AdminSidebar";
import type { BenarkanHasil } from "../api";
import { useApplyBenarkanStokMassal, useBenarkanStokList } from "../hooks";
import { ringkasPilihan } from "../utils";
import BenarkanStokCard from "./BenarkanStokCard";
import KonfirmasiModal from "./KonfirmasiModal";

function toggleSet(set: Set<string>, id: string): Set<string> {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

export default function BenarkanStokPage() {
  const [hanyaGudang, setHanyaGudang] = useState(true);
  const { perluDibenarkan, perluDicek, loading, refreshing, error, reload } = useBenarkanStokList({
    hanyaGudang,
  });
  const { apply, applying } = useApplyBenarkanStokMassal();
  const [dikecualikan, setDikecualikan] = useState<Set<string>>(() => new Set());
  const [terbuka, setTerbuka] = useState<Set<string>>(() => new Set());
  const [konfirmasi, setKonfirmasi] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [hasil, setHasil] = useState<BenarkanHasil[] | null>(null);

  const bisaDipilih = useMemo(
    () => perluDibenarkan.filter((it) => it.changes.length > 0),
    [perluDibenarkan],
  );
  const terpilih = useMemo(
    () => bisaDipilih.filter((it) => !dikecualikan.has(it.id)),
    [bisaDipilih, dikecualikan],
  );
  const ringkasan = ringkasPilihan(terpilih);
  const semuaTerpilih = terpilih.length === bisaDipilih.length;

  async function handleTerapkan() {
    setProgress({ done: 0, total: terpilih.length });
    try {
      const res = await apply(terpilih, (done, total) => setProgress({ done, total }), {
        hanyaGudang,
      });
      setHasil(res);
    } catch (err) {
      toast.error(`Gagal benarkan stok: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setProgress(null);
    }
  }

  function tutupKonfirmasi() {
    setKonfirmasi(false);
    if (hasil) {
      setHasil(null);
      setDikecualikan(new Set());
    }
  }

  return (
    <main className="min-h-screen bg-skin-page text-skin-text pb-40 md:pb-28 md:pl-64">
      <header className="sticky top-0 z-30 bg-skin-card border-b-2 border-skin-bdr shadow-sm">
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 md:px-8">
          <h1 className="font-headline text-skin-accent-text text-base leading-none">
            Benarkan Stok Massal
          </h1>
          <Link
            to="/stok-opname"
            className="text-[11px] underline text-skin-text3 whitespace-nowrap"
          >
            ← Stok Opname
          </Link>
        </div>
      </header>

      <div className="px-4 py-4 md:px-8 xl:px-10 space-y-4 max-w-3xl">
        <p className="text-sm text-skin-text2 leading-relaxed">
          Produksi, Terjual, dan Dikirim adalah angka pasti. Jadi stok seharusnya = Produksi −
          (Terjual − Retur + Dikirim). Daftar ini berisi semua produk yang stok tercatatnya lebih
          besar dari itu. Cara mengurangi sama seperti tombol Benarkan Stok di detail produk.
        </p>

        {loading ? (
          <p className="text-sm text-skin-text3 py-10 text-center">
            Menghitung stok seharusnya semua produk...
          </p>
        ) : error ? (
          <div className="text-sm text-red-600 space-y-2">
            <p>Gagal memuat data: {error.message}</p>
            <button onClick={() => reload()} className="underline font-semibold">
              Coba lagi
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-1.5" data-testid="pilihan-potong">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-skin-text">
                Potong stok dari
              </p>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    [true, "Gudang saja"],
                    [false, "Gudang, lalu pasar"],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={hanyaGudang === val}
                    onClick={() => setHanyaGudang(val)}
                    className={`px-3 py-2 text-xs font-semibold uppercase tracking-[0.04em] border transition ${
                      hanyaGudang === val
                        ? "bg-skin-accent border-skin-accent text-skin-on-accent"
                        : "border-skin-bdr text-skin-text3 hover:text-skin-text"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="text-xs text-skin-text3">
                {hanyaGudang
                  ? "Stok Cideng, Tegalgubug, dan Ngorder tidak diubah. Kalau Gudang tidak cukup, sisanya ditandai untuk dicek manual."
                  : "Gudang dipotong dulu, rata antar warna. Kalau kurang, sisanya diambil dari Cideng, Tegalgubug, atau Ngorder."}
              </p>
            </div>

            <section className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-skin-text">
                  Perlu dibenarkan ({perluDibenarkan.length})
                </h2>
                <div className="flex items-center gap-3 text-[11px]">
                  {refreshing && <span className="text-skin-text4">Memuat ulang...</span>}
                  {bisaDipilih.length > 0 && (
                    <button
                      onClick={() =>
                        setDikecualikan(
                          semuaTerpilih ? new Set(bisaDipilih.map((it) => it.id)) : new Set(),
                        )
                      }
                      className="underline text-skin-text3"
                    >
                      {semuaTerpilih ? "Kosongkan pilihan" : "Pilih semua"}
                    </button>
                  )}
                </div>
              </div>
              {perluDibenarkan.length === 0 ? (
                <p className="text-sm text-skin-text3 py-6 text-center">
                  Semua stok sudah sesuai dengan produksi. Tidak ada yang perlu dibenarkan.
                </p>
              ) : (
                perluDibenarkan.map((it) => (
                  <BenarkanStokCard
                    key={it.id}
                    item={it}
                    dipilih={it.changes.length > 0 && !dikecualikan.has(it.id)}
                    onToggle={(id) => setDikecualikan((s) => toggleSet(s, id))}
                    terbuka={terbuka.has(it.id)}
                    onToggleDetail={(id) => setTerbuka((s) => toggleSet(s, id))}
                  />
                ))
              )}
            </section>

            {perluDicek.length > 0 && (
              <section className="space-y-2">
                <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-skin-text">
                  Perlu dicek manual ({perluDicek.length})
                </h2>
                <p className="text-xs text-skin-text3">
                  Untuk ukuran ini Terjual + Dikirim sudah melebihi Produksi, jadi kesalahannya
                  bukan di stok. Tidak ikut dibenarkan.
                </p>
                {perluDicek.map((it) => (
                  <BenarkanStokCard
                    key={it.id}
                    item={it}
                    mode="cek"
                    terbuka={terbuka.has(it.id)}
                    onToggleDetail={(id) => setTerbuka((s) => toggleSet(s, id))}
                  />
                ))}
              </section>
            )}
          </>
        )}
      </div>

      {!loading && bisaDipilih.length > 0 && (
        <div className="fixed bottom-[calc(4rem+env(safe-area-inset-bottom))] md:bottom-0 left-0 right-0 md:left-64 z-30 bg-skin-card border-t-2 border-skin-bdr px-4 py-3 flex items-center gap-3">
          <p className="flex-1 text-xs text-skin-text2">
            {ringkasan.ukuran} ukuran dari {ringkasan.produk} produk · kurang{" "}
            {ringkasan.totalKurang} pcs
          </p>
          <button
            onClick={() => setKonfirmasi(true)}
            disabled={terpilih.length === 0}
            className="px-4 py-3 text-xs tracking-[0.08em] uppercase font-semibold text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition disabled:opacity-40"
          >
            Benarkan Terpilih
          </button>
        </div>
      )}

      {konfirmasi && (
        <KonfirmasiModal
          items={terpilih}
          ringkasan={ringkasan}
          hanyaGudang={hanyaGudang}
          applying={applying}
          progress={progress}
          hasil={hasil}
          onConfirm={handleTerapkan}
          onClose={tutupKonfirmasi}
        />
      )}
      <BackToTop />
      <AdminSidebar />
      <AdminBottomNav />
    </main>
  );
}
