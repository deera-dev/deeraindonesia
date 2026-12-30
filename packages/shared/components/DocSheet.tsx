import { forwardRef, type ReactNode } from "react";
import { STORE_INFO } from "../lib/storeInfo";
import { SURAT_JALAN_GREEN, SURAT_JALAN_LOGOS } from "../lib/suratJalanPdf";

export const DOC = {
  green: SURAT_JALAN_GREEN,
  gold: "#A8925A",
  tint: "#EDF3EE",
  zebra: "#F8FAF8",
  line: "#D6DCD7",
  muted: "#6E6E6E",
  ink: "#1A1A1A",
  minus: "#B45309",
  plus: "#1B5E20",
  red: "#B71C1C",
};

const SANS = "Helvetica, Arial, sans-serif";

export async function waitForImages(root: HTMLElement | null): Promise<void> {
  if (!root) return;
  const pending = Array.from(root.querySelectorAll("img")).filter(
    (img) => !(img.complete && img.naturalWidth > 0) && typeof img.decode === "function",
  );
  await Promise.all(pending.map((img) => img.decode().catch(() => undefined)));
}

export const DocSheet = forwardRef<
  HTMLDivElement,
  {
    width?: number;
    title: string;
    subtitle?: ReactNode;
    no?: string;
    children: ReactNode;
  }
