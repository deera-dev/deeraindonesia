import { Badge, EmptyState, PageHeader } from "@deera/shared/components/aurum";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import AdminBottomNav from "../../../shared/components/AdminBottomNav";
import AdminSidebar from "../../../shared/components/AdminSidebar";
import ProfileMenu from "../../../shared/components/ProfileMenu";
import { useBeranda } from "../hooks";
import { fmtRupiah } from "../utils";

const CEPAT = [
  { to: "/stok/hitung", label: "Hitung stok" },
  { to: "/stok/transfer", label: "Buat transfer", search: { baru: 1 } },
  { to: "/produksi/jahit", label: "Terima jahitan" },
];

const sectionTitle =
  "font-body text-xs font-semibold uppercase tracking-wide text-aurum-text-muted mb-2";
const card = "rounded-xl border border-aurum-border bg-aurum-surface";

export default function BerandaPage() {
  const today = new Date();
  const b = useBeranda(today);
  const navigate = useNavigate();
  const [cari, setCari] = useState("");

  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <PageHeader
        title="Hari ini"
        menu={
          <div className="md:hidden">
            <ProfileMenu />
          </div>
        }
      />
      <div className="p-4 md:px-8 space-y-6 max-w-3xl">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            const q = cari.trim();
            navigate({ to: "/stok/produk", search: q ? { q } : {} });
          }}
          className="flex gap-2"
        >
          <input
            type="search"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari produk: kode atau nama"
            aria-label="Cari produk"
            className="flex-1 min-w-0 min-h-11 rounded-xl border border-aurum-border bg-aurum-surface px-4 font-body text-base text-aurum-text placeholder:text-aurum-text-muted focus:outline-none focus:border-aurum-accent"
          />
          <button
            type="submit"
            className="min-h-11 px-4 rounded-xl bg-aurum-accent text-aurum-on-accent font-body text-sm font-semibold hover:bg-aurum-accent-hover"
          >
            Cari
          </button>
        </form>

        <section aria-labelledby="perlu-tindakan">
          <h2 id="perlu-tindakan" className={sectionTitle}>
            Perlu tindakan
          </h2>
          {b.loadingTindakan && b.tindakan.length === 0 ? (
            <p className="font-body text-sm text-aurum-text-muted">Memuat...</p>
          ) : b.tindakan.length === 0 ? (
            <EmptyState message="Tidak ada yang perlu dikerjakan sekarang." />
          ) : (
            <ul className="space-y-2">
              {b.tindakan.map((t) => (
                <li key={t.key}>
                  <Link
                    to={t.to}
                    className={`${card} flex items-center gap-3 px-4 py-3.5 hover:border-aurum-accent`}
                  >
                    <Badge status={t.status}>{t.status === "warning" ? "Perlu" : "Info"}</Badge>
                    <span className="flex-1 font-body text-sm font-semibold">{t.label}</span>
                    <span aria-hidden="true" className="text-aurum-text-muted">
                      ›
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="tombol-cepat">
          <h2 id="tombol-cepat" className={sectionTitle}>
            Tombol cepat
          </h2>
          <div className="flex flex-wrap gap-2">
            {CEPAT.map((c) => (
              <Link
                key={c.to}
                to={c.to}
                search={"search" in c ? c.search : undefined}
                className="flex-1 min-w-[140px] min-h-11 flex items-center justify-center rounded-xl bg-aurum-accent text-aurum-on-accent font-body text-sm font-semibold px-3 py-3 hover:bg-aurum-accent-hover"
              >
                {c.label}
              </Link>
            ))}
          </div>
        </section>

        <section aria-labelledby="ringkas">
          <h2 id="ringkas" className={sectionTitle}>
            Ringkas
          </h2>
          <div className="flex flex-wrap gap-2">
            <Link
              to="/laporan/dasbor"
              className={`${card} flex-1 min-w-[220px] px-4 py-3 hover:border-aurum-accent`}
            >
              <p className="font-body text-xs text-aurum-text-muted">Penjualan kemarin</p>
              {b.loadingPenjualan ? (
                <p className="font-body text-sm text-aurum-text-muted mt-1">Memuat...</p>
              ) : b.penjualanKemarin ? (
                <>
                  <p className="font-display text-2xl mt-1 tabular-nums">
                    {fmtRupiah(b.penjualanKemarin.omzet)}
                  </p>
                  <p className="font-body text-xs text-aurum-text-muted tabular-nums">
                    {b.penjualanKemarin.pcs.toLocaleString("id-ID")} pcs ·{" "}
                    {b.penjualanKemarin.transaksi.toLocaleString("id-ID")} transaksi
                  </p>
                </>
              ) : (
                <p className="font-body text-sm text-aurum-text-muted mt-1">Belum ada data.</p>
              )}
            </Link>
            <div className={`${card} flex-1 min-w-[220px] px-4 py-3`}>
              <p className="font-body text-xs text-aurum-text-muted">Stok per lokasi</p>
              {b.loadingStok ? (
                <p className="font-body text-sm text-aurum-text-muted mt-1">Memuat...</p>
              ) : (
                <ul className="mt-1 space-y-0.5">
                  {(["gudang", "cideng", "tegalgubug"] as const).map((loc) => (
                    <li key={loc} className="flex justify-between font-body text-sm tabular-nums">
                      <span>{LOCATION_LABELS[loc]}</span>
                      <span className="font-semibold">
                        {b.stok[loc].toLocaleString("id-ID")} pcs
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {b.notifTerbaru.length > 0 && (
          <section aria-labelledby="notif-terbaru">
            <div className="flex items-center justify-between">
              <h2 id="notif-terbaru" className={sectionTitle}>
                Notifikasi terbaru
              </h2>
              <Link
                to="/notifikasi"
                className="font-body text-xs font-semibold text-aurum-accent mb-2"
              >
                Lihat semua
              </Link>
            </div>
            <ul className={`${card} divide-y divide-aurum-border`}>
              {b.notifTerbaru.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => navigate({ href: n.url || "/notifikasi" })}
                    className="block w-full text-left px-4 py-3 hover:bg-aurum-surface-raised"
                  >
                    <p className="font-body text-sm font-semibold">{n.title}</p>
                    {n.body && (
                      <p className="font-body text-xs text-aurum-text-muted mt-0.5">{n.body}</p>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
      <AdminSidebar />
      <AdminBottomNav />
    </main>
  );
}
