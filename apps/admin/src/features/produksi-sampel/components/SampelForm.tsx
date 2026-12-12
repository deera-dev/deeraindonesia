import { friendlyMediaErrorMessage, uploadMedia } from "@deera/shared/lib/mediaUpload";
import { type ChangeEvent, type FormEvent, useCallback, useState } from "react";
import type { Sampel } from "../schema";

type FotoItemType = "url" | "ready" | "compressing" | "uploading" | "done" | "error";

interface FotoItem {
  id: string;
  type: FotoItemType;
  url?: string;
  preview?: string;
  pct?: number;
  errMsg?: string;
}

interface Entry {
  id: string;
  nama: string;
  tanggal: string;
  fotos: FotoItem[];
}

type UpdateEntry = (entryId: string, updater: (en: Entry) => Entry) => void;

export interface SampelFormData {
  nama: string;
  tanggal: string;
}

type EditSave = (data: SampelFormData, urls: string[]) => void;
type CreateSave = (data: SampelFormData[], urls: string[][]) => void;

function mkId() {
  return Math.random().toString(36).slice(2, 9);
}

const fieldCls =
  "w-full px-3 py-2 bg-skin-raised border border-skin-bdr text-sm text-skin-text font-editorial placeholder:text-skin-text4 focus:outline-none focus:border-skin-accent transition";
const labelCls = "block font-editorial text-xs tracking-[0.15em] text-skin-text2 mb-1 uppercase";

function FotoGrid({
  fotos,
  onAdd,
  onRemove,
}: {
  fotos: FotoItem[];
  onAdd: (files: File[]) => void;
  onRemove: (fotoId: string) => void;
}) {
  function handleInput(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length) onAdd(files);
    e.target.value = "";
  }
  return (
    <div className="grid grid-cols-3 gap-2">
      {fotos.map((f) => (
        <div
          key={f.id}
          className="relative aspect-[3/4] border border-skin-bdr overflow-hidden bg-skin-raised"
        >
          <img
            src={f.preview ?? f.url}
            className={`w-full h-full object-cover ${f.type === "uploading" || f.type === "compressing" ? "opacity-60" : ""}`}
            alt=""
          />

          {f.type === "compressing" && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40">
              <p className="text-[9px] text-white bg-black/50 px-1.5 py-0.5 font-editorial animate-pulse">
                Compressing...
              </p>
            </div>
          )}

          {f.type === "uploading" && (
            <div className="absolute bottom-0 left-0 right-0">
              <div className="h-1 bg-black/30">
                <div
                  className="h-full bg-skin-accent transition-all duration-150"
                  style={{ width: `${f.pct}%` }}
                />
              </div>
              <p className="text-center text-[9px] text-white bg-black/50 py-0.5 font-editorial">
                {f.pct}%
              </p>
            </div>
          )}

          {f.type === "done" && (
            <div className="absolute top-1 left-1 w-4 h-4 bg-emerald-500 flex items-center justify-center rounded-sm">
              <span className="text-white text-[9px] leading-none">✓</span>
            </div>
          )}

          {f.type === "error" && (
            <div className="absolute inset-0 flex items-center justify-center bg-red-500/20 p-1">
              <p className="text-[9px] text-red-400 font-editorial text-center leading-tight">
                {f.errMsg || "Gagal upload"}
              </p>
            </div>
          )}

          {f.type !== "uploading" && f.type !== "compressing" && (
            <button
              type="button"
              onClick={() => onRemove(f.id)}
              className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-500 text-white text-xs flex items-center justify-center hover:bg-red-600 transition"
            >
              ×
            </button>
          )}
        </div>
      ))}

      <label className="flex aspect-[3/4] items-center justify-center border-2 border-dashed border-skin-bdr hover:border-skin-accent cursor-pointer flex-col gap-1 text-skin-text3 hover:text-skin-accent-text transition">
        <span className="text-2xl leading-none">+</span>
        <span className="font-editorial text-[10px] tracking-[0.1em] uppercase">Foto</span>
        <input type="file" accept="image/*" multiple onChange={handleInput} className="hidden" />
      </label>
    </div>
  );
}

