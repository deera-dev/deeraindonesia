import { STORE_INFO } from "@deera/shared/lib/storeInfo";
import { Fragment, type ReactNode } from "react";
import { suratJalanLogoUrls } from "../hooks";
import { type TransferSuratJalanView, warnaLabel } from "../utils";

const GREEN = "#1A472A";
const TONE: Record<string, { background: string; color: string }> = {
  pending: { background: "#FFF8E6", color: "#7A5C1E" },
  approved: { background: "#E8F5E9", color: "#1B5E20" },
  rejected: { background: "#FFEBEE", color: "#B71C1C" },
};
const label = {
  fontSize: 9,
  fontWeight: 700,
  color: GREEN,
  background: "#EDF3EE",
  padding: "4px 8px",
};
const cell = { padding: "6px 8px", borderBottom: "1px solid #ddd" };

function Box({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ flex: 1, border: "1px solid #d6dcd7" }}>
      <div style={label}>{title}</div>
      <div style={{ padding: "8px" }}>{children}</div>
    </div>
  );
}

export default function SuratJalanPreview({ view }: { view: TransferSuratJalanView }) {
  return (
    <div
      data-testid="surat-jalan-preview"
      style={{
        background: "#fff",
        color: "#1a1a1a",
        padding: 20,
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
          paddingBottom: 10,
          marginBottom: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <img src={suratJalanLogoUrls.mark} alt="" style={{ height: 36 }} />
          <img src={suratJalanLogoUrls.word} alt="DEERA" style={{ height: 24 }} />
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ color: GREEN, fontSize: 17, fontWeight: 700 }}>SURAT JALAN</div>
          <div style={{ fontSize: 11, color: "#666" }}>
            {view.no} · {view.tanggal}
          </div>
        </div>
      </div>

      <div
        style={{
          ...(TONE[view.status.tone] ?? { background: "#EDF3EE", color: GREEN }),
          textAlign: "center",
          fontWeight: 700,
          fontSize: 10,
          padding: 5,
          marginBottom: 10,
        }}
      >
        {view.status.label}
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        <Box title="DARI">
          <strong style={{ fontSize: 14 }}>{view.fromLabel}</strong>
        </Box>
        <Box title="TUJUAN">
          <strong style={{ fontSize: 14 }}>{view.toLabel}</strong>
        </Box>
        <Box title="DIBUAT OLEH">
          <strong style={{ textTransform: "uppercase" }}>{view.creator}</strong>
          <div style={{ fontSize: 10, color: "#666" }}>{view.createdAt}</div>
        </Box>
      </div>

      {view.notes && (
        <div
          style={{
            background: "#F8FAF8",
            borderLeft: "3px solid #A8925A",
            padding: "6px 10px",
            marginBottom: 10,
          }}
        >
          <div style={{ fontSize: 9, fontWeight: 700, color: GREEN }}>Keterangan</div>
          {view.notes}
        </div>
      )}

      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: GREEN, color: "#fff", textAlign: "left" }}>
            <th style={cell}>Kode / Ukuran</th>
            <th style={cell}>Warna</th>
            <th style={{ ...cell, textAlign: "right" }}>Jumlah</th>
          </tr>
        </thead>
        <tbody>
          {view.groups.map((g) => (
            <Fragment key={g.kode}>
              <tr style={{ background: "#EDF3EE", color: GREEN, fontWeight: 700 }}>
                <td colSpan={2} style={cell}>
                  {g.kode}
                </td>
                <td style={{ ...cell, textAlign: "right" }}>{g.total} pcs</td>
              </tr>
              {g.rows.map((item, i) => (
                <tr key={`${g.kode}-${i}`}>
                  <td style={{ ...cell, paddingLeft: 20 }}>{item.size}</td>
                  <td style={{ ...cell, color: "#666" }}>{warnaLabel(item.warna)}</td>
                  <td style={{ ...cell, textAlign: "right", fontWeight: 700 }}>{item.qty}</td>
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontWeight: 700,
          color: GREEN,
          borderTop: `2px solid ${GREEN}`,
          background: "#EDF3EE",
          padding: "6px 8px",
        }}
      >
        <span>TOTAL</span>
        <span>{view.totalQty} pcs</span>
      </div>

      {view.approvedAt && (
        <div style={{ marginTop: 8, fontWeight: 700, color: GREEN }}>
          ✓ Disetujui oleh <span style={{ textTransform: "uppercase" }}>{view.approver}</span> ·{" "}
          {view.approvedAt}
        </div>
      )}

      <div
        style={{
          marginTop: 14,
          borderTop: `1px solid ${GREEN}`,
          paddingTop: 6,
          fontSize: 9,
          color: "#888",
        }}
      >
        {STORE_INFO.nama} · WA {STORE_INFO.wa}
      </div>
    </div>
  );
}
