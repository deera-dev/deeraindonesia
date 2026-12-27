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
  const [qty, setQty] = useState(1);
  const [harga, setHarga] = useState("");
  const [warnaQty, setWarnaQty] = useState<Record<string, number>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products.slice(0, 30);
    return products
      .filter((p) => p.kode.toLowerCase().includes(q) || (p.nama ?? "").toLowerCase().includes(q))
      .slice(0, 20);
  }, [products, search]);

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
    onAdd({ product: p, size, harga: parseInt(harga) || 0, qty, warnaQty });
    reset();
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-3 w-full py-2.5 border-2 border-dashed border-aurum-border text-sm text-aurum-text-muted hover:border-aurum-accent hover:text-aurum-accent transition"
      >
        + Tambah Produk
      </button>
    );
  }

  const p = kode ? products.find((x) => x.kode === kode) : undefined;
  const isWarnaProduct = !!p && Array.isArray(p.warna) && p.warna.length > 0;

  return (
    <div className="border border-aurum-border mt-3 p-3 space-y-3 bg-aurum-surface-raised">
      <p className="text-sm font-semibold text-aurum-text">Tambah Produk</p>
      <input
        type="text"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setKode(null);
          setSize(null);
        }}
        placeholder="Cari kode atau nama produk..."
        className="w-full bg-aurum-bg border border-aurum-border px-3 py-2 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition placeholder:text-aurum-text-muted/70"
      />
      {!kode && filtered.length > 0 && (
        <div className="max-h-40 overflow-y-auto border border-aurum-border divide-y divide-aurum-border">
          {filtered.map((prod) => (
            <button
              key={prod.kode}
              type="button"
              onClick={() => selectKode(prod.kode)}
              className="w-full text-left px-3 py-2 text-sm hover:bg-aurum-accent-soft transition"
            >
              <span className="font-mono font-bold text-aurum-text">{prod.kode}</span>
              {prod.nama && <span className="text-aurum-text-muted ml-2 text-xs">{prod.nama}</span>}
            </button>
          ))}
        </div>
      )}
      {p && (
        <div className="space-y-2">
          <p className="text-sm font-bold text-aurum-accent">{p.kode}</p>
          {!size ? (
            <div className="grid grid-cols-2 gap-1.5">
              {(p.variants ?? []).map((v) => (
                <button
                  key={v.size}
                  type="button"
                  onClick={() => selectSize(v)}
                  className="border border-aurum-border px-3 py-2 text-sm text-left hover:border-aurum-accent transition"
                >
                  <span className="font-semibold">{v.size}</span>
                  <span className="text-xs text-aurum-text-muted ml-1">
                    Rp {(v.harga ?? 0).toLocaleString("id-ID")}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-aurum-text-muted">{size}</p>
              <div className="flex items-center gap-3">
                {!isWarnaProduct && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="w-8 h-8 border border-aurum-border flex items-center justify-center text-lg"
                    >
                      −
                    </button>
                    <span className="w-8 text-center font-bold">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => q + 1)}
                      className="w-8 h-8 border border-aurum-border flex items-center justify-center text-lg"
                    >
                      +
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-1 flex-1">
                  <span className="text-xs text-aurum-text-muted">Rp</span>
                  <input
                    type="number"
                    value={harga}
                    onChange={(e) => setHarga(e.target.value)}
                    className="flex-1 min-w-0 bg-aurum-bg border border-aurum-border px-2 py-1.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent"
                  />
                </div>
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
                <button
                  type="button"
                  onClick={confirm}
                  disabled={isWarnaProduct && Object.values(warnaQty).every((q) => !q)}
                  className="flex-1 py-2 bg-aurum-accent text-aurum-on-accent text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  + Tambahkan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSize(null);
                    setKode(null);
                    setWarnaQty({});
                  }}
                  className="px-3 py-2 border border-aurum-border text-sm text-aurum-text-muted"
                >
                  Batal
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      <button
        type="button"
        onClick={() => {
          setOpen(false);
          setKode(null);
          setSearch("");
        }}
        className="text-xs text-aurum-text-muted underline"
      >
        Tutup
      </button>
    </div>
  );
}
