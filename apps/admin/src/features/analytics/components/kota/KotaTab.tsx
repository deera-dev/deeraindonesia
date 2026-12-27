import { lazy, Suspense, useMemo, useRef, useState } from "react";
import { useKota3d, useKotaData } from "../../hooks";
import { fmtNumber, fmtRpShort } from "../../utils";
import ErrorState from "../shared/ErrorState";
import LoadingState from "../shared/LoadingState";
import KotaDetail from "./KotaDetail";
import KotaList from "./KotaList";
import { areaOf, kotaSpots } from "./spots";
import { hasWebGL } from "./webgl";

const KotaScene = lazy(() => import("./KotaScene"));

const TILES = ["bg-aurum-lime", "bg-aurum-sky", "bg-aurum-peach", "bg-aurum-lilac"];

export default function KotaTab() {
  const { data, insights, loading, error, refetch } = useKotaData();
  const { enabled, paused, setEnabled, setPaused } = useKota3d();
  const spots = useMemo(() => kotaSpots(data), [data]);
  const [selected, setSelected] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [webgl] = useState(hasWebGL);
  const show3d = enabled && webgl;
  const spot = spots.find((s) => s.key === selected) ?? null;
  const inMaket = show3d && !!spot;

  const select = (key: string | null) => {
    setSelected(key);
    if (key && show3d) {
      requestAnimationFrame(() =>
        stageRef.current?.scrollIntoView?.({ block: "end", behavior: "smooth" }),
      );
    }
  };

  if (error) return <ErrorState message="Gagal memuat Kota Deera." onRetry={refetch} />;

  const kpis: [string, string][] = [
    [fmtRpShort(data.kpi.totalRevenue), "Omset"],
    [fmtRpShort(data.kpi.totalProfit), "Laba kotor"],
    [`${fmtNumber(data.kpi.totalQty)} pcs`, "Terjual"],
    [fmtNumber(data.kpi.totalCustomer), "Pembeli"],
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-aurum-text-muted min-w-0">
          Sentuh bangunan untuk membuka laporannya.
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label="Tampilan 3D"
          onClick={() => setEnabled(!enabled)}
          className="flex-shrink-0 flex items-center gap-2 rounded-full bg-aurum-surface pl-3.5 pr-1.5 min-h-11 text-sm font-bold text-aurum-text"
        >
          3D
          <span
            className={`relative w-11 h-7 rounded-full transition-colors ${enabled ? "bg-aurum-accent" : "bg-aurum-surface-raised"}`}
          >
            <span
              className={`absolute top-[3px] left-[3px] w-[22px] h-[22px] rounded-full transition-transform ${
                enabled ? "translate-x-4 bg-aurum-surface" : "bg-aurum-text-muted"
              }`}
            />
          </span>
        </button>
      </div>

      {loading ? (
        <LoadingState variant="kpi" />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {kpis.map(([value, label], i) => (
            <div
              key={label}
              className={`${TILES[i]} text-aurum-on-tile rounded-[22px] p-3.5 min-w-0`}
            >
              <p className="text-xl sm:text-2xl font-extrabold leading-tight tabular-nums break-words">
                {value}
              </p>
              <p className="text-[13px] font-semibold opacity-80 mt-1">{label}</p>
            </div>
          ))}
        </div>
      )}

      <div
        ref={stageRef}
        className={`relative rounded-[28px] bg-aurum-surface overflow-hidden ${
          inMaket ? "h-[calc(100dvh-180px)] min-h-[520px] md:h-[720px]" : "h-[400px] md:h-[540px]"
        }`}
      >
        {loading ? (
          <p className="p-4 text-sm text-aurum-text-muted">Memuat kota</p>
        ) : show3d ? (
          <>
            <Suspense
              fallback={<p className="p-4 text-sm text-aurum-text-muted">Memuat kota 3D</p>}
            >
              <KotaScene
                data={data}
                spots={spots}
                selected={selected ?? ""}
                onSelect={select}
                paused={paused}
                focus={selected ? areaOf(selected) : null}
              />
            </Suspense>
            {spot && (
              <section
                aria-label={`Detail ${spot.name}`}
                className="absolute inset-x-0 bottom-0 top-[40%] flex flex-col rounded-t-[24px] bg-aurum-bg/95 backdrop-blur shadow-lg"
              >
                <div className="relative flex-shrink-0 flex items-center justify-end px-3 pt-2.5 pb-2">
                  <span className="h-1 w-10 rounded-full bg-aurum-border absolute left-1/2 -translate-x-1/2 top-1.5" />
                  <button
                    type="button"
                    onClick={() => select(null)}
                    className="flex-shrink-0 rounded-full bg-aurum-surface text-aurum-text text-sm font-bold px-4 min-h-10 shadow-sm"
                  >
                    Kembali
                  </button>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 pb-4">
                  <KotaDetail key={spot.key} spot={spot} />
                </div>
              </section>
            )}
            <button
              type="button"
              onClick={() => setPaused(!paused)}
              className="absolute right-3 top-3 rounded-full bg-aurum-surface text-aurum-text text-sm font-bold px-4 min-h-10 shadow-md"
            >
              {paused ? "Jalankan" : "Jeda"}
            </button>
          </>
        ) : (
          <KotaList spots={spots} selected={selected} onSelect={select} />
        )}
      </div>
      {show3d && !loading && (
        <p className="text-xs text-aurum-text-muted px-1">
          Geser ke samping untuk memutar kota. Matikan 3D kalau HP terasa berat.
        </p>
      )}
      {!webgl && enabled && (
        <p className="text-xs text-aurum-text-muted px-1">
          HP ini tidak bisa menampilkan 3D, jadi dipakai versi ringan.
        </p>
      )}

      {spot && !inMaket ? (
        <KotaDetail key={spot.key} spot={spot} />
      ) : (
        !loading &&
        !inMaket && (
          <section className="rounded-[22px] bg-aurum-surface p-4">
            <h2 className="text-base font-extrabold text-aurum-text mb-2">
              Yang langsung kelihatan
            </h2>
            {insights.length > 0 ? (
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-aurum-text">
                {insights.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-aurum-text-muted">Belum ada penjualan di periode ini.</p>
            )}
          </section>
        )
      )}
    </div>
  );
}
