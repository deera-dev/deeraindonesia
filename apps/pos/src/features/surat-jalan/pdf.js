import { STORE_INFO } from "@deera/shared/lib/storeInfo";

const PAGE_W = 210;
const PAGE_H = 297;
const M = 15;
const RIGHT = PAGE_W - M;
const ROW_H = 8;
const BOTTOM = PAGE_H - 22;
const SIGN_H = 48;

const COLS = [
  { key: "no", label: "No", x: M, w: 14, align: "center" },
  { key: "kode", label: "Kode", x: M + 14, w: 86, align: "left" },
  { key: "size", label: "Ukuran", x: M + 100, w: 40, align: "left" },
  { key: "qty", label: "Jumlah (pcs)", x: M + 140, w: 28, align: "right" },
  { key: "cek", label: "Cek", x: M + 168, w: 12, align: "center" },
];

function cellText(doc, col, text, y) {
  if (col.align === "right") doc.text(text, col.x + col.w - 2, y, { align: "right" });
  else if (col.align === "center") doc.text(text, col.x + col.w / 2, y, { align: "center" });
  else doc.text(text, col.x + 2, y);
}

function drawHeader(doc, data) {
  doc.setTextColor(0, 0, 0);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("DEERA INDONESIA", M, 22);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`${STORE_INFO.website} · ${STORE_INFO.instagram} · WA ${STORE_INFO.wa}`, M, 28);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text("SURAT JALAN", RIGHT, 22, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(data.no, RIGHT, 28, { align: "right" });

  doc.setLineWidth(0.6);
  doc.line(M, 32, RIGHT, 32);

  doc.setFontSize(9);
  doc.text("KEPADA", M, 40);
  doc.text("TANGGAL", 130, 40);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text(data.buyer || "-", M, 46);
  doc.setFontSize(11);
  doc.text(data.tanggal, 130, 46);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  if (data.hp) doc.text(data.hp, M, 52);
  if (data.lokasi) doc.text(`Dikirim dari: ${data.lokasi}`, 130, 52);
  return 60;
}

function drawTableHead(doc, y) {
  doc.setFillColor(230, 230, 230);
  doc.rect(M, y, RIGHT - M, ROW_H, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  for (const col of COLS) cellText(doc, col, col.label, y + 5.5);
  doc.setLineWidth(0.3);
  doc.line(M, y + ROW_H, RIGHT, y + ROW_H);
  return y + ROW_H;
}

function drawRow(doc, row, y) {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  cellText(doc, COLS[0], String(row.no), y + 5.5);
  doc.setFont("helvetica", "bold");
  cellText(doc, COLS[1], row.kode, y + 5.5);
  doc.setFont("helvetica", "normal");
  cellText(doc, COLS[2], row.size || "-", y + 5.5);
  doc.setFont("helvetica", "bold");
  cellText(doc, COLS[3], String(row.qty), y + 5.5);
  const box = COLS[4];
  doc.setLineWidth(0.3);
  doc.rect(box.x + box.w / 2 - 2, y + 2, 4, 4, "S");
  doc.setLineWidth(0.1);
  doc.line(M, y + ROW_H, RIGHT, y + ROW_H);
  return y + ROW_H;
}

function drawSignatures(doc, y) {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Penerima", 50, y, { align: "center" });
  doc.text("Hormat kami", 160, y, { align: "center" });
  doc.setLineWidth(0.3);
  doc.line(25, y + 25, 75, y + 25);
  doc.line(135, y + 25, 185, y + 25);
  doc.setFontSize(9);
  doc.text("Nama & tanda tangan", 50, y + 30, { align: "center" });
  doc.text("Deera Indonesia", 160, y + 30, { align: "center" });
}

function drawFooters(doc, no) {
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i += 1) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(`${no} · Halaman ${i} dari ${pages}`, PAGE_W / 2, PAGE_H - 10, { align: "center" });
  }
  doc.setTextColor(0, 0, 0);
}

export function drawSuratJalan(doc, data) {
  let y = drawTableHead(doc, drawHeader(doc, data));
  for (const row of data.rows) {
    if (y + ROW_H > BOTTOM) {
      doc.addPage();
      y = drawTableHead(doc, M + 5);
    }
    y = drawRow(doc, row, y);
  }

  if (y + ROW_H + SIGN_H > BOTTOM) {
    doc.addPage();
    y = M + 5;
  }
  doc.setLineWidth(0.6);
  doc.line(M, y, RIGHT, y);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text("TOTAL", COLS[1].x + 2, y + 6);
  doc.text(`${data.total} pcs`, COLS[3].x + COLS[3].w - 2, y + 6, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Mohon cocokkan barang dengan daftar ini saat diterima.", M, y + 15);

  drawSignatures(doc, y + 26);
  drawFooters(doc, data.no);
  return doc;
}
