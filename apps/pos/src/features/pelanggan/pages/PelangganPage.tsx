import { ConfirmDialog } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useState } from "react";
import type { LocalPelanggan } from "../../../lib/db";
import PelangganForm from "../components/PelangganForm";
import PelangganRiwayatModal from "../components/PelangganRiwayatModal";
import {
  addPelanggan,
  deletePelanggan,
  type PelangganInput,
  updatePelanggan,
  usePelanggan,
} from "../hooks";

export default function Pelanggan() {
  const { pelanggan, loading, reload } = usePelanggan();
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState("list");
  const [selected, setSelected] = useState<LocalPelanggan | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteConf, setDeleteConf] = useState<LocalPelanggan | null>(null);
  const [riwayatPelanggan, setRiwayatPelanggan] = useState<LocalPelanggan | null>(null);

  useBackButtonClose(!!deleteConf, () => setDeleteConf(null));

  const filtered = pelanggan.filter((p) => {
    const q = search.toLowerCase();
    return !q || p.nama.toLowerCase().includes(q) || (p.no_hp ?? "").includes(q);
  });

  async function handleAdd(data: PelangganInput) {
    setSaving(true);
    await addPelanggan(data);
    setSaving(false);
    setMode("list");
    reload();
  }

  async function handleEdit(data: PelangganInput) {
    setSaving(true);
    await updatePelanggan((selected as LocalPelanggan).id, data);
    setSaving(false);
    setMode("list");
    setSelected(null);
    reload();
  }

  async function handleDelete(id: string) {
    setSaving(true);
    await deletePelanggan(id);
    setSaving(false);
    setDeleteConf(null);
    reload();
  }

  if (mode === "add" || mode === "edit") {
    return (
      <div className="flex flex-col h-[calc(100dvh-108px)] overflow-y-auto bg-aurum-bg">
        <div className="bg-aurum-surface border-b-2 border-aurum-border px-4 py-4 flex items-center gap-3">
          <button
            onClick={() => {
              setMode("list");
              setSelected(null);
            }}
            className="text-aurum-text-muted hover:text-aurum-text text-lg leading-none"
          >
            ←
          </button>
          <h2 className="text-xl text-aurum-text">
            {mode === "add" ? "Tambah Pelanggan" : "Edit Pelanggan"}
          </h2>
        </div>
        <div className="p-4 max-w-lg">
          <PelangganForm
            initial={selected}
            onSave={mode === "add" ? handleAdd : handleEdit}
            onCancel={() => {
              setMode("list");
              setSelected(null);
            }}
            saving={saving}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100dvh-108px)] overflow-y-auto bg-aurum-bg">
      <div className="bg-aurum-surface border-b-2 border-aurum-border px-4 py-3 flex gap-2">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama atau no HP..."
          className="flex-1 bg-aurum-bg border-2 border-aurum-border px-4 py-3 text-base text-aurum-text focus:outline-none focus:border-aurum-accent transition placeholder:text-aurum-text-muted/70"
        />
        <button
          onClick={() => setMode("add")}
          className="px-5 py-3 bg-aurum-accent text-aurum-on-accent text-sm tracking-[0.15em] uppercase hover:bg-aurum-accent-hover transition flex-shrink-0"
        >
          Tambah
        </button>
      </div>

      <div className="px-4 py-3">
        <p className="text-sm text-aurum-text-muted">{pelanggan.length} pelanggan terdaftar</p>
      </div>

      <div className="px-4 pb-8 flex flex-col gap-2">
        {loading && <p className="text-center text-base text-aurum-text-muted py-10">Memuat...</p>}
        {!loading && filtered.length === 0 && (
          <p className="text-center text-base text-aurum-text-muted/70 py-10">
            {search ? "Pelanggan tidak ditemukan" : "Belum ada pelanggan"}
          </p>
        )}
        {filtered.map((p) => (
          <div
            key={p.id}
            className="bg-aurum-surface border-2 border-aurum-border px-4 py-4 flex items-start justify-between gap-3"
          >
            <div
              role="button"
              tabIndex={0}
              onClick={() => setRiwayatPelanggan(p)}
              onKeyDown={(e) => e.key === "Enter" && setRiwayatPelanggan(p)}
              className="min-w-0 flex-1 cursor-pointer"
              title="Lihat riwayat pembelian"
            >
              <p className="text-base font-medium text-aurum-text">{p.nama}</p>
              {p.no_hp && (
                <a
                  href={`tel:${p.no_hp}`}
                  onClick={(e) => e.stopPropagation()}
                  className="text-sm text-aurum-accent hover:underline mt-0.5 block"
                >
                  📱 {p.no_hp}
                </a>
              )}
              {p.alamat && (
                <p className="text-sm text-aurum-text-muted mt-0.5 truncate">{p.alamat}</p>
              )}
              <span className="text-xs text-aurum-text-muted/70 mt-1 block">
                Lihat riwayat &rsaquo;
              </span>
            </div>
            <div className="flex gap-2 flex-shrink-0">
              <button
                onClick={() => {
                  setSelected(p);
                  setMode("edit");
                }}
                className="px-3 py-2 border-2 border-aurum-border text-sm text-aurum-text hover:border-aurum-accent hover:text-aurum-accent transition"
              >
                Edit
              </button>
              <button
                onClick={() => setDeleteConf(p)}
                className="px-3 py-2 border-2 border-aurum-border text-sm text-aurum-text-muted hover:border-aurum-danger hover:text-aurum-danger transition"
              >
                ×
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={!!deleteConf}
        title="Hapus Pelanggan?"
        message={`${deleteConf?.nama ?? ""} akan dihapus dari database.`}
        confirmLabel="Ya, Hapus"
        danger
        loading={saving}
        onConfirm={() => deleteConf && handleDelete(deleteConf.id)}
        onCancel={() => setDeleteConf(null)}
      />

      {riwayatPelanggan && (
        <PelangganRiwayatModal
          pelanggan={riwayatPelanggan}
          onClose={() => setRiwayatPelanggan(null)}
        />
      )}
    </div>
  );
}
