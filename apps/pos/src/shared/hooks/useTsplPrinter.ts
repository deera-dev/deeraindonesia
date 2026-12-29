import {
  bleConnect,
  disconnectPrinter,
  scheduleIdleDisconnect,
  writeBleFast,
} from "@deera/shared/lib/blePrinter";
import { useState } from "react";
import { buildImageEscPos } from "../lib/escposImage";
import { buildImageTspl, dataUrlToGray, grayToBitmap } from "../lib/tsplImage";

export type PrinterProtocol = "tspl" | "escpos";
export type LabelType = "continuous" | "gapped";
export type PrintAlgorithm = "dither" | "binary";
type PaperWidthMap = Record<string, { label: string; dots: number } | undefined>;

export interface PrintImageOptions {
  labelType?: LabelType | string;
  paperWidthMm?: string;
  algorithm?: PrintAlgorithm;
  invert?: boolean;
  protocol?: PrinterProtocol | string;
  ackEvery?: number;
  chunkSize?: number;
  cropColumns?: boolean;
}

export interface PrintProgress {
  stage: "raster" | "connect" | "send";
  pct: number;
}

export const PAPER_WIDTHS: PaperWidthMap = {
  100: { label: "100mm", dots: 800 },
  78: { label: "78mm (Bawaan)", dots: 623 },
};
const DEFAULT_PAPER_WIDTH = "78";

// Laporan admin (November 2026): struk ESC/POS (CASHCOW CT-321B dkk)
// kepotong di sisi kanan walau kertas & "lebar kertas" yang dipilih sama
// persis dgn printer TSPL sebelumnya. Sebabnya PAPER_WIDTHS di atas disetel
// utk printer LABEL TSPL (78mm/100mm, sudah terbukti pas di printer itu) —
// printer STRUK ESC/POS beda spek: lebar cetak dalam dots dihitung dari
// resolusi printhead umum 203dpi dikurangi margin kiri-kanan, standar
// industrinya 384 dots utk kertas 58mm dan 576 dots utk 80mm (BUKAN 623/800
// punya printer label). Kirim dots lebih besar dari yg sanggup dicetak
// printer ESC/POS = sisa kanannya didiamkan (bukan wrap), makanya kepotong.
export const ESCPOS_PAPER_WIDTHS: PaperWidthMap = {
  58: { label: "58mm", dots: 384 },
  80: { label: "80mm (Bawaan)", dots: 576 },
};
const DEFAULT_ESCPOS_PAPER_WIDTH = "80";

export function paperWidthsFor(protocol: string): PaperWidthMap {
  return protocol === "escpos" ? ESCPOS_PAPER_WIDTHS : PAPER_WIDTHS;
}

export function defaultPaperWidthFor(protocol: string): string {
  return protocol === "escpos" ? DEFAULT_ESCPOS_PAPER_WIDTH : DEFAULT_PAPER_WIDTH;
}

export const LABEL_TYPES: Record<string, { label: string; gapMm: number; heightMm?: number }> = {
  continuous: { label: "Kontinu (roll terus)", gapMm: 0 },
  gapped: { label: "Putus (per struk)", gapMm: 2, heightMm: 150 },
};

// Protokol bahasa perintah printer — admin beli CASHCOW CT-321B, ternyata
// tidak mengerti TSPL sama sekali (command text-nya tercetak apa adanya,
// bukan dieksekusi). CASHCOW dipasarkan sbg printer "label & struk", jadi
// kemungkinan besar ESC/POS (bahasa printer struk/kasir umum). Default
// tetap "tspl" (printer yang sudah didukung sebelumnya tidak terpengaruh).
export const PRINTER_PROTOCOLS: Record<string, { label: string }> = {
  tspl: { label: "TSPL (printer label)" },
  escpos: { label: "ESC/POS (printer struk)" },
};
const DEFAULT_PROTOCOL = "tspl";

