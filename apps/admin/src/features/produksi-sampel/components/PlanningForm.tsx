import { friendlyMediaErrorMessage, uploadMedia } from "@deera/shared/lib/mediaUpload";
import { type ChangeEvent, type FormEvent, useState } from "react";
import PhotoLightbox from "../../../shared/components/PhotoLightbox";
import { BahanPickerModal, useBahanOptions } from "../../produksi-hpp";
import type { BahanItemFoto, PlanningEntry, Sampel } from "../schema";
import { buildRepeatPrefill, type ProductLike } from "../utils";
import RepeatPicker from "./RepeatPicker";

type FotoItemType = "ready" | "compressing" | "uploading" | "done" | "error";

interface FotoItem {
  id: string;
  type: FotoItemType;
  url?: string;
  preview?: string;
  pct?: number;
  errMsg?: string;
}

type FotoUpdate = FotoItem | null | ((f: FotoItem | null) => FotoItem | null);

interface BahanPick {
  nama_bahan: string;
  kode_bahan?: string | null;
  satuan?: string | null;
  _label?: string;
}

interface BahanRow {
  id: string;
  bahan: BahanPick | null;
  foto: FotoItem | null;
}

function mkId() {
  return Math.random().toString(36).slice(2, 9);
}

const fieldCls =
  "w-full px-3 py-2 bg-skin-raised border border-skin-bdr text-sm text-skin-text font-editorial placeholder:text-skin-text4 focus:outline-none focus:border-skin-accent transition";
const labelCls = "block font-editorial text-xs tracking-[0.15em] text-skin-text2 mb-1 uppercase";

function FotoSlot({
  foto,
  onAdd,
  onRemove,
  placeholder,
}: {
  foto: FotoItem | null;
  onAdd: (file: File) => void;
  onRemove?: () => void;
  placeholder?: string;
}) {
  const [zoomOpen, setZoomOpen] = useState(false);

  function handleInput(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onAdd(file);
    e.target.value = "";
  }

  if (!foto) {
    return (
      <label className="flex aspect-[3/4] items-center justify-center border-2 border-dashed border-skin-bdr hover:border-skin-accent cursor-pointer flex-col gap-1 text-skin-text3 hover:text-skin-accent-text transition">
        <span className="text-2xl leading-none">+</span>
        <span className="font-editorial text-[10px] tracking-[0.1em] uppercase text-center px-1">
          {placeholder}
        </span>
        <input type="file" accept="image/*" onChange={handleInput} className="hidden" />
      </label>
    );
  }

  const previewSrc = foto.preview ?? foto.url;

  return (
    <div className="relative aspect-[3/4] border border-skin-bdr overflow-hidden bg-skin-raised">
      <img
        src={previewSrc}
        onClick={() => setZoomOpen(true)}
        className={`w-full h-full object-cover cursor-zoom-in ${
          foto.type === "uploading" || foto.type === "compressing" ? "opacity-60" : ""
        }`}
        alt=""
      />
      {zoomOpen && (
        <PhotoLightbox
          images={[previewSrc]}
          index={0}
          onClose={() => setZoomOpen(false)}
          onNavigate={() => {}}
        />
      )}
      {foto.type === "compressing" && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
          <p className="text-[9px] text-white bg-black/50 px-1.5 py-0.5 font-editorial animate-pulse">
            Compressing...
          </p>
        </div>
      )}
      {foto.type === "uploading" && (
        <div className="absolute bottom-0 left-0 right-0">
          <div className="h-1 bg-black/30">
            <div
              className="h-full bg-skin-accent transition-all duration-150"
              style={{ width: `${foto.pct}%` }}
            />
          </div>
          <p className="text-center text-[9px] text-white bg-black/50 py-0.5 font-editorial">
            {foto.pct}%
          </p>
        </div>
      )}
      {foto.type === "done" && (
        <div className="absolute top-1 left-1 w-4 h-4 bg-emerald-500 flex items-center justify-center rounded-sm">
          <span className="text-white text-[9px] leading-none">✓</span>
        </div>
      )}
      {foto.type === "error" && (
        <div className="absolute inset-0 flex items-center justify-center bg-red-500/20 p-1">
          <p className="text-[9px] text-red-400 font-editorial text-center leading-tight">
            {foto.errMsg || "Gagal upload"}
          </p>
        </div>
      )}
      {foto.type !== "uploading" && foto.type !== "compressing" && (
        <button
          aria-label="Hapus foto"
          type="button"
          onClick={onRemove}
          className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-500 text-white text-xs flex items-center justify-center hover:bg-red-600 transition"
        >
          ×
        </button>
      )}
    </div>
  );
}

