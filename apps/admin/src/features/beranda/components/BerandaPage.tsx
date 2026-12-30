import { PageHeader } from "@deera/shared/components/aurum";
import { SearchField } from "@deera/shared/components/search";
import { type SearchTarget, useSearchDialog } from "@deera/shared/features/search/hooks";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  ChevronRight,
  ClipboardCheck,
  Inbox,
  Layers,
  type LucideIcon,
} from "lucide-react";
import ProfileMenu from "../../../shared/components/ProfileMenu";
import { useBeranda } from "../hooks";
import { fmtRupiah } from "../utils";

const CEPAT: {
  to: string;
  label: string;
  Icon: LucideIcon;
  tile: string;
  search?: { baru: 1 };
  target?: SearchTarget;
}[] = [
  { to: "/stok/hitung", label: "Hitung stok", Icon: ClipboardCheck, tile: "aurum-tile--lime" },
  {
    to: "/stok/transfer",
    label: "Buat transfer",
    Icon: ArrowLeftRight,
    tile: "aurum-tile--sky",
    search: { baru: 1 },
  },
  {
    to: "/produksi/jahit",
    label: "Terima jahitan",
    Icon: Inbox,
    tile: "aurum-tile--peach",
    target: { page: "/produksi/jahit", tab: "penjahit" },
  },
  { to: "/produksi/batch", label: "Batch produksi", Icon: Layers, tile: "aurum-tile--lilac" },
];

const LOKASI = ["gudang", "cideng", "tegalgubug"] as const;
const tileLabel = "font-body text-sm font-bold";

