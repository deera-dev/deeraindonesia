import { ConfirmDialog } from "@deera/shared/components/aurum";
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

export default function BlastTemplatePicker({ onPick }: { onPick: (pesan: string) => void }) {
  const { data: templates = [], isLoading } = useMessageTemplatesQuery();
  const createMutation = useCreateMessageTemplateMutation();
  const updateMutation = useUpdateMessageTemplateMutation();
  const deleteMutation = useDeleteMessageTemplateMutation();

  const [editing, setEditing] = useState<MessageTemplate | "new" | null>(null);
  const [formNama, setFormNama] = useState("");
  const [formPesan, setFormPesan] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<MessageTemplate | null>(null);
  const [error, setError] = useState("");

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
      <div className="flex items-center justify-between">
        <p className="text-xs font-body text-aurum-text-muted">Template Pesan</p>
        <button
          type="button"
          onClick={openNew}
          className="text-xs font-body text-aurum-accent hover:text-aurum-accent underline"
        >
          + Template Baru
        </button>
      </div>

      {isLoading && <p className="text-xs text-aurum-text-muted">Memuat template...</p>}

      <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto pr-1">
        {templates.map((tpl) => (
          <div
            key={tpl.id}
            className="flex items-center gap-2 border border-aurum-border px-3 py-2 hover:border-aurum-accent transition"
          >
            <button
              type="button"
              onClick={() => onPick(tpl.pesan)}
              className="min-w-0 flex-1 text-left"
            >
              <p className="text-sm text-aurum-text font-semibold truncate">{tpl.nama}</p>
              <p className="text-xs text-aurum-text-muted truncate">
                {tpl.pesan.replace(/\n/g, " ")}
              </p>
            </button>
            <button
              type="button"
              onClick={() => openEdit(tpl)}
              className="flex-shrink-0 text-xs text-aurum-text-muted hover:text-aurum-accent underline"
            >
              Ubah
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(tpl)}
              className="flex-shrink-0 text-xs text-aurum-text-muted hover:text-aurum-danger underline"
            >
              Hapus
            </button>
          </div>
        ))}
        {!isLoading && templates.length === 0 && (
          <p className="text-xs text-aurum-text-muted py-2">
            Belum ada template. Buat lewat "+ Template Baru".
          </p>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-[60] flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="absolute inset-0" onClick={saving ? undefined : () => setEditing(null)} />
          <div className="relative bg-aurum-surface w-full max-w-md h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
            <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
              <h3 className="font-display text-xl text-aurum-text">
                {editing === "new" ? "Template Baru" : "Ubah Template"}
              </h3>
              <button
                type="button"
                aria-label="Tutup"
                onClick={() => setEditing(null)}
                disabled={saving}
                className="text-aurum-text-muted hover:text-aurum-text text-2xl w-8 h-8 flex items-center justify-center disabled:opacity-40"
              >
                ×
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <div>
                <label className="block text-xs font-body text-aurum-text-muted mb-1">
                  Nama Template
                </label>
                <input
                  type="text"
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  placeholder="Mis. Follow-up Belum Direspon"
                  className="w-full bg-aurum-bg border border-aurum-border px-3 py-2.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition"
                />
              </div>
              <div>
                <label className="block text-xs font-body text-aurum-text-muted mb-1">
                  Isi Pesan
                </label>
                <textarea
                  value={formPesan}
                  onChange={(e) => setFormPesan(e.target.value)}
                  rows={10}
                  className="w-full bg-aurum-bg border border-aurum-border px-3 py-2.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition font-mono"
                />
              </div>
              {error && <p className="text-xs text-aurum-danger font-body">{error}</p>}
            </div>
            <div className="flex-shrink-0 border-t border-aurum-border p-4 flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                disabled={saving}
                className="flex-1 py-3 font-body text-sm border-2 border-aurum-border text-aurum-text transition disabled:opacity-40"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveForm}
                disabled={saving}
                className="flex-1 py-3 font-body text-sm text-aurum-on-accent bg-aurum-accent hover:bg-aurum-accent-hover transition disabled:opacity-40"
              >
                {saving ? "Menyimpan..." : "Simpan"}
              </button>
            </div>
          </div>
        </div>
      )}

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
