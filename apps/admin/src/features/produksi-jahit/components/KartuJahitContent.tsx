import type { JahitCard } from "../schema";
import { fmtDate } from "../utils";

export const CARD_W_MM = 58;
export const CARD_H_MM = 98;

const GREEN = "#1B492D";
const LOGO_H_MM = 7;

const NOTE_LINES = [
  "Pastikan model dan jumlah potongan sesuai.",
  "Mohon simpan kartu ini dengan baik.",
  "Kartu wajib disertakan saat penyetoran hasil jahit.",
];

function FieldRow({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", gap: "4mm", marginBottom: "1.6mm", overflow: "hidden" }}>
      {children}
    </div>
  );
}

function FieldInline({
  label,
  value,
  underline = false,
  wide = false,
}: {
  label: string;
  value: string;
  underline?: boolean;
  wide?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-end",
        gap: "1.3mm",
        flex: underline || wide ? "1 1 auto" : "0 0 auto",
        minWidth: 0,
      }}
    >
      <span style={{ fontWeight: 700, fontSize: "3mm", color: GREEN, whiteSpace: "nowrap" }}>
        {label}
      </span>
      <span
        style={{
          fontSize: "2.9mm",
          color: "#111",
          textTransform: "uppercase",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
          flex: underline || wide ? "1 1 auto" : "0 0 auto",
          minWidth: 0,
          borderBottom: underline ? `0.25mm solid ${GREEN}` : "none",
          minHeight: underline ? "3.2mm" : undefined,
        }}
      >
        {value}
      </span>
    </div>
  );
}

export default function KartuJahitContent({
  card,
  qrDataUrl,
}: {
  card: JahitCard & { tukangPotongNama?: string | null };
  qrDataUrl?: string;
}) {
  const tukangPotong = card.tukangPotongNama ?? card.produksi_batch?.tukang_potong_nama ?? "";
  const tanggalProduksi = fmtDate(card.produksi_batch?.tanggal_produksi);

  return (
    <div
      style={{
        width: `${CARD_W_MM}mm`,
        height: `${CARD_H_MM}mm`,
        position: "relative",
        background: "#fff",
        color: "#111",
        fontFamily: "Arial, Helvetica, sans-serif",
        boxSizing: "border-box",
        border: `1mm solid ${GREEN}`,
        overflow: "hidden",
      }}
    >
      <img
        src="/kartu-jahit-logo-watermark.svg"
        alt=""
        aria-hidden="true"
        style={{
          position: "absolute",
          bottom: "-9mm",
          right: "-11mm",
          width: "44mm",
          opacity: 0.07,
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "relative",
          padding: "3mm",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: "2mm",
          }}
        >
          <img
            src="/kartu-jahit-logo-text.svg"
            alt="DEERA Production"
            style={{ height: `${LOGO_H_MM}mm`, width: "auto", display: "block", flexShrink: 0 }}
          />
          <div style={{ textAlign: "right" }}>
            <div
              style={{ fontWeight: 700, fontSize: "2.8mm", color: "#111", whiteSpace: "nowrap" }}
            >
              {tanggalProduksi}
            </div>
            <div
              style={{ fontSize: "1.7mm", color: GREEN, marginTop: "0.8mm", whiteSpace: "nowrap" }}
            >
              Dipotong oleh
            </div>
            <div
              style={{
                fontWeight: 700,
                fontSize: "2.6mm",
                color: "#111",
                marginTop: "0.2mm",
                whiteSpace: "nowrap",
              }}
            >
              {tukangPotong || "-"}
            </div>
          </div>
        </div>
        <div style={{ borderTop: `0.6mm solid ${GREEN}`, margin: "1.8mm 0 2mm" }} />

        <FieldRow>
          <FieldInline label="Kode :" value={card.kode_produk ?? ""} />
          <FieldInline label="Jumlah :" value={card.qty ? String(card.qty) : ""} />
        </FieldRow>
        <FieldRow>
          <FieldInline label="Ukuran :" value={card.size ?? ""} wide />
        </FieldRow>
        <FieldRow>
          <FieldInline
            label="Warna :"
            value={card.warna && card.warna !== "_" ? card.warna : "-"}
            wide
          />
        </FieldRow>
        <FieldRow>
          <FieldInline label="Penjahit :" value="" underline />
        </FieldRow>

        <div style={{ marginBottom: "1.6mm" }}>
          <div style={{ fontWeight: 700, fontSize: "3mm", color: GREEN, marginBottom: "0.6mm" }}>
            Info Tambahan :
          </div>
          <div style={{ borderBottom: `0.25mm solid ${GREEN}`, height: "3.4mm" }} />
          <div
            style={{ borderBottom: `0.25mm solid ${GREEN}`, height: "3.4mm", marginTop: "1mm" }}
          />
        </div>

        <div style={{ marginTop: "auto" }}>
          {qrDataUrl && (
            <div style={{ display: "flex", justifyContent: "center", marginBottom: "2mm" }}>
              <img
                src={qrDataUrl}
                alt={`Barcode kartu ${card.id}`}
                style={{ width: "24mm", height: "24mm" }}
              />
            </div>
          )}

          <div>
            <div
              style={{ fontWeight: 700, fontSize: "2.5mm", color: GREEN, marginBottom: "0.6mm" }}
            >
              Note
            </div>
            <div style={{ fontSize: "1.9mm", lineHeight: 1.4, color: "#333" }}>
              {NOTE_LINES.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
