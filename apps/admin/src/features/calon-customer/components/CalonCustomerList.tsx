import { Button, ConfirmDialog, EmptyState, FilterBar } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useMemo, useState } from "react";
import { useCalonCustomerListQuery, useDeleteCalonCustomerMutation } from "../hooks";
import type { CalonCustomer } from "../schema";
import CalonCustomerFormModal from "./CalonCustomerFormModal";

export interface CalonCustomerListProps {
  adding?: boolean;
  onAddingChange?: (open: boolean) => void;
}

export default function CalonCustomerList({
  adding = false,
  onAddingChange,
}: CalonCustomerListProps) {
  const { data: list = [], isLoading } = useCalonCustomerListQuery();
  const deleteMutation = useDeleteCalonCustomerMutation();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<CalonCustomer | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<CalonCustomer | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) => c.nama.toLowerCase().includes(q) || (c.no_hp ?? "").toLowerCase().includes(q),
    );
  }, [list, search]);

  const formOpen = adding || !!editing;
  const closeForm = () => {
    setEditing(null);
    onAddingChange?.(false);
  };

  async function handleDelete() {
    if (!confirmDelete) return;
    try {
      await deleteMutation.mutateAsync(confirmDelete.id);
      toast.success(`${confirmDelete.nama} dihapus dari calon pelanggan.`);
      setConfirmDelete(null);
    } catch (err) {
      toast.error(friendlyError("menghapus calon pelanggan", err));
    }
  }

  if (isLoading) {
    return <p className="font-body text-base text-aurum-text-muted py-12 text-center">Memuat...</p>;
  }

  return (
    <div className="space-y-4">
      {list.length > 0 && (
        <FilterBar search={search} onSearch={setSearch} placeholder="Cari nama atau no HP" />
      )}

      {list.length === 0 && (
        <EmptyState
          message="Belum ada calon pelanggan. Catat orang yang tertarik supaya bisa dihubungi lagi."
          action={{ label: "+ Tambah Calon", onClick: () => onAddingChange?.(true) }}
        />
      )}
      {list.length > 0 && filtered.length === 0 && (
        <EmptyState message="Calon pelanggan tidak ditemukan." />
      )}

      {filtered.length > 0 && (
        <div className="grid grid-cols-1 xl:grid-cols-2 2xl:grid-cols-3 gap-3">
          {filtered.map((c) => (
            <div
              key={c.id}
              data-record={c.id}
              className="flex items-center gap-3 rounded-lg px-4 py-3 bg-aurum-surface border border-transparent"
            >
              <div className="min-w-0 flex-1">
                <p className="font-body text-base font-semibold text-aurum-text truncate">
                  {c.nama}
                </p>
                <p className="text-sm text-aurum-text-muted truncate">
                  {c.no_hp || "Belum ada no HP"}
                </p>
                {c.catatan && (
                  <p className="text-sm text-aurum-text-muted truncate mt-0.5">{c.catatan}</p>
                )}
              </div>
              <Button variant="ghost" size="sm" onClick={() => setEditing(c)}>
                Ubah
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(c)}>
                Hapus
              </Button>
            </div>
          ))}
        </div>
      )}

      {formOpen && (
        <CalonCustomerFormModal initial={editing} onClose={closeForm} onSaved={closeForm} />
      )}

      <ConfirmDialog
        open={!!confirmDelete}
        title="Hapus calon pelanggan?"
        message={`${confirmDelete?.nama ?? ""} akan dihapus dari daftar calon pelanggan. Riwayat WA Massal yang sudah terkirim tidak ikut terhapus.`}
        confirmLabel="Hapus"
        danger
        loading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
