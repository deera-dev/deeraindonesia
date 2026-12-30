import {
  Button,
  ConfirmDialog,
  Modal,
  OverflowMenu,
  PhotoRow,
  RowMeta,
} from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import {
  useCreateMessageTemplateMutation,
  useDeleteMessageTemplateMutation,
  useMessageTemplatesQuery,
  useUpdateMessageTemplateMutation,
} from "../hooks";
import type { MessageTemplate } from "../schema";

export default function BlastTemplatePicker({
  onPick,
}: {
  onPick: (pesan: string, nama: string) => void;
}) {
  const { data: templates = [], isLoading } = useMessageTemplatesQuery();
  const createMutation = useCreateMessageTemplateMutation();
  const updateMutation = useUpdateMessageTemplateMutation();
  const deleteMutation = useDeleteMessageTemplateMutation();

  const [editing, setEditing] = useState<MessageTemplate | "new" | null>(null);
  const [formNama, setFormNama] = useState("");
  const [formPesan, setFormPesan] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<MessageTemplate | null>(null);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState<string | null>(null);

  const saving = createMutation.isPending || updateMutation.isPending;
  useBackButtonClose(!!editing, () => !saving && setEditing(null));

  function openNew() {
    setFormNama("");
    setFormPesan("");
    setError("");
    setEditing("new");
  }

  function openEdit(tpl: MessageTemplate) {
    setFormNama(tpl.nama);
    setFormPesan(tpl.pesan);
    setError("");
    setEditing(tpl);
  }

  async function handleSaveForm() {
    try {
      if (editing === "new") {
        await createMutation.mutateAsync({ nama: formNama, pesan: formPesan });
      } else if (editing) {
        await updateMutation.mutateAsync({
          id: editing.id,
          patch: { nama: formNama, pesan: formPesan },
        });
      }
      setEditing(null);
    } catch (err: unknown) {
      setError(friendlyError("menyimpan template", err));
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return;
    try {
      await deleteMutation.mutateAsync(confirmDelete.id);
      setConfirmDelete(null);
    } catch (err) {
      toast.error(friendlyError("menghapus template", err));
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-body text-base font-extrabold text-aurum-text">Pilih template</h2>
        <Button variant="ghost" size="sm" onClick={openNew}>
          + Template Baru
        </Button>
      </div>

      {isLoading && <p className="text-sm text-aurum-text-muted">Memuat template...</p>}

      <div className="space-y-2">
        {templates.map((tpl) => (
          <PhotoRow
            key={tpl.id}
            showPhoto={false}
            className="pl-4"
            title={tpl.nama}
            pressed={picked === tpl.id}
            selected={picked === tpl.id}
            onOpen={() => {
              setPicked(tpl.id);
              onPick(tpl.pesan, tpl.nama);
            }}
            aside={
              <span className="text-sm text-aurum-accent underline underline-offset-4">
                {picked === tpl.id ? "Dipakai" : "Pakai"}
              </span>
            }
            action={
              <OverflowMenu
                label={`Menu template ${tpl.nama}`}
                items={[
                  { key: "ubah", label: "Ubah", onClick: () => openEdit(tpl) },
                  {
                    key: "hapus",
                    label: "Hapus",
                    destructive: true,
                    onClick: () => setConfirmDelete(tpl),
                  },
                ]}
              />
            }
          >
            <RowMeta truncate>
              <span className="lg:whitespace-normal lg:line-clamp-3">
                {tpl.pesan.replace(/\n/g, " ")}
              </span>
            </RowMeta>
          </PhotoRow>
        ))}
        {!isLoading && templates.length === 0 && (
          <p className="text-sm text-aurum-text-muted py-2">
            Belum ada template. Buat lewat "+ Template Baru".
          </p>
        )}
      </div>

      <Modal
        open={!!editing}
        title={editing === "new" ? "Template Baru" : "Ubah Template"}
        onClose={() => {
          if (!saving) setEditing(null);
        }}
        footer={
          <div className="flex gap-2 w-full">
            <Button
              variant="outline"
              size="lg"
              className="flex-1"
              onClick={() => setEditing(null)}
              disabled={saving}
            >
              Batal
            </Button>
            <Button size="lg" className="flex-1" onClick={handleSaveForm} loading={saving}>
              Simpan Template
            </Button>
          </div>
        }
      >
        <div className="space-y-3">
          <div>
            <label
              htmlFor="blast-template-nama"
              className="block text-sm font-body text-aurum-text-muted mb-1"
            >
              Nama Template
            </label>
            <input
              id="blast-template-nama"
              type="text"
              value={formNama}
              onChange={(e) => setFormNama(e.target.value)}
              placeholder="Mis. Follow-up Belum Direspon"
              className="w-full h-11 rounded-lg bg-aurum-bg border border-aurum-border px-3 text-base text-aurum-text focus:outline-none focus:border-aurum-accent transition"
            />
          </div>
          <div>
            <label
              htmlFor="blast-template-pesan"
              className="block text-sm font-body text-aurum-text-muted mb-1"
            >
              Isi Pesan
            </label>
            <textarea
              id="blast-template-pesan"
              value={formPesan}
              onChange={(e) => setFormPesan(e.target.value)}
              rows={10}
              className="w-full rounded-lg bg-aurum-bg border border-aurum-border px-3 py-2.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition font-mono"
            />
          </div>
          {error && <p className="text-sm text-aurum-danger font-body">{error}</p>}
        </div>
      </Modal>

      <ConfirmDialog
        open={!!confirmDelete}
        title="Hapus template ini?"
        message={`Template ${confirmDelete?.nama ?? ""} akan dihapus. WA massal yang sudah dibuat tidak berubah.`}
        confirmLabel="Hapus"
        danger
        loading={deleteMutation.isPending}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
