import { Button, NumberField } from "@deera/shared/components/aurum";
import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import { useMemo, useState } from "react";
import {
  buildKode,
  cleanAngka,
  type ProduksiBatch,
  parseKode,
  useKaryawanPotong,
} from "../../produksi-record";
import type { CutInput } from "../hooks";
import type { Sampel } from "../schema";
import { type ProductLike, type QtyMap, qtyTotal, splitWarna, suggestKode } from "../utils";
import { chipCls, labelCls } from "./chip";

const KODE = /^D-\w+-[A-Z]+$/;
const fieldCls =
  "h-12 px-4 rounded-2xl border border-aurum-border bg-aurum-surface-raised font-body text-base text-aurum-text placeholder:text-aurum-text-muted focus:outline-none focus:border-aurum-accent";

export default function CutPanel({
  sampel,
  products,
  lastBatch,
  saving,
  onCut,
}: {
  sampel: Sampel;
  products: Array<ProductLike & { bahan?: string | null }>;
  lastBatch: ProduksiBatch | null;
  saving: boolean;
  onCut: (input: CutInput) => void;
}) {
  const { karyawanList } = useKaryawanPotong();
  const suggested = useMemo(() => {
    const own = parseKode(sampel.kode_produk ?? (sampel.is_repeat ? null : sampel.nama));
    if (own.angka) return { angka: own.angka, huruf: own.bahan };
    return suggestKode(products, sampel.bahan_items?.[0]?.nama_bahan);
  }, [products, sampel]);
  const [kodeEdit, setKodeEdit] = useState<{ angka?: string; huruf?: string }>({});
  const angka = kodeEdit.angka ?? suggested.angka;
  const huruf = kodeEdit.huruf ?? suggested.huruf;
  const [sizes, setSizes] = useState<string[]>(sampel.wo_sizes ?? []);
  const [warnaText, setWarnaText] = useState("");
  const [qty, setQty] = useState<QtyMap>({});
  const [fill, setFill] = useState("");
  const [tukangId, setTukangId] = useState<string | null>(null);
  const [upah, setUpah] = useState("");
  const [tried, setTried] = useState(false);

  const kode = buildKode(angka, huruf);
  const warna = splitWarna(warnaText);
  const columns = warna.length > 0 ? warna : ["_"];
  const total = qtyTotal(qty, sizes, columns);
  const exists = products.some((p) => p.kode === kode);
  const lastSizes = lastBatch?.sizes?.map((s) => s.size) ?? [];
  const lastUpah = Number(lastBatch?.upah_jahit) || 0;
  const problem = !KODE.test(kode)
    ? "Lengkapi kodenya dulu, misalnya D-118-RTW."
    : sizes.length === 0
      ? "Pilih ukurannya dulu."
      : total === 0
        ? "Isi jumlahnya dulu, minimal 1."
        : null;

  function setOne(size: string, color: string, value: string) {
    setQty((prev) => ({
      ...prev,
      [size]: { ...prev[size], [color]: value },
    }));
  }

  function fillAll() {
    if (!fill) return;
    setQty(
      Object.fromEntries(sizes.map((s) => [s, Object.fromEntries(columns.map((c) => [c, fill]))])),
    );
  }

  function submit() {
    setTried(true);
    if (problem) return;
    const tukang = karyawanList.find((k) => k.id === tukangId) ?? null;
    onCut({ angka, huruf, sizes, warna, qty, tukang, upahJahit: Number(upah) || 0 });
  }

  return (
    <div className="space-y-5 xl:space-y-0 xl:grid xl:grid-cols-2 xl:gap-5 xl:items-start">
      <h2 className="font-body text-xl font-bold leading-tight xl:col-span-2">
        Isi yang mau dipotong
      </h2>

      <div>
        <p className={labelCls}>Kode produk</p>
        <div className="flex items-center gap-2 font-body font-bold">
          <span>D</span>
          <input
            type="text"
            autoComplete="off"
            autoCapitalize="characters"
            value={angka}
            aria-label="Nomor kode"
            onChange={(e) => setKodeEdit((k) => ({ ...k, angka: cleanAngka(e.target.value) }))}
            className={`${fieldCls} w-24`}
          />
          <input
            value={huruf}
            aria-label="Huruf bahan"
            placeholder="RTW"
            onChange={(e) =>
              setKodeEdit((k) => ({
                ...k,
                huruf: e.target.value.toUpperCase().replace(/[^A-Z]/g, ""),
              }))
            }
            className={`${fieldCls} w-28`}
          />
        </div>
        <p className="mt-2 font-body text-sm text-aurum-text-muted">
          {exists
            ? `${kode} udah ada. Potongan ini masuk ke kode itu.`
            : "Nomornya saran dari kode terakhir, bisa diganti."}
        </p>
      </div>

      <div>
        <p className={labelCls}>Ukuran</p>
        <div role="group" aria-label="Ukuran potong" className="flex flex-wrap gap-2">
          {SIZE_PRESETS.map(({ size }) => (
            <button
              key={size}
              type="button"
              aria-pressed={sizes.includes(size)}
              className={chipCls(sizes.includes(size))}
              onClick={() =>
                setSizes((prev) =>
                  SIZE_PRESETS.map((s) => s.size).filter((s) =>
                    s === size ? !prev.includes(s) : prev.includes(s),
                  ),
                )
              }
            >
              {size}
            </button>
          ))}
        </div>
        {lastSizes.length > 0 && (
          <p className="mt-2 font-body text-sm text-aurum-text-muted">
            Model ini dulu dipotong {lastSizes.join(", ")}.
          </p>
        )}
      </div>

      <div className="xl:col-span-2">
        <label htmlFor="cut-warna" className={labelCls}>
          Warna, pisah pakai koma
        </label>
        <input
          id="cut-warna"
          value={warnaText}
          onChange={(e) => setWarnaText(e.target.value)}
          placeholder="Hitam, navy, maroon"
          className={`${fieldCls} w-full`}
        />
      </div>

      {sizes.length > 0 && (
        <div className="xl:col-span-2">
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <p className="flex-1 font-body text-sm font-bold text-aurum-text-muted">
              Jumlah, total {total} pcs
            </p>
            <NumberField
              kind="integer"
              value={fill}
              aria-label="Jumlah untuk semua"
              placeholder="20"
              onChange={setFill}
              className={`${fieldCls} w-20 text-center`}
            />
            <Button variant="outline" size="sm" disabled={!fill} onClick={fillAll}>
              Isi semua
            </Button>
          </div>
          <div className="space-y-3">
            {columns.map((color) => (
              <div key={color}>
                {color !== "_" && (
                  <p className="font-body text-sm font-bold text-aurum-text mb-1">{color}</p>
                )}
                <div className="flex gap-1.5">
                  {sizes.map((size) => (
                    <label
                      key={size}
                      className="flex-1 min-w-0 font-body text-xs font-semibold text-aurum-text-muted"
                    >
                      <span className="block min-h-8 leading-tight">{size}</span>
                      <NumberField
                        kind="integer"
                        value={qty[size]?.[color] ?? ""}
                        placeholder="0"
                        aria-label={color === "_" ? size : `${color} ${size}`}
                        onChange={(v) => setOne(size, color, v)}
                        className={`${fieldCls} w-full !px-1 text-center font-bold tabular-nums`}
                      />
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className={labelCls}>Tukang potong</p>
        {karyawanList.length === 0 ? (
          <p className="font-body text-sm text-aurum-text-muted">
            Belum ada tukang potong aktif di Finance, bagian Karyawan.
          </p>
        ) : (
          <div role="group" aria-label="Tukang potong" className="flex flex-wrap gap-2">
            {karyawanList.map((k) => (
              <button
                key={k.id}
                type="button"
                aria-pressed={tukangId === k.id}
                className={chipCls(tukangId === k.id)}
                onClick={() => setTukangId(tukangId === k.id ? null : k.id)}
              >
                {k.nama}
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        <label htmlFor="cut-upah" className={labelCls}>
          Upah jahit per potong, boleh nyusul
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <NumberField
            kind="money"
            id="cut-upah"
            value={upah}
            placeholder="25000"
            onChange={setUpah}
            className={`${fieldCls} w-36`}
          />
          {lastUpah > 0 && upah !== String(lastUpah) && (
            <Button variant="ghost" size="sm" onClick={() => setUpah(String(lastUpah))}>
              Pakai yang dulu, {lastUpah.toLocaleString("id-ID")}
            </Button>
          )}
        </div>
      </div>

      {tried && problem && (
        <p
          role="alert"
          className="xl:col-span-2 font-body text-sm font-semibold text-aurum-warning"
        >
          {problem}
        </p>
      )}
      <Button
        className="w-full xl:col-span-2 xl:w-auto xl:min-w-[240px] xl:justify-self-end"
        loading={saving}
        onClick={submit}
      >
        {total > 0 ? `Mulai potong ${total} pcs` : "Mulai potong"}
      </Button>
    </div>
  );
}