function startSingleUpload(file: File, setFoto: (next: FotoUpdate) => void) {
  const item: FotoItem = { id: mkId(), type: "ready", preview: URL.createObjectURL(file), pct: 0 };
  setFoto(item);
  uploadMedia(file, {
    kind: "image",
    onProgress: (pct) => setFoto((f) => (f?.id === item.id ? { ...f, type: "uploading", pct } : f)),
    onStatus: (status) =>
      setFoto((f) =>
        f?.id === item.id && (status === "compressing" || status === "uploading")
          ? { ...f, type: status }
          : f,
      ),
  })
    .then((result) =>
      setFoto((f) => (f?.id === item.id ? { ...f, type: "done", url: result.url } : f)),
    )
    .catch((err) =>
      setFoto((f) =>
        f?.id === item.id ? { ...f, type: "error", errMsg: friendlyMediaErrorMessage(err) } : f,
      ),
    );
}

function mkBahanRow(): BahanRow {
  return { id: mkId(), bahan: null, foto: null };
}

function rowsFromInitial(initial: Sampel | null): BahanRow[] {
  const items = initial?.bahan_items ?? [];
  if (!items.length) return [mkBahanRow()];
  return items.map((b, i) => {
    const url = b.foto ?? (i === 0 ? initial?.bahan_foto : null);
    return {
      id: mkId(),
      bahan: {
        nama_bahan: b.nama_bahan as string,
        kode_bahan: b.kode_bahan ?? null,
        satuan: b.satuan ?? null,
        _label: b.nama_bahan,
      },
      foto: url ? { id: mkId(), type: "done" as const, url } : null,
    };
  });
}

