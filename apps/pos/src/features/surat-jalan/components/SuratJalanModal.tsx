import { toast } from "@deera/shared/features/toast/hooks";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import { type CSSProperties, useState } from "react";
import { downloadSuratJalan, shareSuratJalan, suratJalanLogoUrls, useSuratJalan } from "../hooks";
import type { SuratJalanData, SuratJalanSale } from "../schema";

const GREEN = "#1A472A";
const cell: CSSProperties = { padding: "6px 8px", borderBottom: "1px solid #ddd" };

export default function SuratJalanModal({
  sale,
  onClose,
}: {
  sale: SuratJalanSale | null;
  onClose: () => void;
}) {
  useBackButtonClose(true, onClose);
  const data = useSuratJalan(sale);
  const [busy, setBusy] = useState(false);

  async function run(action: (data: SuratJalanData) => Promise<unknown>) {
    setBusy(true);
    try {
      await action(data);
    } catch (err) {
      toast.error("PDF surat jalan tidak bisa dibuat. Coba lagi.");
      console.error("Surat jalan gagal:", err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />
      <div className="relative bg-aurum-surface w-full max-w-lg h-[100dvh] md:h-auto md:max-h-[90dvh] flex flex-col border-t-2 md:border-2 border-aurum-border shadow-xl">
        <div className="flex items-center justify-between px-4 py-4 border-b border-aurum-border flex-shrink-0">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-aurum-text">Surat Jalan</h2>
            <p className="text-xs text-aurum-text-muted truncate">{data.no} · PDF A4 tanpa harga</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="text-2xl px-2 text-aurum-text-muted"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 bg-aurum-surface-raised">
          <div
            data-testid="surat-jalan-preview"
            style={{
              background: "#fff",
              color: "#000",
              padding: 16,
              fontFamily: "Helvetica, Arial, sans-serif",
              fontSize: 12,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: `3px double ${GREEN}`,
                paddingBottom: 8,
                marginBottom: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <img src={suratJalanLogoUrls.mark} alt="" style={{ height: 34 }} />
                <img src={suratJalanLogoUrls.word} alt="DEERA" style={{ height: 22 }} />
              </div>
              <div style={{ textAlign: "right" }}>
                <strong style={{ color: GREEN, fontSize: 15 }}>SURAT JALAN</strong>
                <div style={{ fontSize: 11 }}>{data.no}</div>
              </div>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                marginBottom: 10,
              }}
            >
              <div>
                <div style={{ fontSize: 10, color: "#666" }}>KEPADA</div>
                <strong>{data.buyer || "-"}</strong>
                {data.hp && <div>{data.hp}</div>}
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 10, color: "#666" }}>TANGGAL</div>
                <strong>{data.tanggal}</strong>
                {data.lokasi && <div>Dikirim dari: {data.lokasi}</div>}
              </div>
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: GREEN, color: "#fff", textAlign: "left" }}>
                  <th style={cell}>No</th>
                  <th style={cell}>Kode</th>
                  <th style={cell}>Ukuran</th>
                  <th style={{ ...cell, textAlign: "right" }}>Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={`${r.kode}|${r.size}`}>
                    <td style={cell}>{r.no}</td>
                    <td style={{ ...cell, fontWeight: 700 }}>{r.kode}</td>
                    <td style={cell}>{r.size || "-"}</td>
                    <td style={{ ...cell, textAlign: "right", fontWeight: 700 }}>{r.qty} pcs</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontWeight: 700,
                borderTop: `2px solid ${GREEN}`,
                color: GREEN,
                marginTop: 4,
                paddingTop: 6,
              }}
            >
              <span>TOTAL</span>
              <span>{data.total} pcs</span>
            </div>
          </div>
        </div>

        <div className="flex-shrink-0 border-t border-aurum-border p-4 flex gap-2">
          <button
            onClick={() => run(downloadSuratJalan)}
            disabled={busy || data.rows.length === 0}
            className="flex-1 py-3 border-2 border-aurum-border text-sm uppercase tracking-[0.1em] font-semibold text-aurum-text disabled:opacity-40"
          >
            {busy ? "Memproses…" : "Unduh PDF"}
          </button>
          <button
            onClick={() => run(shareSuratJalan)}
            disabled={busy || data.rows.length === 0}
            className="flex-1 py-3 bg-aurum-accent text-aurum-on-accent text-sm tracking-[0.1em] uppercase font-semibold hover:bg-aurum-accent-hover disabled:opacity-40"
          >
            {busy ? "Memproses…" : "Bagikan PDF"}
          </button>
        </div>
      </div>
    </div>
  );
}
