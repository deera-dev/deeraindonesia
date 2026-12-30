import { ErrorState, OneLineChips, PageHeader } from "@deera/shared/components/aurum";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import GroupChips from "../../../shared/components/GroupChips";
import {
  channelColor,
  channelLabel,
  clampRange,
  INTERNAL_MARK_URL,
  localDateStr,
  locationLabel,
  PERIODS,
  pct,
  rangeForPreset,
  sourceLabel,
  useVisitStats,
} from "../hooks";
import VisitsTile from "./VisitsTile";

const TODAY = localDateStr();

export default function TrafikKatalogPage() {
  const [preset, setPreset] = useState<string | number>(30);
  const [custom, setCustom] = useState({ start: TODAY, end: TODAY });
  const range = preset === "custom" ? clampRange(custom, TODAY) : rangeForPreset(preset, TODAY);
  const { stats, loading, error } = useVisitStats(range);
  const channels = stats?.by_channel ?? [];

  return (
    <div className="min-h-screen bg-aurum-bg md:pl-64 pb-24 md:pb-8">
      <header className="sticky top-0 z-20 bg-aurum-surface border-b-2 border-aurum-border">
        <PageHeader title="Pengunjung Katalog" />
        <GroupChips />
        <div className="px-4 py-3 md:px-8 space-y-2">
          <OneLineChips
            mode="pressed"
            label="Periode"
            value={String(preset)}
            onChange={(v) => setPreset(PERIODS.find((p) => String(p.key) === v)?.key ?? v)}
            items={[
              ...PERIODS.map((p) => ({ value: String(p.key), label: p.label })),
              { value: "custom", label: "Rentang tanggal" },
            ]}
          />
          {preset === "custom" && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={custom.start}
                max={custom.end || TODAY}
                onChange={(e) => setCustom((c) => ({ ...c, start: e.target.value }))}
                className="bg-aurum-bg border border-aurum-border px-2 py-1 text-xs text-aurum-text focus:outline-none focus:border-aurum-accent"
              />
              <span className="text-aurum-text-muted text-xs">–</span>
              <input
                type="date"
                value={custom.end}
                min={custom.start}
                max={TODAY}
                onChange={(e) => setCustom((c) => ({ ...c, end: e.target.value }))}
                className="bg-aurum-bg border border-aurum-border px-2 py-1 text-xs text-aurum-text focus:outline-none focus:border-aurum-accent"
              />
            </div>
          )}
        </div>
      </header>

      <main className="px-4 py-4 md:px-8 space-y-6 max-w-3xl lg:max-w-none lg:space-y-0 lg:grid lg:grid-cols-6 lg:gap-x-6 lg:gap-y-6 lg:items-start">
        {loading && (
          <p className="text-sm text-aurum-text-muted py-10 text-center lg:col-span-full">
            Memuat…
          </p>
        )}
        {error && (
          <div className="lg:col-span-full">
            <ErrorState message={friendlyError("memuat data pengunjung", error)} />
          </div>
        )}
        {stats && (
          <>
            <div className="lg:col-span-3">
              <VisitsTile stats={stats} />
            </div>

            <div
              className="border border-aurum-border px-3 py-2 text-xs text-aurum-text-muted space-y-1 lg:col-span-3"
              data-testid="internal-note"
            >
              <p>
                <span className="text-aurum-text font-medium">Tim internal tidak dihitung:</span>{" "}
                {stats.internal?.sessions ?? 0} kunjungan · {stats.internal?.visitors ?? 0}{" "}
                perangkat
              </p>
              <p className="text-aurum-text-muted">
                HP yang pernah login admin/POS/finance otomatis dikenali sebagai tim. Kalau katalog
                dibuka dari aplikasi Instagram/TikTok, buka{" "}
                <a href={INTERNAL_MARK_URL} target="_blank" rel="noreferrer" className="underline">
                  {INTERNAL_MARK_URL.replace("https://", "")}
                </a>{" "}
                sekali dari aplikasi itu.
              </p>
            </div>

            <section className="lg:col-span-3">
              <h2 className="text-xs text-aurum-text-muted mb-2">Sumber kunjungan</h2>
              {channels.length === 0 && (
                <p className="text-sm text-aurum-text-muted">
                  Belum ada data. Data mulai terkumpul sejak pelacakan dipasang.
                </p>
              )}
              {channels.length > 0 && (
                <div className="space-y-3 rounded-[22px] bg-aurum-surface p-4 font-body">
                  {channels.map((c) => (
                    <div key={c.channel} data-testid="channel-row">
                      <div className="flex justify-between gap-3 text-sm font-semibold text-aurum-text">
                        <span>{channelLabel(c.channel)}</span>
                        <span className="tabular-nums">
                          {c.sessions} · {pct(c.sessions, stats.sessions)}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-3 rounded-full bg-aurum-surface-raised">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${pct(c.sessions, stats.sessions)}%`,
                            minWidth: c.sessions > 0 ? 6 : 0,
                            background: channelColor(c.channel),
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="lg:col-span-3 xl:col-span-2">
              <h2 className="text-xs text-aurum-text-muted mb-2">Situs / sumber teratas</h2>
              <div className="divide-y divide-aurum-border border border-aurum-border">
                {(stats.by_source ?? []).map((s, i) => (
                  <div
                    key={`${s.source}-${i}`}
                    className="flex justify-between gap-2 px-3 py-2 text-sm"
                  >
                    <span className="truncate text-aurum-text">{sourceLabel(s)}</span>
                    <span className="text-aurum-text-muted text-xs flex-shrink-0">
                      {channelLabel(s.channel)} · {s.sessions}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {(stats.by_location ?? []).length > 0 && (
              <section className="lg:col-span-3 xl:col-span-2">
                <h2 className="text-xs text-aurum-text-muted mb-2">Lokasi pengunjung</h2>
                <div className="divide-y divide-aurum-border border border-aurum-border">
                  {stats.by_location.map((loc, i) => (
                    <div
                      key={`${loc.city}-${loc.region}-${i}`}
                      className="flex justify-between gap-2 px-3 py-2 text-sm"
                    >
                      <span className="truncate text-aurum-text">{locationLabel(loc)}</span>
                      <span className="text-aurum-text-muted text-xs flex-shrink-0 tabular-nums">
                        {loc.sessions} · {pct(loc.sessions, stats.sessions)}%
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-[10px] text-aurum-text-muted mt-1">
                  Berdasarkan alamat IP pengunjung (akurat level kota/provinsi, bukan titik GPS
                  persis).
                </p>
              </section>
            )}

            <section className="lg:col-span-3 xl:col-span-2">
              <h2 className="text-xs text-aurum-text-muted mb-2">Produk paling sering dibuka</h2>
              <div className="divide-y divide-aurum-border border border-aurum-border">
                {(stats.top_products ?? []).map((p) => (
                  <div
                    key={p.kode}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                  >
                    <span className="font-mono text-aurum-text">{p.kode}</span>
                    <span className="text-xs text-aurum-text-muted tabular-nums">
                      {p.views} dilihat{p.qr ? ` · QR ${p.qr}` : ""}
                      {p.google ? ` · Google ${p.google}` : ""}
                      {p.ai ? ` · AI ${p.ai}` : ""}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
