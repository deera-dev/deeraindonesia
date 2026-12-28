import {
  Button,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  PageHeader,
} from "@deera/shared/components/aurum";
import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { Pencil, Phone, Plus, Trash2 } from "lucide-react";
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

type FormState = { mode: "add" } | { mode: "edit"; pelanggan: LocalPelanggan } | null;

export default function Pelanggan() {
  const { pelanggan, loading, reload } = usePelanggan();
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<FormState>(null);
  const [saving, setSaving] = useState(false);
  const [deleteConf, setDeleteConf] = useState<LocalPelanggan | null>(null);
  const [riwayatPelanggan, setRiwayatPelanggan] = useState<LocalPelanggan | null>(null);

  useSearchTarget(
    "/pelanggan",
    ({ open, create }) => {
      if (create) setForm({ mode: "add" });
      setRiwayatPelanggan(pelanggan.find((p) => p.id === open) ?? null);
    },
    !loading,
  );

  const q = search.trim().toLowerCase();
  const filtered = pelanggan.filter(
    (p) => !q || p.nama.toLowerCase().includes(q) || (p.no_hp ?? "").includes(q),
  );

  async function handleSave(data: PelangganInput) {
    setSaving(true);
    try {
      if (form?.mode === "edit") await updatePelanggan(form.pelanggan.id, data);
      else await addPelanggan(data);
      toast.success(form?.mode === "edit" ? "Data pelanggan disimpan." : "Pelanggan ditambahkan.");
      setForm(null);
      reload();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setSaving(true);
    try {
      await deletePelanggan(id);
      setDeleteConf(null);
      toast.success("Pelanggan dihapus.");
      reload();
    } catch (err) {
      toast.error(friendlyError("menghapus pelanggan", err));
    }
    setSaving(false);
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-y-auto bg-aurum-bg">
      <PageHeader
        title="Pelanggan"
        description={loading ? undefined : `${pelanggan.length} pelanggan terdaftar`}
        action={
          <Button onClick={() => setForm({ mode: "add" })}>
            <Plus size={18} aria-hidden="true" />
            Tambah
          </Button>
        }
      />

      <div className="px-4 py-3">
        <Input
          type="search"
          aria-label="Cari pelanggan"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama atau no HP"
        />
      </div>

      <div className="px-4 pb-8 flex flex-col gap-2">
        {loading ? (
          <p className="text-center text-base text-aurum-text-muted py-10">Memuat...</p>
        ) : filtered.length === 0 ? (
          <EmptyState
            message={search ? "Pelanggan tidak ditemukan." : "Belum ada pelanggan."}
            action={
              search
                ? undefined
                : { label: "Tambah Pelanggan", onClick: () => setForm({ mode: "add" }) }
            }
          />
        ) : (
          filtered.map((p) => (
            <div
              key={p.id}
              className="bg-aurum-surface border border-transparent rounded-[22px] px-4 py-3 flex items-start gap-3"
            >
              <button
                type="button"
                onClick={() => setRiwayatPelanggan(p)}
                className="min-w-0 flex-1 text-left"
              >
                <p className="text-base font-semibold text-aurum-text">{p.nama}</p>
                {p.alamat && (
                  <p className="text-sm text-aurum-text-muted break-words">{p.alamat}</p>
                )}
                <p className="text-sm text-aurum-accent mt-0.5">Lihat riwayat belanja</p>
              </button>
              <div className="flex items-center gap-1 shrink-0">
                {p.no_hp && (
                  <a
                    href={`tel:${p.no_hp}`}
                    aria-label={`Telepon ${p.no_hp}`}
                    className="w-11 h-11 flex items-center justify-center rounded-full text-aurum-accent hover:bg-aurum-surface-raised"
                  >
                    <Phone size={20} aria-hidden="true" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setForm({ mode: "edit", pelanggan: p })}
                  aria-label={`Ubah ${p.nama}`}
                  className="w-11 h-11 flex items-center justify-center rounded-full text-aurum-text-muted hover:bg-aurum-surface-raised hover:text-aurum-text"
                >
                  <Pencil size={20} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteConf(p)}
                  aria-label={`Hapus ${p.nama}`}
                  className="w-11 h-11 flex items-center justify-center rounded-full text-aurum-text-muted hover:bg-aurum-danger-soft hover:text-aurum-danger"
                >
                  <Trash2 size={20} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {form && (
        <Modal
          open
          title={form.mode === "add" ? "Tambah Pelanggan" : "Ubah Pelanggan"}
          onClose={() => !saving && setForm(null)}
        >
          <PelangganForm
            initial={form.mode === "edit" ? form.pelanggan : null}
            onSave={handleSave}
            onCancel={() => setForm(null)}
            saving={saving}
          />
        </Modal>
      )}

      <ConfirmDialog
        open={!!deleteConf}
        title="Hapus pelanggan?"
        message={`${deleteConf?.nama ?? ""} dihapus dari daftar pelanggan.`}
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
