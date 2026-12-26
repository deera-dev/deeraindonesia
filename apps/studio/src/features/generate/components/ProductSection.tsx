import { Search } from "lucide-react";
import { useState } from "react";
import { Input, Label, Select } from "../../../shared/components/ui/Field";
import { cn } from "../../../shared/lib/utils";
import { type GenerateFormApi, type ProductOption, useProductSearch } from "../hooks";
import { Section } from "./Section";

const MODES = [
  { value: "produk", label: "Produk Jadi" },
  { value: "sampel", label: "Sampel (belum ada kode)" },
] as const;

export function ProductSection({ api }: { api: GenerateFormApi }) {
  const { form } = api;
  const [search, setSearch] = useState("");
  const { products, searching, error } = useProductSearch(search, form.pickerMode === "produk");
  const [picked, setPicked] = useState<ProductOption | null>(null);
  const selected = form.productKode && picked?.kode === form.productKode ? picked : null;
  const warnaOptions = selected?.warna ?? [];

  return (
    <Section
      title="Produk"
      hint="Produk jadi dicatat dengan kodenya. Sampel akan diberi nomor GEN otomatis."
    >
      <div className="mb-4 flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            aria-pressed={form.pickerMode === m.value}
            onClick={() => api.setPickerMode(m.value)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-sm transition-colors",
              form.pickerMode === m.value
                ? "border-aurum-accent text-aurum-accent"
                : "border-aurum-border text-aurum-text-muted hover:text-aurum-text",
            )}
          >
            {m.label}
          </button>
        ))}
      </div>

      {form.pickerMode === "produk" && (
        <>
          <div className="relative mb-3 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-aurum-text-muted" />
            <Input
              aria-label="Cari produk"
              placeholder="Cari kode atau nama produk"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          {selected && (
            <p className="mb-2 text-sm text-aurum-text">
              Terpilih: <span className="text-aurum-accent-hover">{selected.kode}</span> ·{" "}
              {selected.nama}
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
            <div className="flex max-h-72 flex-wrap gap-2 overflow-y-auto">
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
                    "flex w-44 items-center gap-2 rounded-lg border p-2 text-left transition-colors",
                    form.productKode === p.kode
                      ? "border-aurum-accent bg-aurum-accent/[0.06]"
                      : "border-aurum-border hover:border-aurum-accent/50",
                  )}
                >
                  {p.image ? (
                    <img
                      src={p.image}
                      alt=""
                      className="h-10 w-10 flex-shrink-0 rounded object-cover"
                    />
                  ) : (
                    <span className="h-10 w-10 flex-shrink-0 rounded bg-white/[0.05]" />
                  )}
                  <span className="min-w-0">
                    <span className="block text-xs font-medium text-aurum-text">{p.kode}</span>
                    <span className="block truncate text-xs text-aurum-text-muted">{p.nama}</span>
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
