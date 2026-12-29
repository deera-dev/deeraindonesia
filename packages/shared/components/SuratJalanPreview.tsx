import { Fragment } from "react";
import { STORE_INFO } from "../lib/storeInfo";
import {
  SURAT_JALAN_GREEN as GREEN,
  SURAT_JALAN_LOGOS,
  type SuratJalanBox,
  type SuratJalanSpec,
} from "../lib/suratJalanPdf";

const TINT = "#EDF3EE";
const TONE: Record<string, { background: string; color: string }> = {
  pending: { background: "#FFF8E6", color: "#7A5C1E" },
  approved: { background: "#E8F5E9", color: "#1B5E20" },
  rejected: { background: "#FFEBEE", color: "#B71C1C" },
};
const cell = { padding: "6px 8px", borderBottom: "1px solid #ddd" };

function Line({
  line,
  first,
}: {
  line: Exclude<SuratJalanBox["lines"][number], null | undefined | false>;
  first: boolean;
}) {
  if (Array.isArray(line)) {
    return (
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
        <span style={{ color: "#666" }}>{line[0]}</span>
        <strong>{line[1]}</strong>
      </div>
    );
  }
  return first ? (
    <strong style={{ fontSize: 14, display: "block" }}>{line}</strong>
  ) : (
    <div style={{ fontSize: 10, color: "#666" }}>{line}</div>
  );
}

function GroupRow({
  spec,
  row,
}: {
  spec: SuratJalanSpec;
  row: { group: string; right?: string; extra?: Record<string, string> };
}) {
  const qtyKey = spec.columns.some((c) => c.key === spec.qtyKey)
    ? spec.qtyKey
    : spec.columns[spec.columns.length - 1]?.key;
  const valueOf = (key: string) => (key === qtyKey ? row.right : row.extra?.[key]);
  const firstValue = spec.columns.findIndex((c, i) => i > 0 && valueOf(c.key));
  const span = firstValue > 0 ? firstValue : spec.columns.length;
  return (
    <tr style={{ background: TINT, color: GREEN, fontWeight: 700 }}>
      <td colSpan={span} style={cell}>
        {row.group}
      </td>
      {spec.columns.slice(span).map((c) => (
        <td key={c.key} style={{ ...cell, textAlign: c.align ?? "left" }}>
          {valueOf(c.key)}
        </td>
      ))}
    </tr>
  );
}

export default function SuratJalanPreview({ spec }: { spec: SuratJalanSpec }) {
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
          <img src={SURAT_JALAN_LOGOS.mark.src} alt="" style={{ height: 36 }} />
          <img src={SURAT_JALAN_LOGOS.word.src} alt="DEERA" style={{ height: 24 }} />
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ color: GREEN, fontSize: 17, fontWeight: 700 }}>
            {spec.title ?? "SURAT JALAN"}
          </div>
          <div style={{ fontSize: 11, color: "#666" }}>{spec.subtitle ?? "Delivery Order"}</div>
        </div>
      </div>

      {spec.badge && (
        <div
          style={{
            ...(TONE[spec.badge.tone] ?? { background: TINT, color: GREEN }),
            textAlign: "center",
            fontWeight: 700,
            fontSize: 10,
            padding: 5,
            marginBottom: 10,
          }}
        >
          {spec.badge.label}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
        {spec.boxes.map((box) => (
          <div key={box.title} style={{ flex: 1, border: "1px solid #d6dcd7" }}>
            <div
              style={{
                fontSize: 9,
                fontWeight: 700,
                color: GREEN,
                background: TINT,
                padding: "4px 8px",
              }}
            >
              {box.title}
            </div>
            <div style={{ padding: 8 }}>
              {box.lines
                .filter((l): l is string | [string, string] => !!l)
                .map((line, i) => (
                  <Line key={i} line={line} first={i === 0} />
                ))}
            </div>
          </div>
        ))}
      </div>

      {spec.note && (
        <div
          style={{
            background: "#F8FAF8",
            borderLeft: "3px solid #A8925A",
            padding: "6px 10px",
            marginBottom: 10,
          }}
        >
          <div style={{ fontSize: 9, fontWeight: 700, color: GREEN }}>{spec.note.title}</div>
          {spec.note.text}
        </div>
      )}

      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ background: GREEN, color: "#fff" }}>
            {spec.columns.map((c) => (
              <th key={c.key} style={{ ...cell, textAlign: c.align ?? "left" }}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {spec.rows.map((row, i) =>
            row.group !== undefined ? (
              <GroupRow key={i} spec={spec} row={row} />
            ) : (
              <tr key={i}>
                {spec.columns.map((c) => (
                  <td
                    key={c.key}
                    style={{
                      ...cell,
                      textAlign: c.align ?? "left",
                      fontWeight: c.style === "bold" ? 700 : 400,
                      color: c.style === "muted" ? "#666" : undefined,
                    }}
                  >
                    {c.check ? "☐" : String(row.cells?.[c.key] ?? "").trim()}
                  </td>
                ))}
              </tr>
            ),
          )}
        </tbody>
      </table>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontWeight: 700,
          color: GREEN,
          borderTop: `2px solid ${GREEN}`,
          background: TINT,
          padding: "6px 8px",
        }}
      >
        <span>{spec.total.label}</span>
        <span>{spec.total.value}</span>
      </div>
      {(spec.summary ?? []).map((l) => (
        <div
          key={l.label}
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "6px 8px",
            fontWeight: l.tone === "strong" ? 700 : 400,
            background: l.tone === "strong" ? GREEN : undefined,
            color: l.tone === "strong" ? "#fff" : l.tone === "minus" ? "#B45309" : undefined,
            borderBottom: l.tone === "strong" ? undefined : "1px solid #ddd",
          }}
        >
          <span>{l.label}</span>
          <strong>{l.value}</strong>
        </div>
      ))}
      {(spec.footnotes ?? []).map((t) => (
        <div key={t} style={{ marginTop: 6, fontSize: 10, color: "#666" }}>
          {t}
        </div>
      ))}
      {[spec.stamp, spec.remark]
        .filter((t): t is string => !!t)
        .map((t) => (
          <div
            key={t}
            style={{
              marginTop: 8,
              fontSize: 11,
              color: t === spec.stamp ? GREEN : "#666",
              fontWeight: t === spec.stamp ? 700 : 400,
            }}
          >
            {t}
          </div>
        ))}

      <div style={{ display: "flex", marginTop: 16 }}>
        {spec.signatures.length === 1 && <div style={{ flex: 1 }} />}
        {spec.signatures.map((s) => (
          <Fragment key={s.title}>
            <div style={{ flex: 1, textAlign: "center" }}>
              <div style={{ fontSize: 10, color: "#666", marginBottom: 32 }}>{s.title}</div>
              <div
                style={{
                  borderTop: "1px solid #333",
                  margin: "0 16px",
                  paddingTop: 4,
                  fontWeight: 700,
                }}
              >
                {s.name || "\u00a0"}
              </div>
              {s.sub && <div style={{ fontSize: 9, color: "#666" }}>{s.sub}</div>}
            </div>
          </Fragment>
        ))}
      </div>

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