export default function BerandaPage() {
  const today = new Date();
  const b = useBeranda(today);
  const navigate = useNavigate();
  const { setTarget } = useSearchDialog();
  const tanggal = today.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const totalStok = LOKASI.reduce((n, loc) => n + b.stok[loc], 0);

  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-24 md:pb-6 md:pl-64">
      <PageHeader
        hideSearch
        title="Hari ini"
        menu={
          <div className="md:hidden">
            <ProfileMenu />
          </div>
        }
      />
      <div className="px-4 pb-4 md:px-8 space-y-3 max-w-3xl lg:max-w-none lg:space-y-0 lg:grid lg:items-start lg:gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:grid-rows-[auto_auto_auto_1fr]">
        <p className="font-body text-sm font-semibold text-aurum-text-muted -mt-1 lg:col-span-2">
          {tanggal}
        </p>
        <SearchField className="w-full min-h-14 bg-aurum-surface text-base lg:hidden" />

        <section
          aria-labelledby="perlu-tindakan"
          className="aurum-tile aurum-tile--ink lg:col-start-1 lg:row-start-3 lg:row-span-2"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 id="perlu-tindakan" className={tileLabel}>
              Perlu tindakan
            </h2>
            {b.tindakan.length > 0 && (
              <span className="min-w-7 px-2.5 py-0.5 rounded-full bg-aurum-lime text-aurum-on-tile font-body text-sm font-extrabold text-center tabular-nums">
                {b.tindakan.length}
              </span>
            )}
          </div>
          {b.loadingTindakan && b.tindakan.length === 0 ? (
            <p className="font-body text-sm text-white/70 mt-2">Memuat...</p>
          ) : b.tindakan.length === 0 ? (
            <p className="font-body text-[15px] text-white/80 mt-2">
              Tidak ada yang perlu dikerjakan sekarang.
            </p>
          ) : (
            <ul className="mt-1 divide-y divide-white/10">
              {b.tindakan.map((t) => (
                <li key={t.key}>
                  <Link
                    to={t.to}
                    onClick={() => t.target && setTarget(t.target)}
                    className="flex items-center gap-3 py-3 min-h-12 group"
                  >
                    <span
                      aria-hidden="true"
                      className={`w-2.5 h-2.5 shrink-0 rounded-full ${t.status === "warning" ? "bg-aurum-peach" : "bg-aurum-sky"}`}
                    />
                    <span className="flex-1 min-w-0 font-body text-[15px] font-semibold leading-snug">
                      {t.label}
                    </span>
                    <ChevronRight
                      size={18}
                      aria-hidden="true"
                      className="shrink-0 text-white/60 group-hover:text-white"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <nav
          aria-label="Tombol cepat"
          className="grid grid-cols-2 gap-3 lg:col-span-2 lg:row-start-2 lg:grid-cols-4"
        >
          {CEPAT.map((c) => (
            <Link
              key={c.to}
              to={c.to}
              search={c.search}
              onClick={() => c.target && setTarget(c.target)}
              className={`aurum-tile ${c.tile} min-h-[104px] flex flex-col justify-between gap-3 font-body text-base font-extrabold leading-tight hover:brightness-95 lg:min-h-14 lg:!px-3 lg:!py-2 lg:flex-row lg:items-center lg:justify-start`}
            >
              <span
                aria-hidden="true"
                className="w-10 h-10 lg:shrink-0 rounded-full bg-white/60 flex items-center justify-center"
              >
                <c.Icon size={20} />
              </span>
              {c.label}
            </Link>
          ))}
        </nav>

        <section
          aria-label="Ringkas"
          className="grid grid-cols-1 sm:grid-cols-2 gap-3 lg:col-start-2 lg:row-start-3 lg:grid-cols-1 lg:gap-4 xl:grid-cols-2"
        >
          <Link
            to="/laporan/dasbor"
            className="aurum-tile aurum-tile--plain block hover:brightness-[0.98]"
          >
            <p className={tileLabel}>Penjualan kemarin</p>
            {b.loadingPenjualan ? (
              <p className="font-body text-sm text-aurum-text-muted mt-1">Memuat...</p>
            ) : b.penjualanKemarin ? (
              <>
                <p className="font-display text-[30px] leading-tight mt-1 tabular-nums">
                  {fmtRupiah(b.penjualanKemarin.omzet)}
                </p>
                <p className="font-body text-sm text-aurum-text-muted tabular-nums">
                  {b.penjualanKemarin.pcs.toLocaleString("id-ID")} pcs ·{" "}
                  {b.penjualanKemarin.transaksi.toLocaleString("id-ID")} transaksi
                </p>
              </>
            ) : (
              <p className="font-body text-sm text-aurum-text-muted mt-1">Belum ada data.</p>
            )}
          </Link>
          <div className="aurum-tile aurum-tile--plain">
            <p className={tileLabel}>Stok per lokasi</p>
            {b.loadingStok ? (
              <p className="font-body text-sm text-aurum-text-muted mt-1">Memuat...</p>
            ) : (
              <>
                <p className="font-display text-[30px] leading-tight mt-1 tabular-nums">
                  {totalStok.toLocaleString("id-ID")}
                </p>
                <ul className="mt-1 space-y-1">
                  {LOKASI.map((loc) => (
                    <li
                      key={loc}
                      className="flex justify-between gap-2 font-body text-sm tabular-nums"
                    >
                      <span className="text-aurum-text-muted">{LOCATION_LABELS[loc]}</span>
                      <span className="font-bold">{b.stok[loc].toLocaleString("id-ID")} pcs</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>

        {b.notifTerbaru.length > 0 && (
          <section
            aria-labelledby="notif-terbaru"
            className="aurum-tile aurum-tile--plain lg:col-start-2 lg:row-start-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="notif-terbaru" className={tileLabel}>
                Notifikasi terbaru
              </h2>
              <Link
                to="/notifikasi"
                className="min-h-11 flex items-center font-body text-sm font-bold underline underline-offset-4"
              >
                Lihat semua
              </Link>
            </div>
            <ul className="divide-y divide-aurum-border">
              {b.notifTerbaru.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => navigate({ href: n.url || "/notifikasi" })}
                    className="block w-full text-left py-3 lg:py-2"
                  >
                    <p className="font-body text-sm font-semibold">{n.title}</p>
                    {n.body && (
                      <p className="font-body text-sm text-aurum-text-muted mt-0.5">{n.body}</p>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