export default function PlanningForm({
  onSave,
  onCancel,
  saving,
  repeatOptions = [],
  initial = null,
}: {
  onSave: (
    entry: PlanningEntry,
    bahanFotoUrl: string | null,
    modelFotoUrls: string[],
    bahanItems: BahanItemFoto[],
  ) => void;
  onCancel: () => void;
  saving: boolean;
  repeatOptions?: ProductLike[];
  initial?: Sampel | null;
}) {
  const isEdit = !!initial;
  const [nama, setNama] = useState(initial?.nama ?? "");
  const [tanggal, setTanggal] = useState<string>(
    initial?.tanggal ?? new Date().toISOString().split("T")[0] ?? "",
  );
  const [bahanRows, setBahanRows] = useState(() => rowsFromInitial(initial));
  const [pickerRowId, setPickerRowId] = useState<string | null>(null);
  const [modelFotos, setModelFotos] = useState<FotoItem[]>(() =>
    (initial?.model_foto ?? []).map((url) => ({ id: mkId(), type: "done", url })),
  );
  const bahanOptions = useBahanOptions();
  const [repeat, setRepeat] = useState<{ id: string; kode: string } | null>(null);
  const [repeatPickerOpen, setRepeatPickerOpen] = useState(false);

  function applyRepeat(product: ProductLike) {
    const pre = buildRepeatPrefill(product);
    setRepeat(pre.repeat);
    setNama(pre.nama);
    setModelFotos(pre.modelFotos.map((url) => ({ id: mkId(), type: "done", url })));
    setRepeatPickerOpen(false);
  }

  function addBahanRow() {
    setBahanRows((prev) => [...prev, mkBahanRow()]);
  }

  function removeBahanRow(id: string) {
    setBahanRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  }

  function setBahanRowFoto(id: string, updater: FotoUpdate) {
    setBahanRows((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, foto: typeof updater === "function" ? updater(r.foto) : updater } : r,
      ),
    );
  }

  function handlePickBahan(option: BahanPick) {
    setBahanRows((prev) => prev.map((r) => (r.id === pickerRowId ? { ...r, bahan: option } : r)));
    setPickerRowId(null);
  }

  function addModelFoto(file: File) {
    const item: FotoItem = {
      id: mkId(),
      type: "ready",
      preview: URL.createObjectURL(file),
      pct: 0,
    };
    setModelFotos((prev) => [...prev, item]);
    uploadMedia(file, {
      kind: "image",
      onProgress: (pct) =>
        setModelFotos((prev) =>
          prev.map((f) => (f.id === item.id ? { ...f, type: "uploading", pct } : f)),
        ),
      onStatus: (status) =>
        setModelFotos((prev) =>
          prev.map((f) =>
            f.id === item.id && (status === "compressing" || status === "uploading")
              ? { ...f, type: status }
              : f,
          ),
        ),
    })
      .then((result) =>
        setModelFotos((prev) =>
          prev.map((f) => (f.id === item.id ? { ...f, type: "done", url: result.url } : f)),
        ),
      )
      .catch((err) =>
        setModelFotos((prev) =>
          prev.map((f) =>
            f.id === item.id ? { ...f, type: "error", errMsg: friendlyMediaErrorMessage(err) } : f,
          ),
        ),
      );
  }

  const isBusyFoto = (f: FotoItem | null) => f?.type === "uploading" || f?.type === "compressing";
  const filledBahanRows = bahanRows.filter((r) => r.bahan);
  const isUploading = bahanRows.some((r) => isBusyFoto(r.foto)) || modelFotos.some(isBusyFoto);
  const canSubmit = !!nama.trim() && !isUploading && filledBahanRows.length > 0;

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canSubmit) return;
    const modelUrls = modelFotos.filter((f) => f.type === "done").map((f) => f.url as string);
    const bahanItems = filledBahanRows.map((r) => ({
      nama_bahan: r.bahan!.nama_bahan,
      kode_bahan: r.bahan!.kode_bahan ?? null,
      satuan: r.bahan!.satuan ?? null,
      foto: r.foto?.type === "done" ? r.foto.url : null,
    }));
    onSave(
      { nama: nama.trim(), tanggal, ...(repeat && !isEdit ? { repeat } : {}) },
      null,
      modelUrls,
      bahanItems,
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto px-4 py-5 space-y-5">
        {!isEdit && repeatOptions.length > 0 && (
          <div className="border border-skin-bdr p-3 flex items-center justify-between gap-2">
            {repeat ? (
              <>
                <p className="text-xs text-skin-text min-w-0">
                  Repeat produk{" "}
                  <span className="font-mono text-skin-accent-text">{repeat.kode}</span>
                  <span className="block text-[10px] text-skin-text3">
                    Pilih bahan lalu simpan. Tidak perlu sampel baru, kecuali ada perubahan.
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => setRepeat(null)}
                  className="shrink-0 text-[10px] font-editorial uppercase tracking-[0.1em] text-red-400 hover:underline"
                >
                  Lepas
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setRepeatPickerOpen(true)}
                className="w-full text-xs font-editorial uppercase tracking-[0.12em] text-skin-accent-text hover:underline text-left"
              >
                ↻ Repeat produk yang sudah jadi
              </button>
            )}
          </div>
        )}

        <div>
          <label className={labelCls}>Nama Rencana *</label>
          <input
            type="text"
            required
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            placeholder="cth. Gamis OSK Motif Bunga — batch Agustus"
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
            <label className={labelCls + " mb-0"}>Bahan *</label>
            <button
              type="button"
              onClick={addBahanRow}
              className="font-editorial text-[10px] tracking-[0.1em] uppercase text-skin-accent-text hover:underline"
            >
              + Tambah Bahan
            </button>
          </div>
          <div className="space-y-2">
            {bahanRows.map((row) => (
              <div key={row.id} className="flex gap-2 items-start border border-skin-bdr p-2">
                <div className="w-14 shrink-0">
                  <FotoSlot
                    foto={row.foto}
                    onAdd={(file) =>
                      startSingleUpload(file, (updater) => setBahanRowFoto(row.id, updater))
                    }
                    onRemove={() => setBahanRowFoto(row.id, null)}
                    placeholder="Foto"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setPickerRowId(row.id)}
                  className={fieldCls + " flex-1 min-w-0 text-left truncate self-stretch"}
                >
                  {row.bahan ? row.bahan._label : "Pilih bahan..."}
                </button>
                {bahanRows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeBahanRow(row.id)}
                    className="shrink-0 w-8 h-8 flex items-center justify-center text-red-400 hover:text-red-600 border border-skin-bdr transition"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className={labelCls + " mb-0"}>Foto Model Referensi</label>
            {modelFotos.some(isBusyFoto) && (
              <span className="text-[9px] text-skin-accent-text font-editorial animate-pulse">
                Mengupload...
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {modelFotos.map((f) => (
              <FotoSlot
                key={f.id}
                foto={f}
                onAdd={() => {}}
                onRemove={() => setModelFotos((prev) => prev.filter((x) => x.id !== f.id))}
              />
            ))}
            <FotoSlot foto={null} onAdd={addModelFoto} placeholder="Model" />
          </div>
        </div>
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
              Foto sedang diproses...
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
            {saving ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Simpan Planning"}
          </button>
        </div>
      </div>

      {repeatPickerOpen && (
        <RepeatPicker
          options={repeatOptions}
          onSelect={applyRepeat}
          onClose={() => setRepeatPickerOpen(false)}
        />
      )}

      {pickerRowId !== null && (
        <BahanPickerModal
          options={bahanOptions}
          onSelect={handlePickBahan}
          onClose={() => setPickerRowId(null)}
        />
      )}
    </form>
  );
}