>(function DocSheet({ width = 380, title, subtitle, no, children }, ref) {
  return (
    <div
      ref={ref}
      data-testid="doc-sheet"
      style={{
        width,
        boxSizing: "border-box",
        background: "#fff",
        color: DOC.ink,
        fontFamily: SANS,
        fontSize: 12,
        padding: "18px 18px 12px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          paddingBottom: 10,
          borderBottom: `3px solid ${DOC.green}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
          <img src={SURAT_JALAN_LOGOS.mark.src} alt="" style={{ height: 34 }} />
          <img src={SURAT_JALAN_LOGOS.word.src} alt="DEERA" style={{ height: 22 }} />
        </div>
        <div style={{ textAlign: "right", minWidth: 0 }}>
          <div style={{ color: DOC.green, fontSize: 15, fontWeight: 700, letterSpacing: "0.02em" }}>
            {title}
          </div>
          {subtitle && (
            <div style={{ fontSize: 10, color: DOC.muted, marginTop: 2 }}>{subtitle}</div>
          )}
        </div>
      </div>
      <div style={{ height: 1.5, background: DOC.gold, marginTop: 2, marginBottom: 12 }} />
      {children}
      <div
        style={{
          marginTop: 14,
          paddingTop: 6,
          borderTop: `1px solid ${DOC.green}`,
          display: "flex",
          justifyContent: "space-between",
          gap: 8,
          fontSize: 8.5,
          color: "#888",
        }}
      >
        <span>
          {STORE_INFO.nama} · {STORE_INFO.website} · WA {STORE_INFO.wa}
        </span>
        {no && <span style={{ whiteSpace: "nowrap" }}>{no}</span>}
      </div>
    </div>
  );
});

export function DocBox({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ border: `1px solid ${DOC.line}`, marginBottom: 10 }}>
      <div
        style={{
          background: DOC.tint,
          color: DOC.green,
          fontSize: 9,
          fontWeight: 700,
          letterSpacing: "0.04em",
          padding: "4px 8px",
        }}
      >
        {title}
      </div>
      <div style={{ padding: "6px 8px" }}>{children}</div>
    </div>
  );
}

/** The one figure people open the document for. Long amounts shrink to stay on one line. */
export function DocHero({
  label,
  value,
  note,
  negative = false,
}: {
  label: string;
  value: string;
  note?: ReactNode;
  negative?: boolean;
}) {
  return (
    <div style={{ background: DOC.tint, padding: "12px 12px 10px", marginBottom: 12 }}>
      <div style={{ color: DOC.ink, fontSize: 12, fontWeight: 700 }}>{label}</div>
      <div
        style={{
          color: negative ? DOC.red : DOC.green,
          fontSize: Math.min(34, Math.floor(480 / Math.max(value.length, 1))),
          fontWeight: 700,
          lineHeight: 1.2,
          whiteSpace: "nowrap",
        }}
      >
        {value}
      </div>
      {note && <div style={{ color: DOC.muted, fontSize: 11, marginTop: 4 }}>{note}</div>}
    </div>
  );
}

export function DocPair({
  label,
  value,
  color,
  strong = true,
}: {
  label: ReactNode;
  value: ReactNode;
  color?: string;
  strong?: boolean;
}) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "2px 0" }}>
      <span style={{ color: DOC.muted }}>{label}</span>
      <span style={{ fontWeight: strong ? 700 : 400, color, whiteSpace: "nowrap" }}>{value}</span>
    </div>
  );
}

export function DocTableHead({ left, right }: { left: ReactNode; right?: ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        gap: 8,
        background: DOC.green,
        color: "#fff",
        fontSize: 9.5,
        fontWeight: 700,
        letterSpacing: "0.04em",
        padding: "6px 8px",
      }}
    >
      <span>{left}</span>
      {right !== undefined && <span style={{ whiteSpace: "nowrap" }}>{right}</span>}
    </div>
  );
}

export function DocGroup({ left, right }: { left: ReactNode; right?: ReactNode }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "baseline",
        gap: 8,
        background: DOC.tint,
        color: DOC.green,
        fontWeight: 700,
        fontSize: 12,
        padding: "6px 8px",
      }}
    >
      <span>{left}</span>
      {right !== undefined && <span style={{ whiteSpace: "nowrap" }}>{right}</span>}
    </div>
  );
}

export function DocRow({ zebra = false, children }: { zebra?: boolean; children: ReactNode }) {
  return (
    <div
      style={{
        background: zebra ? DOC.zebra : undefined,
        borderBottom: `1px solid ${DOC.line}`,
        padding: "6px 8px",
      }}
    >
      {children}
    </div>
  );
}

export function DocLine({
  left,
  right,
  sub = false,
  color,
}: {
  left: ReactNode;
  right?: ReactNode;
  sub?: boolean;
  color?: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "baseline",
        gap: 8,
        fontSize: sub ? 10 : 12,
        color: sub ? DOC.muted : DOC.ink,
        fontWeight: sub ? 400 : 700,
        marginTop: sub ? 2 : 0,
      }}
    >
      <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{left}</span>
      {right !== undefined && <span style={{ whiteSpace: "nowrap", color }}>{right}</span>}
    </div>
  );
}

export function DocTotal({
  label,
  value,
  strong = false,
}: {
  label: ReactNode;
  value: ReactNode;
  strong?: boolean;
}) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "baseline",
        gap: 8,
        fontWeight: 700,
        padding: "8px",
        background: strong ? DOC.green : DOC.tint,
        color: strong ? "#fff" : DOC.green,
        borderTop: strong ? undefined : `2px solid ${DOC.green}`,
        fontSize: strong ? 13 : 12,
      }}
    >
      <span>{label}</span>
      <span style={{ whiteSpace: "nowrap", fontSize: strong ? 15 : 13 }}>{value}</span>
    </div>
  );
}

export function DocNote({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div
      style={{
        background: DOC.zebra,
        borderLeft: `3px solid ${DOC.gold}`,
        padding: "6px 10px",
        margin: "10px 0",
        fontSize: 11,
      }}
    >
      {title && <div style={{ fontSize: 9, fontWeight: 700, color: DOC.green }}>{title}</div>}
      {children}
    </div>
  );
}

export function DocStats({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 10 }}>{children}</div>
  );
}

export function DocStat({
  label,
  value,
  sub,
}: {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
}) {
  return (
    <div style={{ flex: "1 1 45%", border: `1px solid ${DOC.line}` }}>
      <div
        style={{
          background: DOC.tint,
          color: DOC.green,
          fontSize: 9,
          fontWeight: 700,
          letterSpacing: "0.04em",
          padding: "4px 8px",
        }}
      >
        {label.toUpperCase()}
      </div>
      <div style={{ padding: "6px 8px" }}>
        <div style={{ fontSize: 15, fontWeight: 700 }}>{value}</div>
        {sub && <div style={{ fontSize: 10, color: DOC.muted }}>{sub}</div>}
      </div>
    </div>
  );
}
