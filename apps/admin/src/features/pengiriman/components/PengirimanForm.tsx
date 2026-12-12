import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { useEffect, useRef, useState } from "react";
import { searchPelanggan } from "../../pelanggan";
import type { Pelanggan } from "../../pelanggan/schema";
import { useCreatePengiriman, useUpdatePengiriman } from "../hooks";
import type { Pengiriman } from "../schema";

function todayStr(): string {
  const now = new Date();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${m}-${d}`;
}

type PengirimMode = "DEERA" | "MARYAM" | "MANUAL";

const PENGIRIM_MODES: PengirimMode[] = ["DEERA", "MARYAM", "MANUAL"];
const PENGIRIM_MODE_VALUES: Record<"DEERA" | "MARYAM", string> = {
  DEERA: "DEERA",
  MARYAM: "MARYAM CIDENG",
};

function resolvePengirimMode(namaPengirim: string): PengirimMode {
  if (namaPengirim === PENGIRIM_MODE_VALUES.DEERA) return "DEERA";
  if (namaPengirim === PENGIRIM_MODE_VALUES.MARYAM) return "MARYAM";
  return "MANUAL";
}

const inputCls =
  "w-full border border-skin-bdr bg-skin-card text-skin-text px-3 py-2.5 text-sm focus:outline-none focus:border-skin-accent";
const labelCls = "block text-xs font-semibold text-skin-text3 uppercase tracking-wide mb-1.5";

export default function PengirimanForm({
  initialData,
  prefillPelanggan,
  onClose,
  onSaved,
}: {
  initialData?: Pengiriman | null;
  prefillPelanggan?: Pelanggan | null;
  onClose: () => void;
  onSaved: (pengiriman: Pengiriman) => void;
}) {
  useBackButtonClose(true, onClose);
  const isEdit = !!initialData;
  const createPengiriman = useCreatePengiriman();
  const updatePengiriman = useUpdatePengiriman();

  const [tanggal, setTanggal] = useState(initialData?.tanggal ?? todayStr());
  const [namaPenerima, setNamaPenerima] = useState(
    initialData?.nama_penerima ?? (prefillPelanggan?.nama ?? "").toUpperCase(),
  );
  const [noTelpPenerima, setNoTelpPenerima] = useState(
    initialData?.no_telp_penerima ?? (prefillPelanggan?.no_hp ?? "").toUpperCase(),
  );
  const [alamat, setAlamat] = useState(
    initialData?.alamat ?? (prefillPelanggan?.alamat ?? "").toUpperCase(),
  );
  const [pelangganId, setPelangganId] = useState<string | null>(
    initialData?.pelanggan_id ?? prefillPelanggan?.id ?? null,
  );
  const [jumlahKarung, setJumlahKarung] = useState(
    initialData?.jumlah_karung ? String(initialData.jumlah_karung) : "",
  );
  const [isiKarung, setIsiKarung] = useState(initialData?.isi_karung ?? "");
  const [namaEkspedisi, setNamaEkspedisi] = useState(
    initialData?.nama_ekspedisi ?? (prefillPelanggan?.ekspedisi_biasa ?? "").toUpperCase(),
  );
  const [pengirimMode, setPengirimMode] = useState<PengirimMode>(() =>
    initialData ? resolvePengirimMode(initialData.nama_pengirim ?? "") : "DEERA",
  );
  const [namaPengirimManual, setNamaPengirimManual] = useState(() => {
    const np = initialData?.nama_pengirim ?? "";
    return resolvePengirimMode(np) === "MANUAL" ? np : "";
  });
  const namaPengirim =
    pengirimMode === "MANUAL" ? namaPengirimManual : PENGIRIM_MODE_VALUES[pengirimMode];
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [suggestions, setSuggestions] = useState<Pelanggan[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const suppressNextSearchRef = useRef(false);
  const penerimaWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (suppressNextSearchRef.current) {
      suppressNextSearchRef.current = false;
      return;
    }
    const q = namaPenerima.trim();
    if (!q) {
      setSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      searchPelanggan(q)
        .then((res) => {
          if (cancelled) return;
          setSuggestions(res);
          setShowSuggestions(res.length > 0);
        })
        .catch(() => {
          if (!cancelled) setSuggestions([]);
        });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [namaPenerima]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (!penerimaWrapperRef.current?.contains(e.target as Node)) setShowSuggestions(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleNamaPenerimaChange(value: string) {
    setNamaPenerima(value.toUpperCase());
    setPelangganId(null);
  }

  function handlePickPelanggan(p: Pelanggan) {
    suppressNextSearchRef.current = true;
    setNamaPenerima((p.nama ?? "").toUpperCase());
    setNoTelpPenerima((p.no_hp ?? "").toUpperCase());
    setAlamat((p.alamat ?? "").toUpperCase());
    if (p.ekspedisi_biasa && !namaEkspedisi.trim()) {
      setNamaEkspedisi(p.ekspedisi_biasa.toUpperCase());
    }
    setPelangganId(p.id);
    setSuggestions([]);
    setShowSuggestions(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = {
        tanggal,
        namaPenerima,
        noTelpPenerima,
        alamat,
        pelangganId,
        jumlahKarung: Number(jumlahKarung),
        isiKarung,
        namaEkspedisi,
        namaPengirim,
      };
      let saved: Pengiriman;
      if (isEdit && initialData) {
        await updatePengiriman(initialData, payload);
        saved = {
          ...initialData,
          tanggal: payload.tanggal,
          nama_penerima: payload.namaPenerima,
          no_telp_penerima: payload.noTelpPenerima,
          alamat: payload.alamat,
          pelanggan_id: payload.pelangganId,
          jumlah_karung: payload.jumlahKarung,
          isi_karung: payload.isiKarung,
          nama_ekspedisi: payload.namaEkspedisi,
          nama_pengirim: payload.namaPengirim,
        };
      } else {
        saved = await createPengiriman(payload);
      }
      onSaved(saved);
    } catch (err: unknown) {
      setError((err as Error).message ?? "Gagal menyimpan pengiriman.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="relative bg-skin-card w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-skin-bdr shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-skin-bdr-lt flex-shrink-0">
          <h2 className="font-headline text-skin-accent-text text-lg">
            {isEdit ? "Edit Pengiriman" : "Pengiriman Baru"}
          </h2>
          <button
            aria-label="Tutup"
            onClick={onClose}
            className="text-skin-text3 hover:text-skin-text transition text-xl leading-none"
          >
            ✕
          </button>
        </div>

        <form
          id="pengiriman-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-4 space-y-4"
        >
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">
              {error}
            </div>
          )}

          <div>
            <label className={labelCls}>Tanggal</label>
            <input
              type="date"
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
              className={inputCls}
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div ref={penerimaWrapperRef} className="relative">
              <label className={labelCls}>Nama Penerima</label>
              <input
                type="text"
                value={namaPenerima}
                onChange={(e) => handleNamaPenerimaChange(e.target.value)}
                onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                className={inputCls}
                placeholder="Nama penerima barang"
                autoComplete="off"
                required
              />
              {pelangganId && (
                <p className="text-[11px] text-skin-accent-text mt-1">
                  ✓ Terhubung ke daftar penerima
                </p>
              )}

              {showSuggestions && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-skin-card border border-skin-bdr shadow-lg z-20 max-h-56 overflow-y-auto">
                  {suggestions.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handlePickPelanggan(p)}
                      className="w-full text-left px-3 py-2.5 hover:bg-skin-gold border-b border-skin-bdr-lt last:border-0 transition"
                    >
                      <p className="text-sm font-medium text-skin-text uppercase">{p.nama}</p>
                      {(p.no_hp || p.ekspedisi_biasa) && (
                        <p className="text-xs text-skin-text3 mt-0.5 uppercase">
                          {[p.no_hp, p.ekspedisi_biasa ? `biasa: ${p.ekspedisi_biasa}` : null]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                      {p.alamat && (
                        <p className="text-xs text-skin-text4 mt-0.5 truncate uppercase">
                          {p.alamat}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label className={labelCls}>No. Telp Penerima</label>
              <input
                type="tel"
                value={noTelpPenerima ?? ""}
                onChange={(e) => setNoTelpPenerima(e.target.value.toUpperCase())}
                className={inputCls}
                placeholder="08xx-xxxx-xxxx"
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Alamat</label>
            <textarea
              value={alamat ?? ""}
              onChange={(e) => setAlamat(e.target.value.toUpperCase())}
              className={inputCls}
              rows={2}
              placeholder="Alamat lengkap penerima (opsional)"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Jumlah Karung</label>
              <input
                type="number"
                min="1"
                value={jumlahKarung}
                onChange={(e) => setJumlahKarung(e.target.value)}
                className={inputCls}
                placeholder="mis. 5"
                required
              />
            </div>
            <div>
              <label className={labelCls}>Nama Ekspedisi</label>
              <input
                type="text"
                value={namaEkspedisi}
                onChange={(e) => setNamaEkspedisi(e.target.value.toUpperCase())}
                className={inputCls}
                placeholder="mis. JNE, J&T"
                required
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Isi Karung</label>
            <textarea
              value={isiKarung ?? ""}
              onChange={(e) => setIsiKarung(e.target.value.toUpperCase())}
              className={inputCls}
              rows={2}
              placeholder="mis. Gamis dan mukena campur"
            />
          </div>

          <div>
            <label className={labelCls}>Pengirim</label>
            <div className="flex gap-2 flex-wrap">
              {PENGIRIM_MODES.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPengirimMode(mode)}
                  className={`px-3 py-1.5 text-xs font-semibold tracking-[0.06em] uppercase transition border ${
                    pengirimMode === mode
                      ? "bg-skin-accent text-skin-on-accent border-skin-accent"
                      : "border-skin-bdr text-skin-text3 hover:text-skin-text2 hover:border-skin-accent"
                  }`}
                >
                  {mode === "MANUAL" ? "Manual" : mode}
                </button>
              ))}
            </div>
            {pengirimMode === "MANUAL" && (
              <input
                type="text"
                value={namaPengirimManual}
                onChange={(e) => setNamaPengirimManual(e.target.value.toUpperCase())}
                className={`${inputCls} mt-2`}
                placeholder="Nama yang mengirim barang"
                required
              />
            )}
            {pengirimMode !== "MANUAL" && (
              <p className="text-[11px] text-skin-text4 mt-1.5">
                Logo {pengirimMode === "DEERA" ? "DEERA" : "MARYAM"} akan dipakai di surat jalan.
              </p>
            )}
          </div>
        </form>

        <div className="flex-shrink-0 border-t border-skin-bdr p-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 text-sm tracking-[0.1em] uppercase font-semibold text-skin-text3 border border-skin-bdr hover:text-skin-text transition"
          >
            Batal
          </button>
          <button
            type="submit"
            form="pengiriman-form"
            disabled={saving}
            className="flex-1 py-3 text-sm tracking-[0.1em] uppercase font-semibold text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition disabled:opacity-40"
          >
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </div>
    </div>
  );
}
