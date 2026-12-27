import { Search } from "lucide-react";
import { useState } from "react";
import { Input, Label, Select } from "../../../shared/components/ui/Field";
import { cn } from "../../../shared/lib/utils";
import { type GenerateFormApi, type ProductOption, useProductSearch } from "../hooks";
import { Section } from "./Section";

const MODES = [
  { value: "produk", label: "Produk Jadi" },
  { value: "sampel", label: "Sampel" },
] as const;

export function ProductSection({ api }: { api: GenerateFormApi }) {
  const { form } = api;
  const [search, setSearch] = useState("");
  const { products, searching, error } = useProductSearch(search, form.pickerMode === "produk");
  const [picked, setPicked] = useState<ProductOption | null>(null);
  const selected = form.productKode && picked?.kode === form.productKode ? picked : null;
  const warnaOptions = selected?.warna ?? [];

  return (
    <Section title="Produk">
      <div className="mb-4 inline-flex flex-wrap gap-1 rounded-full bg-aurum-bg p-1">
        {MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            aria-pressed={form.pickerMode === m.value}
            onClick={() => api.setPickerMode(m.value)}
            className={cn(
              "min-h-10 rounded-full px-4 text-sm font-semibold transition-colors",
              form.pickerMode === m.value
                ? "bg-aurum-dock text-white"
                : "text-aurum-text-muted hover:text-aurum-text",
            )}
          >
            {m.label}
          </button>
        ))}
      </div>

      {form.pickerMode === "produk" && (
        <>
          <div className="relative mb-3 max-w-sm">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-aurum-text-muted" />
            <Input
              aria-label="Cari produk"
              placeholder="Cari kode atau nama produk"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="rounded-full pl-10"
            />
          </div>
          {selected && (
            <p className="mb-2 text-sm text-aurum-text">
              Terpilih: <span className="font-bold">{selected.kode}</span> · {selected.nama}
            </p>
          )}
          {error ? (
            <p className="text-sm text-aurum-danger">
              Daftar produk gagal dimuat. Coba muat ulang halaman.
            </p>
          ) : products.length === 0 ? (
            <p className="text-sm text-aurum-text-muted">
              {searching ? "Mencari produk..." : "Produk tidak ditemukan."}
            </p>
          ) : (
            <div className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3 lg:grid-cols-4">
              {products.map((p) => (
                <button
                  key={p.kode}
                  type="button"
                  aria-pressed={form.productKode === p.kode}
                  onClick={() => {
                    setPicked(p);
                    api.selectProduct(p);
                  }}
                  className={cn(
                    "flex min-w-0 items-center gap-2 rounded-[var(--radius-md)] border-2 p-2 text-left transition-colors",
                    form.productKode === p.kode
                      ? "border-aurum-text bg-aurum-lime text-aurum-on-tile"
                      : "border-transparent bg-aurum-bg hover:border-aurum-border-strong",
                  )}
                >
                  {p.image ? (
                    <img
                      src={p.image}
                      alt=""
                      className="h-11 w-11 flex-shrink-0 rounded-[var(--radius-sm)] object-cover"
                    />
                  ) : (
                    <span className="h-11 w-11 flex-shrink-0 rounded-[var(--radius-sm)] bg-aurum-surface" />
                  )}
                  <span className="min-w-0">
                    <span className="block text-xs font-bold">{p.kode}</span>
                    <span className="block truncate text-xs opacity-70">{p.nama}</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      <div className="mt-4 max-w-xs">
        <Label htmlFor="generate-warna">Warna foto utama</Label>
        {warnaOptions.length > 0 ? (
          <Select
            id="generate-warna"
            value={form.productWarna}
            onChange={(e) => api.setProductWarna(e.target.value)}
          >
            {warnaOptions.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </Select>
        ) : (
          <Input
            id="generate-warna"
            placeholder="Contoh: HITAM (boleh kosong)"
            value={form.productWarna}
            onChange={(e) => api.setProductWarna(e.target.value)}
          />
        )}
      </div>
    </Section>
  );
}
