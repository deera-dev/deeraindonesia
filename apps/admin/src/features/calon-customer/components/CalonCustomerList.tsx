import {
  ConfirmDialog,
  EmptyState,
  FilterBar,
  PhotoRow,
  RowList,
  RowMeta,
} from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useMemo, useState } from "react";
import WaButton from "../../../shared/components/WaButton";
import { useCalonCustomerListQuery, useDeleteCalonCustomerMutation } from "../hooks";
import type { CalonCustomer } from "../schema";
import CalonCustomerFormModal from "./CalonCustomerFormModal";
import CalonCustomerTable from "./CalonCustomerTable";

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
  const showTable = useWideScreen(TABLE_WIDTH);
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

      {filtered.length > 0 && showTable && (
        <CalonCustomerTable rows={filtered} selectedId={editing?.id} onEdit={setEditing} />
      )}
      {filtered.length > 0 && !showTable && (
        <RowList>
          {filtered.map((c) => (
            <div key={c.id} data-record={c.id} className="rounded-[22px]">
              <PhotoRow
                showPhoto={false}
                className="pl-4"
                title={c.nama}
                openLabel={`Ubah ${c.nama}`}
                onOpen={() => setEditing(c)}
                action={<WaButton nama={c.nama} noHp={c.no_hp} />}
              >
                <RowMeta>{c.no_hp || "Belum ada no HP"}</RowMeta>
                {c.catatan && <RowMeta truncate>{c.catatan}</RowMeta>}
                <span className="block font-body text-sm font-bold text-aurum-accent underline underline-offset-4">
                  Ubah
                </span>
              </PhotoRow>
            </div>
          ))}
        </RowList>
      )}

      {formOpen && (
        <CalonCustomerFormModal
          initial={editing}
          onClose={closeForm}
          onSaved={closeForm}
          onDelete={(c) => {
            closeForm();
            setConfirmDelete(c);
          }}
        />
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
