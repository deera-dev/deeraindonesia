import {
  Button,
  ConfirmDialog,
  EmptyState,
  FilterBar,
  Modal,
  PageHeader,
  PhotoRow,
  RowList,
  RowMeta,
} from "@deera/shared/components/aurum";
import { useSearchTarget } from "@deera/shared/features/search/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { Plus } from "lucide-react";
import { useState } from "react";
import type { LocalPelanggan } from "../../../lib/db";
import PelangganActions from "../components/PelangganActions";
import PelangganForm from "../components/PelangganForm";
import PelangganRiwayatModal from "../components/PelangganRiwayatModal";
import PelangganTable from "../components/PelangganTable";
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
  const wide = useWideScreen(TABLE_WIDTH);
  const [riwayatPelanggan, setRiwayatPelanggan] = useState<LocalPelanggan | null>(null);

  useSearchTarget(
    "/pelanggan",
    ({ open, create }) => {
      if (create) setForm({ mode: "add" });
      setRiwayatPelanggan(pelanggan.find((p) => p.id === open) ?? null);
    },
    !loading,
  );

  // Fresh after an edit made while the history stands beside the list.
  const opened =
    riwayatPelanggan && (pelanggan.find((p) => p.id === riwayatPelanggan.id) ?? riwayatPelanggan);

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

  function askDelete(target: LocalPelanggan) {
    setForm(null);
    setDeleteConf(target);
  }

  async function handleDelete(id: string) {
    setSaving(true);
    try {
      await deletePelanggan(id);
      setDeleteConf(null);
      setRiwayatPelanggan((open) => (open?.id === id ? null : open));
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
        count={loading ? undefined : pelanggan.length}
        action={
          <Button onClick={() => setForm({ mode: "add" })}>
            <Plus size={18} aria-hidden="true" />
            Tambah
          </Button>
        }
      />

      <div className="px-4 pb-2">
        <FilterBar
          search={search}
          onSearch={setSearch}
          placeholder="Cari nama atau no HP"
          words={pelanggan.map((p) => p.nama)}
        />
      </div>

      <div className="px-4 pb-8">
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
        ) : wide ? (
          <PelangganTable
            pelanggan={filtered}
            openId={opened?.id ?? null}
            onOpen={setRiwayatPelanggan}
            onEdit={(p) => setForm({ mode: "edit", pelanggan: p })}
          />
        ) : (
          <RowList className="!gap-1.5">
            {filtered.map((p) => (
              <PhotoRow
                key={p.id}
                showPhoto={false}
                className="!py-1 !pl-4 !pr-1.5"
                title={p.nama}
                onOpen={() => setRiwayatPelanggan(p)}
                action={
                  <PelangganActions
                    pelanggan={p}
                    onEdit={() => setForm({ mode: "edit", pelanggan: p })}
                  />
                }
              >
                {(p.alamat || p.no_hp) && <RowMeta truncate>{p.alamat || p.no_hp}</RowMeta>}
              </PhotoRow>
            ))}
          </RowList>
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
            onDelete={form.mode === "edit" ? () => askDelete(form.pelanggan) : undefined}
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

      {opened && (
        <PelangganRiwayatModal pelanggan={opened} onClose={() => setRiwayatPelanggan(null)} />
      )}
    </div>
  );
}
