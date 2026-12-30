import {
  Button,
  choiceChipClass,
  fieldInputClass,
  NumberField,
  NumberStepper,
  PhotoRow,
  RowMeta,
} from "@deera/shared/components/aurum";
import { useFieldPicks } from "@deera/shared/hooks/useFieldPicks";
import { formatHarga } from "@deera/shared/lib/constants";
import { matchWords } from "@deera/shared/lib/suggest";
import { useMemo, useState } from "react";
import { getStokWarna } from "../../../shared/lib/salesUtils";
import type { PosLocation, PosProduct, ProductVariant } from "../../../shared/types";
import EditAddItemWarnaPicker from "./EditAddItemWarnaPicker";
import type { AddItemSpec } from "./editSaleUtils";

export default function EditAddProduct({
  products,
  saleLocation,
  onAdd,
}: {
  products: PosProduct[];
  saleLocation: PosLocation;
  onAdd: (spec: AddItemSpec) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [kode, setKode] = useState<string | null>(null);
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState<number | null>(1);
  const [harga, setHarga] = useState("");
  const [warnaQty, setWarnaQty] = useState<Record<string, number>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products.slice(0, 30);
    return products
      .filter((p) => p.kode.toLowerCase().includes(q) || (p.bahan ?? "").toLowerCase().includes(q))
      .slice(0, 20);
  }, [products, search]);

  const searchRef = useFieldPicks(
    matchWords([...products.map((p) => p.kode), ...products.map((p) => p.bahan)], search),
  );

  function selectKode(next: string) {
    setKode(next);
    setSize(null);
    setQty(1);
    setHarga("");
    setWarnaQty({});
  }

  function selectSize(v: ProductVariant) {
    setSize(v.size);
    setHarga(String(v.harga ?? ""));
    setQty(1);
    setWarnaQty({});
  }

  function setWarnaQtyFor(warnaName: string, next: number) {
    setWarnaQty((prev) => {
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[warnaName];
        return copy;
      }
      return { ...prev, [warnaName]: next };
    });
  }

  function selectAllWarna(p: PosProduct) {
    setWarnaQty((prev) => {
      const next = { ...prev };
      for (const w of p.warna as string[]) {
        const stok = getStokWarna(p, size as string, w, saleLocation);
        if (stok <= 0) continue;
        next[w] = Math.min(stok, (prev[w] ?? 0) + 1);
      }
      return next;
    });
  }

  function reset() {
    setKode(null);
    setSize(null);
    setSearch("");
    setQty(1);
    setHarga("");
    setWarnaQty({});
    setOpen(false);
  }

  function confirm() {
    const p = products.find((x) => x.kode === kode);
    if (!p || !size) return;
    const isWarnaProduct = Array.isArray(p.warna) && p.warna.length > 0;
    if (isWarnaProduct && !Object.values(warnaQty).some((q) => q > 0)) return;
    onAdd({ product: p, size, harga: parseInt(harga) || 0, qty: qty ?? 1, warnaQty });
    reset();
  }

  function close() {
    setOpen(false);
    setKode(null);
    setSearch("");
  }

  function backToList() {
    setSize(null);
    setKode(null);
    setWarnaQty({});
  }

  if (!open) {
    return (
      <Button variant="outline" className="mt-3 w-full" onClick={() => setOpen(true)}>
        + Tambah Produk
      </Button>
    );
  }

  const p = kode ? products.find((x) => x.kode === kode) : undefined;
  const isWarnaProduct = !!p && Array.isArray(p.warna) && p.warna.length > 0;

  return (
    <section
      aria-label="Tambah Produk"
      className="mt-3 p-2 space-y-2 rounded-[22px] bg-aurum-bg font-body"
    >
      <div className="flex items-center gap-1">
        <input
          ref={searchRef}
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setKode(null);
            setSize(null);
          }}
          placeholder="Cari kode atau bahan..."
          aria-label="Cari produk"
          className={`${fieldInputClass} !bg-aurum-surface`}
        />
        <button
          type="button"
          onClick={close}
          className="shrink-0 min-h-11 px-2 text-sm font-bold text-aurum-accent"
        >
          Tutup
        </button>
      </div>
      {!kode && filtered.length > 0 && (
        <div className="max-h-64 overflow-y-auto space-y-1">
          {filtered.map((prod) => (
            <PhotoRow
              key={prod.kode}
              compact
              className="!p-1.5"
              photo={prod.image}
              title={prod.kode}
              onOpen={() => selectKode(prod.kode)}
            >
              {prod.bahan && <RowMeta truncate>{prod.bahan}</RowMeta>}
            </PhotoRow>
          ))}
        </div>
      )}
      {p && (
        <PhotoRow
          compact
          className="!p-0 !rounded-none !bg-transparent"
          photo={p.image}
          title={p.kode}
          note={size}
        />
      )}
      {p && !size && (
        <div className="flex flex-wrap gap-2">
          {(p.variants ?? []).map((v) => (
            <button
              key={v.size}
              type="button"
              onClick={() => selectSize(v)}
              className={choiceChipClass(false)}
            >
              <span>{v.size}</span>
              <span className="font-semibold text-aurum-text-muted">
                Rp {formatHarga(v.harga) || "0"}
              </span>
            </button>
          ))}
        </div>
      )}
      {p && size && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            {!isWarnaProduct && (
              <NumberStepper
                label={`${p.kode} ${size}`}
                value={qty}
                min={1}
                placeholder="1"
                onChange={setQty}
              />
            )}
            <span className="text-sm font-semibold text-aurum-text-muted">Rp</span>
            <NumberField
              kind="money"
              aria-label={`Harga ${p.kode} ${size}`}
              value={harga}
              onChange={setHarga}
              className={`${fieldInputClass} !bg-aurum-surface min-w-0`}
            />
          </div>
          {isWarnaProduct && (
            <EditAddItemWarnaPicker
              product={p}
              size={size}
              location={saleLocation}
              selected={warnaQty}
              onSetQty={setWarnaQtyFor}
              onSelectAll={() => selectAllWarna(p)}
              onReset={() => setWarnaQty({})}
            />
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={backToList}>
              Batal
            </Button>
            <Button
              className="flex-1"
              onClick={confirm}
              disabled={isWarnaProduct && Object.values(warnaQty).every((q) => !q)}
            >
              + Tambahkan
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
