import type { Transfer, TransferItem } from "@deera/shared/features/transfers/schema";
import { LOCATION_LABELS, TRANSFER_LOCATIONS } from "@deera/shared/lib/marketDay";
import type { SuratJalanRow, SuratJalanSpec } from "@deera/shared/lib/suratJalanPdf";

const LOC_LABELS: Record<string, string | undefined> = LOCATION_LABELS;

export const locLabel = (loc: string): string => LOC_LABELS[loc] ?? loc;

type Tone = { label: string; tone: string };

export const STATUS_META: Record<string, Tone> = {
  pending: { label: "MENUNGGU APPROVAL", tone: "pending" },
  approved: { label: "DISETUJUI", tone: "approved" },
  rejected: { label: "DITOLAK", tone: "rejected" },
};

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** "28 Des, 16.20" for lists; the letter keeps the full date. */
export function formatShort(iso: string | null | undefined): string {
  if (!iso) return "-";
  const d = new Date(iso);
  const day = d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
  return `${day}, ${d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`;
}

export function transferSummary(transfer: Pick<Transfer, "items">) {
  const items = transfer.items ?? [];
  return {
    pcs: items.reduce((s, i) => s + (i.qty ?? 0), 0),
    kodes: [...new Set(items.map((i) => i.kode))],
  };
}

/** Only places with their own stock can send the goods back. */
export function canDuplicate(transfer: Transfer): boolean {
  return (
    transfer.status === "approved" &&
    TRANSFER_LOCATIONS.includes(transfer.from_location) &&
    TRANSFER_LOCATIONS.includes(transfer.to_location)
  );
}

export const returnLabel = (t: Pick<Transfer, "from_location" | "to_location">): string =>
  t.to_location === "ngorder" ? `Balikin ke ${locLabel(t.from_location)}` : "Salin & Balik";

export const creatorName = (t: Pick<Transfer, "created_by" | "created_by_name">): string =>
  t.created_by_name ?? (t.created_by ?? "-").replace("@deera.id", "");

export function warnaLabel(warna: string | null | undefined): string {
  return warna && warna !== "_" ? warna : "—";
}

export interface TransferItemGroup {
  kode: string;
  rows: TransferItem[];
  total: number;
}

export function groupTransferItems(
  items: TransferItem[] | null | undefined,
  kodeOrderIndex: Map<string, number> = new Map(),
): TransferItemGroup[] {
  const groups = new Map<string, TransferItem[]>();
  for (const item of items ?? []) {
    const list = groups.get(item.kode) ?? [];
    list.push(item);
    groups.set(item.kode, list);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => {
      const ia = kodeOrderIndex.get(a) ?? Infinity;
      const ib = kodeOrderIndex.get(b) ?? Infinity;
      return ia !== ib ? ia - ib : a.localeCompare(b);
    })
    .map(([kode, rows]) => ({ kode, rows, total: rows.reduce((s, i) => s + (i.qty ?? 0), 0) }));
}

export function buildTransferSuratJalan(transfer: Transfer, kodeOrderIndex?: Map<string, number>) {
  const groups = groupTransferItems(transfer.items, kodeOrderIndex);
  return {
    no: transfer.transfer_no,
    tanggal: formatDate(transfer.created_at),
    status: STATUS_META[transfer.status] ?? ({ label: transfer.status, tone: "" } as Tone),
    fromLabel: LOC_LABELS[transfer.from_location] ?? transfer.from_location,
    toLabel: LOC_LABELS[transfer.to_location] ?? transfer.to_location,
    creator: transfer.created_by_name ?? transfer.created_by ?? "-",
    createdAt: formatDateTime(transfer.created_at),
    notes: transfer.notes || "",
    groups,
    totalQty: groups.reduce((s, g) => s + g.total, 0),
    approver: transfer.approved_by ? transfer.approved_by.replace("@deera.id", "") : "",
    approvedAt:
      transfer.status === "approved" && transfer.approved_by
        ? formatDateTime(transfer.approved_at)
        : "",
    fileName: `surat-jalan-${transfer.transfer_no}.pdf`,
  };
}

export type TransferSuratJalanView = ReturnType<typeof buildTransferSuratJalan>;

export function buildTransferSuratJalanSpec(view: TransferSuratJalanView): SuratJalanSpec {
  const rows: SuratJalanRow[] = [];
  for (const g of view.groups) {
    rows.push({ group: g.kode, right: `${g.total} pcs` });
    for (const item of g.rows) {
      rows.push({
        cells: {
          size: `    ${String(item.size ?? "").toUpperCase()}`,
          warna: String(warnaLabel(item.warna)).toUpperCase(),
          qty: String(item.qty ?? 0),
        },
      });
    }
  }
  return {
    no: view.no,
    subtitle: `${view.no} · ${view.tanggal}`,
    badge: view.status,
    boxes: [
      { title: "DARI", lines: [view.fromLabel] },
      { title: "TUJUAN", lines: [view.toLabel] },
      { title: "DIBUAT OLEH", lines: [String(view.creator).toUpperCase(), view.createdAt] },
    ],
    note: view.notes ? { title: "KETERANGAN", text: view.notes } : null,
    columns: [
      { key: "size", label: "KODE / UKURAN", w: 90, totalLabel: true },
      { key: "warna", label: "WARNA", w: 60, style: "muted" },
      { key: "qty", label: "JUMLAH", w: 30, align: "right", style: "bold" },
    ],
    qtyKey: "qty",
    rows,
    total: { label: "TOTAL", value: `${view.totalQty} pcs` },
    stamp: view.approvedAt
      ? `Disetujui oleh ${view.approver.toUpperCase()} · ${view.approvedAt}`
      : "",
    signatures: [
      {
        title: "Pengirim",
        name: String(view.creator === "-" ? "" : view.creator).toUpperCase(),
        sub: `(${view.fromLabel})`,
      },
      { title: "Penerima", name: view.approver.toUpperCase(), sub: `(${view.toLabel})` },
    ],
  };
}

export function transferShareText(view: TransferSuratJalanView): string {
  return `Surat Jalan DEERA\n${view.no}\nDari: ${view.fromLabel} → ${view.toLabel}\nTotal: ${view.totalQty} pcs`;
}