function startUploads(files: File[], entryId: string, onUpdate: UpdateEntry) {
  const newItems: FotoItem[] = files.map((file) => ({
    id: mkId(),
    type: "ready",
    preview: URL.createObjectURL(file),
    pct: 0,
  }));

  onUpdate(entryId, (en) => ({ ...en, fotos: [...en.fotos, ...newItems] }));

  newItems.forEach(({ id }, idx) => {
    uploadMedia(files[idx]!, {
      kind: "image",
      onProgress: (pct) =>
        onUpdate(entryId, (en) => ({
          ...en,
          fotos: en.fotos.map((f) => (f.id === id ? { ...f, type: "uploading", pct } : f)),
        })),
      onStatus: (status) =>
        onUpdate(entryId, (en) => ({
          ...en,
          fotos: en.fotos.map((f) =>
            f.id === id && (status === "compressing" || status === "uploading")
              ? { ...f, type: status }
              : f,
          ),
        })),
    })
      .then((result) =>
        onUpdate(entryId, (en) => ({
          ...en,
          fotos: en.fotos.map((f) => (f.id === id ? { ...f, type: "done", url: result.url } : f)),
        })),
      )
      .catch((err) =>
        onUpdate(entryId, (en) => ({
          ...en,
          fotos: en.fotos.map((f) =>
            f.id === id ? { ...f, type: "error", errMsg: friendlyMediaErrorMessage(err) } : f,
          ),
        })),
      );
  });
}

function EntryCard({
  entry,
  index,
  total,
  onUpdate,
  onRemove,
}: {
  entry: Entry;
  index: number;
  total: number;
  onUpdate: UpdateEntry;
  onRemove: (entryId: string) => void;
}) {
  return (
    <div className="border border-skin-bdr bg-skin-raised/30 p-4 space-y-4">
      <div className="flex items-center justify-between">
        <span className="font-editorial text-[10px] tracking-[0.2em] uppercase text-skin-text3">
          Sampel {index + 1}
        </span>
        {total > 1 && (
          <button
            type="button"
            onClick={() => onRemove(entry.id)}
            className="text-xs text-red-400 hover:text-red-500 font-editorial tracking-[0.08em] uppercase transition"
          >
            Hapus
          </button>
        )}
      </div>

      <div>
        <label className={labelCls}>Nama *</label>
        <input
          type="text"
          required
          value={entry.nama}
          onChange={(e) => onUpdate(entry.id, (en) => ({ ...en, nama: e.target.value }))}
          placeholder={`cth. Gamis OSK Motif Bunga v${index + 1}`}
          className={fieldCls}
        />
      </div>

      <div>
        <label className={labelCls}>Tanggal</label>
        <input
          type="date"
          value={entry.tanggal}
          onChange={(e) => onUpdate(entry.id, (en) => ({ ...en, tanggal: e.target.value }))}
          className={fieldCls}
        />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className={labelCls + " mb-0"}>Foto</label>
          {entry.fotos.some((f) => f.type === "uploading" || f.type === "compressing") && (
            <span className="text-[9px] text-skin-accent-text font-editorial animate-pulse">
              Mengupload...
            </span>
          )}
        </div>
        <FotoGrid
          fotos={entry.fotos}
          onAdd={(files) => startUploads(files, entry.id, onUpdate)}
          onRemove={(fotoId) =>
            onUpdate(entry.id, (en) => ({
              ...en,
              fotos: en.fotos.filter((f) => f.id !== fotoId),
            }))
          }
        />
      </div>
    </div>
  );
}

function makeEntry(idx: number): Entry {
  return {
    id: mkId() + idx,
    nama: "",
    tanggal: new Date().toISOString().split("T")[0] ?? "",
    fotos: [],
  };
}

