import ScaleToFitPreview from "@deera/shared/components/ScaleToFitPreview";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { toPng } from "html-to-image";
import { jsPDF } from "jspdf";
import { Fragment, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CmtKasbonRow, KirimGroup } from "../schema";
import { buildInvoiceCmt, buildInvoiceCmtName, groupRowsByKode } from "../utils";

const GOLD = "#a8925a";

const labelStyle: React.CSSProperties = {
  fontSize: 9,
  textTransform: "uppercase",
  letterSpacing: 2,
  color: GOLD,
  fontWeight: "bold",
  marginBottom: 5,
};

function fmtDate(iso: string | Date | null | undefined): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function fmtRp(n: number | string | null | undefined): string {
  return `Rp ${(Number(n) || 0).toLocaleString("id-ID")}`;
}

function toFileName(name: string | null | undefined): string {
  const safe = (name ?? "").replace(/[^A-Za-z0-9 ._-]+/g, "").trim();
  return safe || "invoice-cmt";
}

function SummaryRow({
  label,
  value,
  strong = false,
  color,
}: {
  label: string;
  value: string;
  strong?: boolean;
  color?: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        padding: strong ? "10px 12px" : "6px 12px",
        fontSize: strong ? 14 : 12,
        fontWeight: strong ? 800 : 400,
        background: strong ? "#1a1a1a" : "transparent",
        color: strong ? "#fff" : (color ?? "#1a1a1a"),
      }}
    >
      <span>{label}</span>
      <span style={{ fontWeight: 700 }}>{value}</span>
    </div>
  );
}

