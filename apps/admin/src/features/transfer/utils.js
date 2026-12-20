import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";

export const STATUS_META = {
  pending: { label: "MENUNGGU APPROVAL", tone: "pending" },
  approved: { label: "DISETUJUI", tone: "approved" },
  rejected: { label: "DITOLAK", tone: "rejected" },
};

export function formatDate(iso) {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
}

export function formatDateTime(iso) {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function warnaLabel(warna) {
  return warna && warna !== "_" ? warna : "—";
}

export function groupTransferItems(items, kodeOrderIndex = new Map()) {
  const groups = new Map();
  for (const item of items ?? []) {
    if (!groups.has(item.kode)) groups.set(item.kode, []);
    groups.get(item.kode).push(item);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => {
      const ia = kodeOrderIndex.has(a) ? kodeOrderIndex.get(a) : Infinity;
      const ib = kodeOrderIndex.has(b) ? kodeOrderIndex.get(b) : Infinity;
      return ia !== ib ? ia - ib : a.localeCompare(b);
    })
    .map(([kode, rows]) => ({ kode, rows, total: rows.reduce((s, i) => s + (i.qty ?? 0), 0) }));
}

export function buildTransferSuratJalan(transfer, kodeOrderIndex) {
  const groups = groupTransferItems(transfer.items, kodeOrderIndex);
  return {
    no: transfer.transfer_no,
    tanggal: formatDate(transfer.created_at),
    status: STATUS_META[transfer.status] ?? { label: transfer.status, tone: "" },
    fromLabel: LOCATION_LABELS[transfer.from_location] ?? transfer.from_location,
    toLabel: LOCATION_LABELS[transfer.to_location] ?? transfer.to_location,
    creator: transfer.created_by_name ?? transfer.created_by ?? "-",
    createdAt: formatDateTime(transfer.created_at),
    notes: transfer.notes || "",
    groups,
    totalQty: groups.reduce((s, g) => s + g.total, 0),
    approver: transfer.approved_by ? transfer.approved_by.replace("@deera.id", "") : "",
    approvedAt: transfer.status === "approved" && transfer.approved_by ? formatDateTime(transfer.approved_at) : "",
    fileName: `surat-jalan-${transfer.transfer_no}.pdf`,
  };
}

export function buildTransferSuratJalanSpec(view) {
  const rows = [];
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
    stamp: view.approvedAt ? `Disetujui oleh ${view.approver.toUpperCase()} · ${view.approvedAt}` : "",
    signatures: [
      { title: "Pengirim", name: String(view.creator === "-" ? "" : view.creator).toUpperCase(), sub: `(${view.fromLabel})` },
      { title: "Penerima", name: view.approver.toUpperCase(), sub: `(${view.toLabel})` },
    ],
  };
}

export function transferShareText(view) {
  return `Surat Jalan DEERA\n${view.no}\nDari: ${view.fromLabel} → ${view.toLabel}\nTotal: ${view.totalQty} pcs`;
}
