import ScaleToFitPreview from "@deera/shared/components/ScaleToFitPreview";
import { useAuth } from "@deera/shared/features/auth/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { cldUrl } from "@deera/shared/lib/cloudinary";
import { SIZE_PRESETS } from "@deera/shared/lib/constants";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { STORE_INFO } from "@deera/shared/lib/storeInfo";
import { SURAT_JALAN_GREEN, SURAT_JALAN_LOGOS } from "@deera/shared/lib/suratJalanPdf";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { useLogWorkOrder, useSaveWoDraft, useWoDraft } from "../hooks";
import type { Sampel, ZonaCatatan, ZonaEntry } from "../schema";
import {
  buildWoNotes,
  emptyZonaCatatan,
  fmtDate,
  formatDisplayName,
  isZonaAktif,
  listAllWoFotos,
  MAX_WO_REF_FOTOS,
  photoGridDims,
  printImageA4,
  splitCatatanPoints,
  WO_ZONA,
  zonaHasContent,
} from "../utils";
import ZonaChecklist from "./ZonaChecklist";

interface RefFoto {
  label: string;
  url: string;
}

function formatDateTime(iso: string | null | undefined) {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const MAX_WO_FOTOS = 2;

const WO_GREEN = SURAT_JALAN_GREEN;
const WO_GOLD = "#A8925A";
const WO_LINE = "#D6DCD7";
const WO_FONT = "Helvetica, Arial, sans-serif";
const WO_LABEL: CSSProperties = {
  fontSize: 9,
  textTransform: "uppercase",
  letterSpacing: 1.5,
  color: WO_GREEN,
  fontWeight: "bold",
  marginBottom: 6,
};
const WO_PHOTO_BG = "#F8FAF8";

function WoPhoto({
  url,
  alt,
  width = 600,
  label,
}: {
  url: string;
  alt: string;
  width?: number;
  label?: string | null;
}) {
  return (
    <div
      style={{
        position: "relative",
        flex: 1,
        minHeight: 0,
        minWidth: 0,
        background: WO_PHOTO_BG,
        border: "1px solid #ddd",
      }}
    >
      <img
        src={cldUrl(url, { width })}
        alt={alt}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "contain",
        }}
      />
      {label && (
        <span
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            background: WO_GREEN,
            color: "#fff",
            fontWeight: "bold",
            fontSize: 13,
            padding: "3px 9px",
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

function WorkOrderPhotoPage({
  sampel,
  fotos,
  refFotos = [],
}: {
  sampel: Sampel;
  fotos: string[];
  refFotos?: RefFoto[];
}) {
  const items: Array<{ url: string; label: string | null; alt: string }> = [
    ...fotos.map((url, i) => ({ url, label: null, alt: `sampel final ${i + 1}` })),
    ...refFotos.map((r) => ({ url: r.url, label: r.label, alt: `Foto ${r.label}` })),
  ];
  const { cols, rows } = photoGridDims(items.length);
  return (
    <div
      style={{
        fontFamily: WO_FONT,
        background: "#fff",
        padding: "22px 28px 20px",
        width: 700,
        height: Math.round((700 * 297) / 210),
        overflow: "hidden",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      <div
        style={{ ...WO_LABEL, marginBottom: 0, display: "flex", justifyContent: "space-between" }}
      >
        <span>Foto Work Order</span>
        <span>{sampel.nomor}</span>
      </div>
      <div
        data-testid="wo-photo-page"
        style={{
          flex: 1,
          minHeight: 0,
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gridTemplateRows: `repeat(${rows}, 1fr)`,
          gap: 10,
        }}
      >
        {items.map((it) => (
          <WoPhoto key={it.url} url={it.url} alt={it.alt} label={it.label} width={1200} />
        ))}
      </div>
    </div>
  );
}

const MOTIF_CAPSULE_PRINT_STYLE: Record<string, CSSProperties> = {
  motif: { background: "#d97706", color: "#fff" },
  polos: { background: "#475569", color: "#fff" },
};
const MOTIF_PRINT_LABEL: Record<string, string> = { motif: "MOTIF", polos: "POLOS" };

function ZonaPrintBlock({ zona }: { zona: ZonaCatatan | null }) {
  if (!zonaHasContent(zona)) return null;
  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        border: "1px solid #ddd",
        padding: "10px 14px",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div style={{ ...WO_LABEL, marginBottom: 8, flexShrink: 0 }}>Catatan Potong per Bagian</div>
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: "grid",
          gridTemplateColumns: "repeat(2, 1fr)",
          gap: 8,
        }}
      >
        {WO_ZONA.filter((z) => isZonaAktif(zona?.[z.key])).map((z) => {
          const entry: ZonaEntry = zona?.[z.key] ?? {
            catatan: "",
            crop: null,
            motif: null,
            aktif: true,
          };
          return (
            <div
              key={z.key}
              data-testid={`wo-zona-print-${z.key}`}
              style={{
                display: "flex",
                gap: 8,
                minHeight: 0,
                border: "1px solid #eee",
                padding: 6,
                overflow: "hidden",
              }}
            >
              {entry.crop && (
                <img
                  src={cldUrl(entry.crop.url, {
                    width: 240,
                    cropX: entry.crop.x,
                    cropY: entry.crop.y,
                    cropWidth: entry.crop.width,
                    cropHeight: entry.crop.height,
                  })}
                  alt={`potongan ${z.label}`}
                  style={{
                    width: 100,
                    height: 120,
                    objectFit: "cover",
                    border: "1px solid #ccc",
                    flexShrink: 0,
                  }}
                />
              )}
              <div
                style={{
                  minWidth: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: 4,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                    flexWrap: "nowrap",
                    minWidth: 0,
                  }}
                >
                  <span
                    style={{
                      fontWeight: 700,
                      fontSize: 12,
                      minWidth: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {z.label}
                  </span>
                  {entry.motif && (
                    <span
                      data-testid={`wo-zona-motif-${z.key}`}
                      style={{
                        ...MOTIF_CAPSULE_PRINT_STYLE[entry.motif],
                        fontSize: 9.5,
                        fontWeight: 800,
                        letterSpacing: 0.5,
                        padding: "2px 8px",
                        borderRadius: 999,
                        flexShrink: 0,
                      }}
                    >
                      {MOTIF_PRINT_LABEL[entry.motif]}
                    </span>
                  )}
                </div>
                {entry.catatan ? (
                  <ul style={{ margin: 0, paddingLeft: 14, listStyle: "disc" }}>
                    {splitCatatanPoints(entry.catatan).map((point, i) => (
                      <li key={i} style={{ fontSize: 11.5, lineHeight: 1.35, color: "#1a1a1a" }}>
                        {point}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span
                    style={{ fontSize: 11.5, lineHeight: 1.35, color: "#999", fontStyle: "italic" }}
                  >
                    Sama seperti foto patokan
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WorkOrderContent({
  sampel,
  fotos,
  refFotos = [],
  sizes,
  zona,
  creatorName,
  photosOnPage2 = false,
}: {
  sampel: Sampel;
  fotos: string[];
  refFotos?: RefFoto[];
  sizes: string[];
  zona: ZonaCatatan | null;
  creatorName: string;
  photosOnPage2?: boolean;
}) {
  const bahanItems = sampel.bahan_items ?? [];
  const isSampelWo = sampel.status === "planning";

  const A4_WIDTH = 700;
  const A4_HEIGHT = Math.round((A4_WIDTH * 297) / 210);
  const nRef = refFotos.length;
  const refCols = nRef >= 4 ? 2 : 1;
  const refRows = nRef >= 5 ? 3 : nRef === 4 ? 2 : Math.max(nRef, 1);

  return (
    <div
      style={{
        fontFamily: WO_FONT,
        fontSize: 13,
        color: "#1a1a1a",
        background: "#fff",
        padding: "26px 32px 18px",
        width: A4_WIDTH,
        height: A4_HEIGHT,
        overflow: "hidden",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        gap: 14,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          paddingBottom: 8,
          borderBottom: `3px solid ${WO_GREEN}`,
          boxShadow: `0 3px 0 #fff, 0 4.5px 0 ${WO_GOLD}`,
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <img src={SURAT_JALAN_LOGOS.mark.src} alt="" style={{ height: 40 }} />
          <img src={SURAT_JALAN_LOGOS.word.src} alt="DEERA" style={{ height: 26 }} />
        </div>
        <div style={{ textAlign: "right" }}>
          <div
            style={{
              fontSize: 17,
              fontWeight: "bold",
              letterSpacing: 1,
              textTransform: "uppercase",
              color: WO_GREEN,
            }}
          >
            {isSampelWo ? "Work Order — Sampel" : "Work Order — Potong"}
          </div>
          <div style={{ fontSize: 12, fontWeight: "bold", color: WO_GREEN, letterSpacing: 0.5 }}>
            {sampel.nomor}
            <span style={{ fontSize: 10, fontWeight: "normal", color: "#888", marginLeft: 8 }}>
              {formatDateTime(new Date().toISOString())}
            </span>
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          border: `1px solid ${WO_LINE}`,
          background: "#EDF3EE",
          flexShrink: 0,
        }}
      >
        <div style={{ flex: 1.3, padding: "9px 14px" }}>
          <div style={WO_LABEL}>Produk</div>
          <div style={{ fontSize: 15, fontWeight: "bold", lineHeight: 1.2 }}>{sampel.nama}</div>
          {sampel.kode_produk && (
            <div style={{ fontSize: 10, color: "#888", marginTop: 2 }}>{sampel.kode_produk}</div>
          )}
        </div>
        <div style={{ width: 1, background: WO_LINE }} />
        <div style={{ flex: 1, padding: "9px 14px" }}>
          {isSampelWo ? (
            <>
              <div style={WO_LABEL}>Status</div>
              <div style={{ fontWeight: 600, textTransform: "uppercase" }}>Sampel Baru</div>
              <div style={{ fontSize: 10, color: "#888", marginTop: 2 }}>Belum dijahit</div>
            </>
          ) : (
            <>
              <div style={WO_LABEL}>Disetujui</div>
              <div style={{ fontWeight: 600, textTransform: "uppercase" }}>
                {formatDisplayName(sampel.approved_by) || "-"}
              </div>
              <div style={{ fontSize: 10, color: "#888", marginTop: 2 }}>
                {formatDateTime(sampel.approved_at)}
              </div>
            </>
          )}
        </div>
        <div style={{ width: 1, background: WO_LINE }} />
        <div style={{ flex: 1, padding: "9px 14px" }}>
          <div style={WO_LABEL}>Dibuat Oleh</div>
          <div style={{ fontWeight: 600, textTransform: "uppercase" }}>{creatorName || "-"}</div>
          <div style={{ fontSize: 10, color: "#888", marginTop: 2 }}>{fmtDate(sampel.tanggal)}</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 20, flexShrink: 0 }}>
        <div style={{ flex: 1 }}>
          <div style={WO_LABEL}>{isSampelWo ? "Size Sampel" : "Size yang Dipotong"}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {sizes.length === 0 ? (
              <span style={{ fontSize: 11, color: "#aaa" }}>— belum dipilih —</span>
            ) : (
              sizes.map((sz) => (
                <span
                  key={sz}
                  style={{
                    border: `1.5px solid ${WO_GREEN}`,
                    color: WO_GREEN,
                    padding: "4px 10px",
                    fontWeight: 700,
                    fontSize: 12,
                    textTransform: "uppercase",
                    letterSpacing: 0.5,
                  }}
                >
                  {sz}
                </span>
              ))
            )}
          </div>
        </div>
        {bahanItems.length > 0 && (
          <div style={{ flex: 1.2 }}>
            <div style={WO_LABEL}>Bahan yang Dipakai</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {bahanItems.map((b, i) => {
                const foto = b.foto ?? (i === 0 ? sampel.bahan_foto : null);
                return (
                  <div
                    key={`${b.nama_bahan}-${i}`}
                    style={{ display: "flex", alignItems: "center", gap: 8 }}
                  >
                    {foto ? (
                      <img
                        src={cldUrl(foto, { width: 80, height: 100, crop: "fill" })}
                        alt={b.nama_bahan}
                        style={{
                          width: 32,
                          height: 40,
                          objectFit: "cover",
                          border: "1px solid #ddd",
                        }}
                      />
                    ) : null}
                    <span style={{ fontWeight: 700, fontSize: 12 }}>{b.nama_bahan}</span>
                    <span
                      style={{
                        marginLeft: "auto",
                        color: "#888",
                        fontSize: 11,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {b.kode_bahan ?? ""}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {photosOnPage2 && (fotos.length > 0 || refFotos.length > 0) && (
        <div
          style={{
            flex: zonaHasContent(zona) ? "0 0 auto" : 1,
            minHeight: 0,
            display: "flex",
            alignItems: "flex-end",
            justifyContent: "flex-end",
          }}
        >
          <span style={{ ...WO_LABEL, marginBottom: 0 }} data-testid="wo-foto-p2">
            Foto → lihat halaman 2
          </span>
        </div>
      )}
      {!photosOnPage2 && (fotos.length > 0 || refFotos.length > 0) && (
        <div style={{ flex: 1, minHeight: 0, display: "flex", gap: 14 }}>
          {fotos.length > 0 && (
            <div
              style={{
                flex: refFotos.length === 0 ? 1 : refFotos.length >= 4 ? 1 : 1.3,
                minWidth: 0,
                display: "flex",
                flexDirection: "column",
              }}
            >
              <div style={WO_LABEL}>Foto Sampel Final (Acuan Potong)</div>
              <div style={{ flex: 1, minHeight: 0, display: "flex", gap: 10 }}>
                {fotos.map((url, i) => (
                  <div
                    key={url ?? i}
                    style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}
                  >
                    <WoPhoto url={url} alt={`sampel final ${i + 1}`} />
                  </div>
                ))}
              </div>
            </div>
          )}
          {refFotos.length > 0 && (
            <div
              style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}
              data-testid="wo-ref-fotos"
            >
              <div style={WO_LABEL}>Foto Referensi</div>
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  display: "grid",
                  gridTemplateColumns: `repeat(${refCols}, 1fr)`,
                  gridTemplateRows: `repeat(${refRows}, 1fr)`,
                  gap: 8,
                }}
              >
                {refFotos.map((r) => (
                  <WoPhoto key={r.url} url={r.url} alt={`Foto ${r.label}`} label={r.label} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <ZonaPrintBlock zona={zona} />

      <div
        style={{
          flexShrink: 0,
          borderTop: `1px solid ${WO_GREEN}`,
          paddingTop: 6,
          display: "flex",
          justifyContent: "space-between",
          fontSize: 9,
          color: "#888",
        }}
      >
        <span>
          {STORE_INFO.nama} · {STORE_INFO.website} · WA {STORE_INFO.wa}
        </span>
        <span>{sampel.nomor}</span>
      </div>
    </div>
  );
}

export default function WorkOrderModal({
  sampel,
  onClose,
}: {
  sampel: Sampel | null;
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);
  const { user } = useAuth();
  const logWorkOrder = useLogWorkOrder();
  const saveWoDraft = useSaveWoDraft();
  const contentRef = useRef<HTMLDivElement | null>(null);
  const photoPageRef = useRef<HTMLDivElement | null>(null);
  const { draft, saveDraft, clearDraft } = useWoDraft(sampel?.id);
  const [busy, setBusy] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [sizes, setSizes] = useState<string[]>(() => draft?.sizes ?? sampel?.wo_sizes ?? []);
  const [zonaCatatan, setZonaCatatan] = useState<ZonaCatatan>(
    () => draft?.zonaCatatan ?? sampel?.wo_catatan_zona ?? emptyZonaCatatan(),
  );
  const [selectedFotos, setSelectedFotos] = useState<string[]>(
    () => draft?.selectedFotos ?? (sampel?.foto ?? []).slice(0, MAX_WO_FOTOS),
  );
  const [copiedNotes, setCopiedNotes] = useState(false);
  const [refSelection, setRefSelection] = useState<string[] | null>(
    () => draft?.refSelection ?? null,
  );

  useEffect(() => {
    if (!sampel?.id) return;
    saveDraft({ sizes, selectedFotos, zonaCatatan, refSelection });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sampel?.id, sizes, selectedFotos, zonaCatatan, refSelection]);

  const creatorName = useMemo(
    () => formatDisplayName(user?.user_metadata?.full_name || user?.email),
    [user],
  );

  const allFotos = useMemo(() => listAllWoFotos(sampel), [sampel]);
  const refCandidates = useMemo(
    () => allFotos.filter((u) => !selectedFotos.includes(u)),
    [allFotos, selectedFotos],
  );
  const isSampelWo = sampel?.status === "planning";
  const defaultRefs = useMemo(() => refCandidates.slice(0, MAX_WO_REF_FOTOS), [refCandidates]);
  const selectedRefs = useMemo(
    () => (refSelection ? refSelection.filter((u) => refCandidates.includes(u)) : defaultRefs),
    [refSelection, refCandidates, defaultRefs],
  );
  const { text: notesText, refFotos } = useMemo(
    () => buildWoNotes(sampel, { excludeUrls: selectedFotos, selected: selectedRefs }),
    [sampel, selectedFotos, selectedRefs],
  );

  if (!sampel) return null;
  const current: Sampel = sampel;

  const fname = `work-order${isSampelWo ? "-sampel" : ""}-${sampel.nomor}.png`;
  const fotos = allFotos;

  function setZona(key: string, entry: ZonaEntry) {
    setZonaCatatan((prev) => ({ ...prev, [key]: entry }));
  }

  function toggleSize(sz: string) {
    setSizes((prev) => (prev.includes(sz) ? prev.filter((s) => s !== sz) : [...prev, sz]));
  }

  function toggleFoto(url: string) {
    setSelectedFotos((prev) => {
      if (prev.includes(url)) return prev.filter((u) => u !== url);
      if (prev.length >= MAX_WO_FOTOS) {
        toast.error(
          `Maksimal ${MAX_WO_FOTOS} foto yang bisa dicetak — hapus centang salah satu dulu`,
        );
        return prev;
      }
      return [...prev, url];
    });
  }

  function toggleRef(url: string) {
    if (selectedRefs.includes(url)) {
      setRefSelection(selectedRefs.filter((u) => u !== url));
    } else if (selectedRefs.length >= MAX_WO_REF_FOTOS) {
      toast.error(`Maksimal ${MAX_WO_REF_FOTOS} Foto Referensi — hapus centang salah satu dulu`);
    } else {
      setRefSelection([...selectedRefs, url]);
    }
  }

  async function copyNotes() {
    try {
      await navigator.clipboard.writeText(notesText);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = notesText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedNotes(true);
    setTimeout(() => setCopiedNotes(false), 1500);
  }

  async function capturePng(node: HTMLElement | null = contentRef.current): Promise<string | null> {
    if (!node) return null;
    const { toPng } = await import("html-to-image");
    return toPng(node, {
      cacheBust: true,
      pixelRatio: 2.5,
      backgroundColor: "#ffffff",
      width: 700,
    });
  }

  const hasFotos = selectedFotos.length > 0 || refFotos.length > 0;
  async function capturePages() {
    const pages = [(await capturePng()) as string];
    if (hasFotos && photoPageRef.current)
      pages.push((await capturePng(photoPageRef.current)) as string);
    return pages;
  }

  async function afterGenerate() {
    logWorkOrder({ sampel: current, sizes, zonaCatatan }).catch(() => {});
    clearDraft();
  }

  async function handleSaveDraft() {
    setSavingDraft(true);
    try {
      await saveWoDraft({ sampel: current, sizes, zonaCatatan });
      toast.success("Draft tersimpan ✓");
    } catch (err) {
      toast.error(friendlyError("menyimpan draft", err));
    } finally {
      setSavingDraft(false);
    }
  }

  async function handleDownload() {
    setBusy(true);
    try {
      const pages = await capturePages();
      pages.forEach((dataUrl, i) => {
        const a = document.createElement("a");
        a.href = dataUrl;
        a.download = i === 0 ? fname : fname.replace(/\.png$/, "-foto.png");
        a.click();
      });
      await afterGenerate();
      toast.success("Work Order diunduh ✓");
    } catch (err) {
      toast.error(friendlyError("membuat Work Order", err));
    } finally {
      setBusy(false);
    }
  }

  async function handlePrint() {
    setBusy(true);
    try {
      await printImageA4(await capturePages());
      await afterGenerate();
    } catch (err) {
      toast.error(friendlyError("mencetak", err));
    } finally {
      setBusy(false);
    }
  }

  async function handleShare() {
    setBusy(true);
    try {
      const pages = await capturePages();
      const files = await Promise.all(
        pages.map(async (dataUrl, i) => {
          const blob = await (await fetch(dataUrl)).blob();
          return new File([blob], i === 0 ? fname : fname.replace(/\.png$/, "-foto.png"), {
            type: "image/png",
          });
        }),
      );

      if (navigator.share && navigator.canShare?.({ files })) {
        await navigator.share({ files, title: `Work Order ${current.nomor}` });
      } else {
        pages.forEach((dataUrl, i) => {
          const a = document.createElement("a");
          a.href = dataUrl;
          a.download = files[i]!.name;
          a.click();
        });
      }
      await afterGenerate();
    } catch (err) {
      if ((err as Error | undefined)?.name !== "AbortError")
        toast.error(friendlyError("membagikan", err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] bg-aurum-surface">
      <div className="relative w-full h-[100dvh] flex flex-col overflow-hidden">
        <div className="flex-shrink-0 bg-aurum-surface-raised px-4 py-3 flex items-center justify-between">
          <div>
            <span className="text-sm text-aurum-text font-semibold">
              {isSampelWo ? "Work Order Sampel" : "Work Order"}
            </span>
            <span className="ml-2 text-xs text-aurum-accent font-mono">{sampel.nomor}</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={savingDraft}
              className="text-[10px] text-aurum-accent border border-aurum-accent/50 hover:border-aurum-accent px-2.5 py-1.5 transition disabled:opacity-40"
            >
              {savingDraft ? "Menyimpan..." : "Simpan Draft"}
            </button>
            <button
              aria-label="Tutup"
              onClick={onClose}
              className="text-aurum-text-muted hover:text-aurum-text transition text-xl leading-none"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0 lg:overflow-hidden lg:grid lg:grid-cols-[minmax(420px,42%)_1fr]">
          <div className="bg-aurum-surface border-b border-aurum-border px-4 py-3 space-y-3 lg:border-b-0 lg:border-r lg:overflow-y-auto lg:px-6 lg:py-5">
            <div>
              <p className="font-body text-[10px] text-aurum-text-muted mb-1.5">
                {isSampelWo ? "Size Sampel" : "Size yang Dipotong"}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SIZE_PRESETS.map(({ size }) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => toggleSize(size)}
                    className={`px-2.5 py-1 text-xs font-body border transition ${
                      sizes.includes(size)
                        ? "border-aurum-accent bg-aurum-accent-soft text-aurum-accent"
                        : "border-aurum-border text-aurum-text-muted hover:border-aurum-accent"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
            {fotos.length > 0 && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <p className="font-body text-[10px] text-aurum-text-muted">Foto yang Dicetak</p>
                  <span className="text-[10px] font-body text-aurum-text-muted/70">
                    {selectedFotos.length}/{MAX_WO_FOTOS} dipilih
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {fotos.map((url, i) => {
                    const checked = selectedFotos.includes(url);
                    const atMax = !checked && selectedFotos.length >= MAX_WO_FOTOS;
                    return (
                      <button
                        key={url ?? i}
                        type="button"
                        onClick={() => toggleFoto(url)}
                        className={`relative w-14 h-20 border-2 overflow-hidden transition ${
                          checked
                            ? "border-aurum-accent"
                            : atMax
                              ? "border-aurum-border opacity-25 cursor-not-allowed"
                              : "border-aurum-border opacity-40"
                        }`}
                      >
                        <img
                          src={cldUrl(url, { width: 112, height: 144, crop: "fill" })}
                          className="w-full h-full object-cover"
                          alt={`foto ${i + 1}`}
                        />
                        <span
                          className={`absolute top-0.5 right-0.5 w-4 h-4 rounded-full flex items-center justify-center text-[9px] leading-none ${
                            checked
                              ? "bg-aurum-accent text-aurum-on-accent"
                              : "bg-black/50 text-aurum-on-accent/70"
                          }`}
                        >
                          {checked ? "✓" : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {refCandidates.length > 0 && (
              <div data-testid="ref-picker">
                <div className="flex items-center justify-between mb-1.5">
                  <p className="font-body text-[10px] text-aurum-text-muted">Foto Referensi</p>
                  <span className="text-[10px] font-body text-aurum-text-muted/70">
                    {selectedRefs.length}/{MAX_WO_REF_FOTOS} dipilih
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {refCandidates.map((url, i) => {
                    const checked = selectedRefs.includes(url);
                    const label = refFotos.find((r) => r.url === url)?.label;
                    const atMax = !checked && selectedRefs.length >= MAX_WO_REF_FOTOS;
                    return (
                      <button
                        key={url}
                        type="button"
                        onClick={() => toggleRef(url)}
                        className={`relative w-14 h-20 border-2 overflow-hidden transition ${
                          checked
                            ? "border-aurum-accent"
                            : atMax
                              ? "border-aurum-border opacity-25 cursor-not-allowed"
                              : "border-aurum-border opacity-40"
                        }`}
                      >
                        <img
                          src={cldUrl(url, { width: 112, height: 144, crop: "fill" })}
                          className="w-full h-full object-cover"
                          alt={`referensi ${i + 1}`}
                        />
                        <span
                          className={`absolute top-0.5 right-0.5 min-w-4 h-4 px-0.5 rounded-full flex items-center justify-center text-[9px] font-bold leading-none ${
                            checked
                              ? "bg-aurum-accent text-aurum-on-accent"
                              : "bg-black/50 text-aurum-on-accent/70"
                          }`}
                        >
                          {checked ? (label ?? "✓") : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {notesText && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <p className="font-body text-[10px] text-aurum-text-muted">Catatan Approve</p>
                  <button
                    type="button"
                    onClick={copyNotes}
                    className="text-[10px] font-body text-aurum-accent hover:underline"
                  >
                    {copiedNotes ? "✓ Tersalin" : "Salin"}
                  </button>
                </div>
                <pre className="whitespace-pre-wrap font-body text-xs text-aurum-text bg-aurum-surface-raised border border-aurum-border px-3 py-2 max-h-56 overflow-y-auto lg:max-h-[38vh] lg:text-sm">
                  {notesText}
                </pre>
              </div>
            )}
            <ZonaChecklist
              zona={zonaCatatan}
              onChange={setZona}
              photos={allFotos}
              disabled={busy}
            />
          </div>

          <div className="bg-aurum-surface-raised lg:overflow-y-auto lg:h-full lg:px-6 lg:py-5">
            <ScaleToFitPreview contentWidth={700}>
              <div ref={contentRef}>
                <WorkOrderContent
                  sampel={sampel}
                  fotos={selectedFotos}
                  refFotos={refFotos}
                  sizes={sizes}
                  zona={zonaCatatan}
                  creatorName={creatorName}
                  photosOnPage2={hasFotos}
                />
              </div>
            </ScaleToFitPreview>
            {hasFotos && (
              <>
                <p className="px-4 pt-3 font-body text-[10px] text-aurum-text-muted">
                  Halaman 2 — foto
                </p>
                <ScaleToFitPreview contentWidth={700}>
                  <div ref={photoPageRef}>
                    <WorkOrderPhotoPage sampel={sampel} fotos={selectedFotos} refFotos={refFotos} />
                  </div>
                </ScaleToFitPreview>
              </>
            )}
          </div>
        </div>

        <div className="flex-shrink-0 border-t-2 border-aurum-border flex flex-col">
          {sizes.length === 0 && (
            <p className="text-[10px] text-aurum-warning text-center py-1.5 bg-aurum-warning/10">
              Pilih minimal 1 size sebelum membuat Work Order{isSampelWo ? " Sampel" : ""}
            </p>
          )}
          <div className="flex">
            <button
              onClick={onClose}
              className="py-4 px-5 text-sm font-semibold text-aurum-text-muted hover:text-aurum-text transition border-r border-aurum-border"
            >
              Tutup
            </button>
            <button
              onClick={handlePrint}
              disabled={busy || sizes.length === 0}
              className="flex-1 py-4 text-sm font-semibold bg-aurum-accent text-aurum-on-accent border-r border-aurum-border hover:bg-aurum-accent-hover transition disabled:opacity-40"
            >
              {busy ? "Memproses..." : "Cetak A4"}
            </button>
            <button
              onClick={handleDownload}
              disabled={busy || sizes.length === 0}
              className="flex-1 py-4 text-sm font-semibold text-aurum-accent border-r border-aurum-border hover:bg-aurum-accent/10 transition disabled:opacity-40"
            >
              {busy ? "Memproses..." : "Unduh PNG"}
            </button>
            <button
              onClick={handleShare}
              disabled={busy || sizes.length === 0}
              className="flex-1 py-4 text-sm font-semibold text-aurum-accent hover:bg-aurum-accent/10 transition disabled:opacity-40"
            >
              {busy ? "Memproses..." : "Bagikan"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