export default function InvoiceCmtModal({
  group,
  kasbonRows = [],
  dibayar = false,
  onClose,
}: {
  group: KirimGroup | null;
  kasbonRows?: CmtKasbonRow[];
  dibayar?: boolean;
  onClose: () => void;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const inv = group ? buildInvoiceCmt(group, kasbonRows, { dibayar }) : null;
  const kodeGroups = inv ? groupRowsByKode(inv.lines) : [];
  const docName = group ? buildInvoiceCmtName(group.namaVendor, kodeGroups) : "";
  const invoiceNo = group ? `INV-${group.kirimNo}` : "";

  useBackButtonClose(!!group, onClose);

  useEffect(() => {
    if (!group) return;
    const prevTitle = document.title;
    document.title = docName;
    return () => {
      document.title = prevTitle;
    };
  }, [group, docName]);

  if (!group || !inv) return null;

  const fname = `${toFileName(docName)}.pdf`;
  const namaVendor = group.namaVendor;
  const totalTransfer = inv.totalTransfer;

  async function buildPdf() {
    const node = contentRef.current as HTMLDivElement;
    const pixelRatio = 2.5;
    const width = (node.offsetWidth || 600) * pixelRatio;
    const height = (node.offsetHeight || 1) * pixelRatio;
    const dataUrl = await toPng(node, {
      cacheBust: true,
      pixelRatio,
      backgroundColor: "#ffffff",
      width: 600,
    });
    const pdf = new jsPDF({ unit: "px", format: [width, height] });
    pdf.addImage(dataUrl, "PNG", 0, 0, width, height);
    return pdf;
  }

  async function handleDownload() {
    setBusy(true);
    try {
      const pdf = await buildPdf();
      pdf.save(fname);
    } catch (e) {
      console.error("Download gagal:", e);
    } finally {
      setBusy(false);
    }
  }

  async function handleShare() {
    setBusy(true);
    try {
      const pdf = await buildPdf();
      const blob = pdf.output("blob");
      const file = new File([blob], fname, { type: "application/pdf" });

      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: docName,
          text: `Invoice CMT\n${invoiceNo}\nVendor: ${namaVendor}\nTotal ditransfer: ${fmtRp(totalTransfer)}`,
        });
      } else {
        pdf.save(fname);
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") console.error("Share gagal:", err);
    } finally {
      setBusy(false);
    }
  }

  const cell = { padding: "6px 10px" };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-white w-full max-w-2xl mx-auto shadow-2xl overflow-hidden max-h-[95dvh] flex flex-col">
        <div className="flex-shrink-0 bg-aurum-surface-raised px-4 py-3 flex items-center justify-between">
          <div>
            <span className="text-sm tracking-[0.15em] uppercase text-white font-medium">
              Invoice CMT
            </span>
            <span className="ml-2 text-xs text-aurum-accent font-mono">{group.kirimNo}</span>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup invoice"
            className="text-white/60 hover:text-white transition text-xl leading-none"
          >
            ✕
          </button>
        </div>

        <div
          data-testid="invoice-cmt-body"
          className="overflow-y-auto [scrollbar-gutter:stable] flex-1 bg-white"
        >
          <ScaleToFitPreview contentWidth={600}>
            <div
              ref={contentRef}
              style={{
                fontFamily: "Georgia, 'Times New Roman', serif",
                fontSize: 13,
                color: "#1a1a1a",
                background: "#fff",
                padding: "32px 36px",
                width: 600,
                boxSizing: "border-box",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  paddingBottom: 16,
                  borderBottom: `3px solid ${GOLD}`,
                  marginBottom: 20,
                }}
              >
                <div>
                  <div style={{ fontSize: 22, fontWeight: "bold", letterSpacing: 4, color: GOLD }}>
                    DEERA
                  </div>
                  <div
                    style={{
                      fontSize: 9,
                      letterSpacing: 3,
                      textTransform: "uppercase",
                      color: "#888",
                      marginTop: 2,
                    }}
                  >
                    INDONESIA
                  </div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div
                    style={{
                      fontSize: 15,
                      fontWeight: "bold",
                      letterSpacing: 3,
                      textTransform: "uppercase",
                    }}
                  >
                    Invoice
                  </div>
                  <div style={{ fontSize: 10, color: "#888", marginTop: 2 }}>Upah CMT Jahit</div>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: "bold",
                      color: GOLD,
                      marginTop: 3,
                      letterSpacing: 1,
                    }}
                  >
                    {invoiceNo}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", border: "1px solid #ddd", marginBottom: 20 }}>
                <div style={{ flex: 1, padding: "12px 16px" }}>
                  <div style={labelStyle}>Kepada (Vendor CMT)</div>
                  <div style={{ fontSize: 15, fontWeight: "bold" }}>{group.namaVendor}</div>
                  <div style={{ fontSize: 10, color: "#888", marginTop: 3 }}>
                    No. kirim: {group.kirimNo}
                  </div>
                </div>
                <div style={{ width: 1, background: "#ddd" }} />
                <div style={{ flex: 1, padding: "12px 16px", fontSize: 11 }}>
                  <div style={labelStyle}>Tanggal</div>
                  <div>Invoice: {fmtDate(new Date())}</div>
                  <div style={{ color: "#666", marginTop: 2 }}>
                    Kirim: {fmtDate(group.tanggalKirim)}
                  </div>
                  {group.tanggalSetor && (
                    <div style={{ color: "#666", marginTop: 2 }}>
                      Setor: {fmtDate(group.tanggalSetor)}
                    </div>
                  )}
                </div>
              </div>

              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  marginBottom: 16,
                  fontSize: 11.5,
                }}
              >
                <thead>
                  <tr style={{ background: GOLD, color: "#fff" }}>
                    <th style={{ ...cell, padding: "8px 10px", textAlign: "left" }}>
                      Kode / Ukuran
                    </th>
                    <th style={{ ...cell, padding: "8px 10px", textAlign: "left" }}>Warna</th>
                    <th style={{ ...cell, padding: "8px 10px", textAlign: "right" }}>Qty</th>
                    <th style={{ ...cell, padding: "8px 10px", textAlign: "right" }}>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {kodeGroups.map((kg) => (
                    <Fragment key={kg.kode}>
                      <tr
                        style={{
                          background: "#f5f0e8",
                          borderTop: "1.5px solid #ddd",
                          borderBottom: "1px solid #ddd",
                        }}
                      >
                        <td colSpan={2} style={{ ...cell, fontWeight: 800, fontSize: 12 }}>
                          {kg.kode}
                        </td>
                        <td style={{ ...cell, textAlign: "right", fontWeight: 700, color: "#888" }}>
                          {kg.totalQty} pcs
                        </td>
                        <td style={{ ...cell, textAlign: "right", fontWeight: 700, color: "#888" }}>
                          {fmtRp(kg.totalQty * inv.hargaUpah)}
                        </td>
                      </tr>
                      {kg.rows.map((r) => (
                        <tr key={r.id} style={{ borderBottom: "1px solid #eee" }}>
                          <td
                            style={{
                              ...cell,
                              paddingLeft: 20,
                              color: "#444",
                              textTransform: "uppercase",
                            }}
                          >
                            {r.size}
                          </td>
                          <td style={{ ...cell, color: "#666", textTransform: "uppercase" }}>
                            {r.warna && r.warna !== "_" ? r.warna : "—"}
                          </td>
                          <td style={{ ...cell, textAlign: "right", fontWeight: 700 }}>
                            {r.qty}
                            {!r.sudahSetor && <span style={{ color: "#b45309" }}>*</span>}
                          </td>
                          <td style={{ ...cell, textAlign: "right" }}>{fmtRp(r.subtotal)}</td>
                        </tr>
                      ))}
                    </Fragment>
                  ))}
                </tbody>
              </table>

              {inv.adaPerkiraan && (
                <div style={{ fontSize: 10, color: "#b45309", marginBottom: 12 }}>
                  * Belum disetor, memakai jumlah kirim (perkiraan).
                </div>
              )}

              <div style={{ border: "1px solid #ddd", marginBottom: 16 }}>
                <SummaryRow
                  label={`Total upah (${inv.totalQty} pcs × ${fmtRp(inv.hargaUpah)})`}
                  value={fmtRp(inv.totalModal)}
                />
                {inv.kasbonDipakai > 0 && (
                  <SummaryRow
                    label="Sudah dibayar"
                    value={`-${fmtRp(inv.kasbonDipakai)}`}
                    color="#b45309"
                  />
                )}
                <SummaryRow
                  label={inv.dibayar ? "Total ditransfer" : "Total akan ditransfer"}
                  value={fmtRp(inv.totalTransfer)}
                  strong
                />
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 16,
                  fontSize: 11,
                  marginBottom: 18,
                }}
              >
                {inv.sisaKasbonSetelah > 0 ? (
                  <div>
                    <div style={labelStyle}>Sisa sudah dibayar</div>
                    <div style={{ fontWeight: 700 }}>{fmtRp(inv.sisaKasbonSetelah)}</div>
                    <div style={{ fontSize: 9, color: "#888", marginTop: 2 }}>
                      dipotong di invoice berikutnya
                    </div>
                  </div>
                ) : (
                  <div />
                )}
                <div style={{ textAlign: "right" }}>
                  <div style={labelStyle}>Status</div>
                  <div style={{ fontWeight: 700, color: inv.dibayar ? "#047857" : "#1a1a1a" }}>
                    {inv.dibayar
                      ? `LUNAS${inv.tanggalBayar ? ` · ${fmtDate(inv.tanggalBayar)}` : ""}`
                      : "Belum dibayar"}
                  </div>
                </div>
              </div>

              {group.rows?.[0]?.catatan && (
                <div
                  style={{
                    background: "#faf9f7",
                    borderLeft: "3px solid #ddd",
                    padding: "9px 14px",
                    marginBottom: 18,
                    fontSize: 11,
                    color: "#555",
                  }}
                >
                  <div style={{ ...labelStyle, marginBottom: 4 }}>Keterangan</div>
                  {group.rows[0].catatan}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 32 }}>
                <div style={{ width: 220, textAlign: "center" }}>
                  <div
                    style={{
                      fontSize: 9,
                      textTransform: "uppercase",
                      letterSpacing: 2,
                      color: "#888",
                      marginBottom: 6,
                    }}
                  >
                    Hormat kami
                  </div>
                  <div
                    style={{
                      fontFamily: "Hallrack, cursive",
                      fontSize: 32,
                      height: 54,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    Deera Indonesia
                  </div>
                  <div style={{ borderTop: "1px solid #333", paddingTop: 6 }}>
                    <div style={{ fontWeight: "bold", fontSize: 12 }}>DEERA INDONESIA</div>
                  </div>
                </div>
              </div>

              <div
                style={{
                  marginTop: 32,
                  borderTop: "1px solid #eee",
                  paddingTop: 10,
                  textAlign: "center",
                  fontSize: 9,
                  color: "#aaa",
                  letterSpacing: 1,
                }}
              >
                DEERA INDONESIA · Dokumen ini digenerate otomatis · {invoiceNo}
              </div>
            </div>
          </ScaleToFitPreview>
        </div>

        <div className="flex-shrink-0 border-t-2 border-aurum-border flex">
          <button
            onClick={onClose}
            className="py-4 px-5 text-sm tracking-[0.1em] uppercase font-semibold text-aurum-text-muted hover:text-aurum-text transition border-r border-aurum-border"
          >
            Tutup
          </button>
          <button
            onClick={handleDownload}
            disabled={busy}
            className="flex-1 py-4 text-sm tracking-[0.1em] uppercase font-semibold text-aurum-accent border-r border-aurum-border hover:bg-aurum-accent/10 transition disabled:opacity-40"
          >
            {busy ? "Memproses..." : "Unduh PDF"}
          </button>
          <button
            onClick={handleShare}
            disabled={busy}
            className="flex-1 py-4 text-sm tracking-[0.1em] uppercase font-semibold text-aurum-accent hover:bg-aurum-accent/10 transition disabled:opacity-40"
          >
            {busy ? "Memproses..." : "Bagikan PDF"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