// Eksperimen kecepatan ESC/POS selesai (November 2026) — admin sudah uji
// langsung di printer fisik (CASHCOW CT-321B): ackEvery 8/32/128/0 nyaris
// sama kecepatannya (titik sinkron ternyata BUKAN beban utama), dan
// ukuran paket >180B sudah mulai bikin hasil cetak rusak di atas 220B
// tanpa manfaat kecepatan yang konsisten (noise antar percobaan lebih
// besar drpd efek settingnya). Kesimpulan admin: 180B/ackEvery 128 yang
// paling konsisten aman & tercepat dari semua percobaan — dipatok jadi
// default tetap, UI pemilihnya (opsi lain, 512B, dst) sengaja dicabut
// supaya tidak ada yang tidak sengaja pilih setting yang terbukti bikin
// struk rusak.
export const ACK_EVERY_DEFAULT = 128;
export const CHUNK_SIZE_DEFAULT = 180;

// Eksperimen admin (November 2026, "diakali kayak TSPL" — BITMAP TSPL
// bisa kirim strip SEMPIT per bagian konten karena punya offset X bawaan,
// GS v 0 ESC/POS tidak punya itu sama sekali) — cropColumns pangkas
// kolom kosong kiri-kanan jg (bukan cuma baris atas-bawah spt trim biasa)
// lewat ESC $ (set posisi cetak) + lebar GS v0 yang lebih sempit, lihat
// escposImage.js. Default FALSE krn efek ESC $ di mode grafis belum
// tentu didukung identik di semua klon ESC/POS murah — kalau tidak
// didukung, hasilnya bisa GESER/MIRING (bukan cuma rusak bersih spt
// eksperimen ukuran paket), jadi WAJIB dicek visual lurus-tidaknya di
// printer fisik, bukan cuma lihat "berhasil terkirim".
export const CROP_COLUMNS_DEFAULT = false;

export {
  disconnectPrinter,
  FAST_CHUNK_START,
  FAST_DELAY_MS,
  writeBleFast,
} from "@deera/shared/lib/blePrinter";

