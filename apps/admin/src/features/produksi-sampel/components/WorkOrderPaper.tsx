import { cldUrl } from "@deera/shared/lib/cloudinary";
import { STORE_INFO } from "@deera/shared/lib/storeInfo";
import { SURAT_JALAN_GREEN, SURAT_JALAN_LOGOS } from "@deera/shared/lib/suratJalanPdf";
import type { CSSProperties } from "react";
import type { Sampel, ZonaCatatan, ZonaEntry } from "../schema";
import {
  fmtDate,
  formatDisplayName,
  markedZones,
  photoGridDims,
  planTitle,
  splitCatatanPoints,
  WO_ZONA,
  zonaHasContent,
} from "../utils";

export interface RefFoto {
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

export function WorkOrderPhotoPage({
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
  const marked = markedZones(zona);
  if (marked.length === 0) return null;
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
        {WO_ZONA.filter((z) => marked.includes(z.key)).map((z) => {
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
                    Ikut foto
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {marked.length < WO_ZONA.length && (
        <p style={{ margin: "8px 0 0", fontSize: 11, color: "#555", flexShrink: 0 }}>
          Bagian lain ikut foto.
        </p>
      )}
    </div>
  );
}

export function WorkOrderContent({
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
          <div style={WO_LABEL}>Rencana</div>
          <div style={{ fontSize: 15, fontWeight: "bold", lineHeight: 1.2 }}>
            {planTitle(sampel)}
          </div>
          {sampel.repeat_dari_kode && (
            <div style={{ fontSize: 10, color: "#888", marginTop: 2 }}>
              Model {sampel.repeat_dari_kode}
            </div>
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
