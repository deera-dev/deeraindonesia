import { STORE_INFO } from "@deera/shared/lib/storeInfo";
import {
  drawSuratJalanDoc,
  type SuratJalanColumn,
  type SuratJalanSpec,
} from "@deera/shared/lib/suratJalanPdf";
import type { SuratJalanData } from "./schema";

const COLUMNS: SuratJalanColumn[] = [
  { key: "no", label: "NO", w: 14, align: "center", style: "muted" },
  { key: "kode", label: "KODE BARANG", w: 84, style: "bold", totalLabel: true },
  { key: "size", label: "UKURAN", w: 40 },
  { key: "qty", label: "JUMLAH", w: 28, align: "right", style: "bold" },
  { key: "cek", label: "CEK", w: 14, align: "center", check: true },
];

export function buildSuratJalanSpec(data: SuratJalanData): SuratJalanSpec {
  return {
    no: data.no,
    boxes: [
      { title: "KEPADA", lines: [data.buyer || "-", data.hp] },
      {
        title: "DETAIL PENGIRIMAN",
        lines: [
          ["No. Surat Jalan", data.no],
          ["Tanggal", data.tanggal],
          data.lokasi ? ["Dikirim dari", data.lokasi] : null,
        ],
      },
    ],
    columns: COLUMNS,
    qtyKey: "qty",
    rows: data.rows.map((r) => ({
      cells: { no: r.no, kode: r.kode, size: r.size || "-", qty: `${r.qty} pcs` },
    })),
    total: { label: `TOTAL (${data.rows.length} item)`, value: `${data.total} pcs` },
    remark: "Mohon periksa dan cocokkan barang dengan daftar ini saat diterima.",
    signatures: [
      { title: "Penerima" },
      {
        title: "Hormat kami",
        name: data.staff || STORE_INFO.nama,
        sub: data.staff ? STORE_INFO.nama : "",
      },
    ],
  };
}

export function drawSuratJalan(
  doc: Parameters<typeof drawSuratJalanDoc>[0],
  data: SuratJalanData,
  logos: Parameters<typeof drawSuratJalanDoc>[2],
) {
  return drawSuratJalanDoc(doc, buildSuratJalanSpec(data), logos);
}