export function useTsplPrinter() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<PrintProgress | null>(null);
  const [timing, setTiming] = useState("");

  async function printImageBle(dataUrl: string, options: PrintImageOptions = {}) {
    const {
      labelType = "continuous",
      paperWidthMm = DEFAULT_PAPER_WIDTH,
      algorithm = "dither",
      invert = false,
      protocol = DEFAULT_PROTOCOL,
      ackEvery,
      chunkSize,
      cropColumns = CROP_COLUMNS_DEFAULT,
    } = options;
    if (!(navigator as Navigator & { bluetooth?: unknown }).bluetooth) {
      setError(
        "Printer Bluetooth belum bisa dipakai di browser ini. Buka POS di Chrome, lalu nyalakan Bluetooth HP.",
      );
      return false;
    }

    setBusy(true);
    setError(null);
    try {
      const t0 = performance.now();
      setProgress({ stage: "raster", pct: 0 });
      const widths = paperWidthsFor(protocol);
      const dots = widths[paperWidthMm]?.dots ?? widths[defaultPaperWidthFor(protocol)]!.dots;
      const { gray, w, h } = await dataUrlToGray(dataUrl, dots);
      // ESC/POS "GS v 0": bit=1 = hitam — kebalikan konvensi TSPL
      // (bit=0 = hitam, lihat packBitmap di tsplImage.js) — balik polaritas
      // (invert) hanya utk ESC/POS, tanpa ubah perilaku TSPL yang sudah ada.
      const bitmap = grayToBitmap(gray, w, h, {
        algorithm,
        invert: protocol === "escpos" ? !invert : invert,
      });
      const label = LABEL_TYPES[labelType] ?? LABEL_TYPES.continuous!;
      const bytes =
        protocol === "escpos"
          ? buildImageEscPos(bitmap, { cropColumns })
          : buildImageTspl(bitmap, {
              paperWidthMm: paperWidthMm as unknown as number,
              gapMm: label.gapMm,
              labelHeightMm: labelType === "gapped" ? label.heightMm : null,
              trim: true,
            });
      const t1 = performance.now();

      setProgress({ stage: "connect", pct: 0 });
      const conn = await bleConnect();
      const t2 = performance.now();

      // ESC/POS — ack tiap paket (forceResponse) reliabel tapi lambat
      // (220dtk/112KB); fire-and-forget + delay seragam malah merusak
      // kualitas cetak (print "slow motion", hasil tipis/pudar — jeda
      // buatan ganggu timing print head termal) TANPA jadi cepat juga
      // (lihat riwayat PR #60/#63). Sekarang: fire-and-forget utk sebagian
      // besar paket (cepat, TANPA delay buatan), tapi tiap N paket paksa 1
      // writeValueWithResponse sbg titik sinkron — batasi penumpukan data
      // "belum dikonfirmasi" di buffer chip tanpa bayar round-trip di tiap
      // paket spt forceResponse penuh. N & ukuran paket bisa dioverride
      // lewat opsi `ackEvery`/`chunkSize` (dipakai saat eksperimen, lihat
      // ACK_EVERY_DEFAULT/CHUNK_SIZE_DEFAULT) — default kalau tidak
      // di-override.
      const effectiveAckEvery = ackEvery ?? (protocol === "escpos" ? ACK_EVERY_DEFAULT : 0);
      const effectiveChunk = chunkSize ?? CHUNK_SIZE_DEFAULT;
      await writeBleFast(conn.char, bytes, {
        onProgress: (p) => setProgress({ stage: "send", pct: Math.round(p * 100) }),
        ackEvery: effectiveAckEvery,
        chunk: effectiveChunk,
      });
      const t3 = performance.now();
      // ESC/POS (CASHCOW CT-321B & sejenisnya, chip "jembatan serial" BLE) —
      // laporan admin: print pertama jalan (telat), print berikutnya di
      // koneksi yang SAMA (masih idle-cached) kadang diam total walau
      // "Terkirim ke printer" sukses tanpa error. Dugaan: firmware-nya
      // tidak tahan terima stream kedua di koneksi yang sudah terbuka —
      // putus & connect ulang tiap print (bukan idle-cache 60dtk spt TSPL)
      // supaya tiap print dapat koneksi baru & segar. Lebih lambat
      // (~3-4dtk ekstra per print) tapi diharapkan lebih konsisten/reliabel
      // utk printer tipe ini.
      if (protocol === "escpos") disconnectPrinter();
      else scheduleIdleDisconnect();
      const sec = (ms: number) => (ms / 1000).toFixed(1);
      const ackSuffix =
        protocol === "escpos"
          ? ` · ack/${effectiveAckEvery} · paket/${effectiveChunk}B${cropColumns ? " · crop" : ""}`
          : "";
      const summary = `siap ${sec(t1 - t0)}s · sambung ${sec(t2 - t1)}s · kirim ${sec(t3 - t2)}s (${Math.round(bytes.length / 1024)} KB${ackSuffix})`;
      const tag = protocol === "escpos" ? "ESCPOS IMG" : "TSPL IMG";
      console.log(`[${tag}] ${w}x${h} dots — ${summary}`);
      setTiming(summary);
      return true;
    } catch (err) {
      disconnectPrinter();
      if ((err as { userCancelled?: boolean }).userCancelled) return false;
      setError(
        /service Bluetooth/.test((err as Error).message ?? "")
          ? "Printer ini belum dikenali aplikasi. Hubungi admin supaya printernya bisa ditambahkan."
          : "Struk belum tercetak. Pastikan printer menyala dan dekat HP, lalu coba lagi.",
      );
      console.error("[PRINTER BLE] Error:", err);
      return false;
    } finally {
      setProgress(null);
      setBusy(false);
    }
  }

  return {
    printImageBle,
    busy,
    progress,
    timing,
    error,
    clearError: () => setError(null),
    connecting: busy,
  };
}