export default function SampelForm({
  initial,
  onSave,
  onCancel,
  saving,
}: {
  initial?: Pick<Sampel, "nama" | "tanggal" | "foto"> | null;
  onSave: EditSave | CreateSave;
  onCancel: () => void;
  saving: boolean;
}) {
  const isEdit = !!initial;

  const [nama, setNama] = useState(initial?.nama ?? "");
  const [tanggal, setTanggal] = useState<string>(
    initial?.tanggal ?? new Date().toISOString().split("T")[0] ?? "",
  );
  const [editFotos, setEditFotos] = useState<FotoItem[]>(() =>
    (initial?.foto ?? []).map((url) => ({ id: mkId(), type: "url", url })),
  );

  const [entries, setEntries] = useState(() => [makeEntry(0), makeEntry(1), makeEntry(2)]);

  const updateEntry = useCallback<UpdateEntry>((entryId, updater) => {
    setEntries((prev) => prev.map((e) => (e.id === entryId ? updater(e) : e)));
  }, []);
  const removeEntry = useCallback(
    (entryId: string) => setEntries((prev) => prev.filter((e) => e.id !== entryId)),
    [],
  );

  function addEditFiles(files: File[]) {
    const newItems: FotoItem[] = files.map((file) => ({
      id: mkId(),
      type: "ready",
      preview: URL.createObjectURL(file),
      pct: 0,
    }));
    setEditFotos((prev) => [...prev, ...newItems]);
    newItems.forEach(({ id }, idx) => {
      uploadMedia(files[idx]!, {
        kind: "image",
        onProgress: (pct) =>
          setEditFotos((prev) =>
            prev.map((f) => (f.id === id ? { ...f, type: "uploading", pct } : f)),
          ),
        onStatus: (status) =>
          setEditFotos((prev) =>
            prev.map((f) =>
              f.id === id && (status === "compressing" || status === "uploading")
                ? { ...f, type: status }
                : f,
            ),
          ),
      })
        .then((result) =>
          setEditFotos((prev) =>
            prev.map((f) => (f.id === id ? { ...f, type: "done", url: result.url } : f)),
          ),
        )
        .catch((err) =>
          setEditFotos((prev) =>
            prev.map((f) =>
              f.id === id ? { ...f, type: "error", errMsg: friendlyMediaErrorMessage(err) } : f,
            ),
          ),
        );
    });
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isEdit) {
      const resolvedUrls = editFotos
        .filter((f) => f.type === "url" || f.type === "done")
        .map((f) => f.url as string);
      (onSave as EditSave)({ nama: nama.trim(), tanggal }, resolvedUrls);
    } else {
      const valid = entries.filter((en) => en.nama.trim());
      if (!valid.length) return;
      const dataArr = valid.map((en) => ({ nama: en.nama.trim(), tanggal: en.tanggal }));
      const urlsArr = valid.map((en) =>
        en.fotos.filter((f) => f.type === "url" || f.type === "done").map((f) => f.url as string),
      );
      (onSave as CreateSave)(dataArr, urlsArr);
    }
  }

  const isBusyFoto = (f: FotoItem) => f.type === "uploading" || f.type === "compressing";
  const editUploading = editFotos.some(isBusyFoto);
  const createUploading = entries.some((en) => en.fotos.some(isBusyFoto));
  const isUploading = isEdit ? editUploading : createUploading;
  const canSubmit = isEdit
    ? !!nama.trim() && !isUploading
    : entries.some((en) => en.nama.trim()) && !isUploading;

  const uploadingCount = isEdit
    ? editFotos.filter(isBusyFoto).length
    : entries.flatMap((en) => en.fotos).filter(isBusyFoto).length;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4">
        {isEdit && (
          <>
            <div>
              <label className={labelCls}>Nama Sampel *</label>
              <input
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className={fieldCls}
              />
            </div>
            <div>
              <label className={labelCls}>Tanggal</label>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className={fieldCls}
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className={labelCls + " mb-0"}>Foto Sampel</label>
                {editUploading && (
                  <span className="text-[9px] text-skin-accent-text font-editorial animate-pulse">
                    Mengupload...
                  </span>
                )}
              </div>
              <FotoGrid
                fotos={editFotos}
                onAdd={addEditFiles}
                onRemove={(fotoId) => setEditFotos((prev) => prev.filter((f) => f.id !== fotoId))}
              />
            </div>
          </>
        )}

        {!isEdit && (
          <>
            {entries.map((entry, idx) => (
              <EntryCard
                key={entry.id}
                entry={entry}
                index={idx}
                total={entries.length}
                onUpdate={updateEntry}
                onRemove={removeEntry}
              />
            ))}
            <button
              type="button"
              onClick={() => setEntries((prev) => [...prev, makeEntry(prev.length)])}
              className="w-full py-2.5 border-2 border-dashed border-skin-bdr text-xs font-editorial tracking-[0.15em] uppercase text-skin-text3 hover:border-skin-accent hover:text-skin-accent-text transition"
            >
              + Sampel Lagi
            </button>
          </>
        )}
      </div>

      <div className="shrink-0 border-t border-skin-bdr-lt">
        {isUploading && (
          <div className="px-4 py-2 bg-skin-accent/5 border-b border-skin-accent/20 flex items-center gap-2">
            <div className="flex-1 h-1 bg-skin-bdr rounded-full overflow-hidden">
              <div
                className="h-full bg-skin-accent animate-pulse rounded-full"
                style={{ width: "60%" }}
              />
            </div>
            <span className="text-[10px] text-skin-accent-text font-editorial shrink-0">
              {uploadingCount} foto sedang diproses...
            </span>
          </div>
        )}
        <div className="flex gap-2 px-4 py-4">
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="flex-1 py-2.5 border border-skin-bdr text-xs font-editorial tracking-[0.12em] uppercase text-skin-text3 hover:text-skin-text transition disabled:opacity-40"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving || !canSubmit}
            className="flex-[2] py-2.5 bg-skin-accent text-skin-on-accent text-xs font-editorial tracking-[0.15em] uppercase hover:bg-skin-accent-hover disabled:opacity-50 transition"
          >
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </div>
    </form>
  );
}
