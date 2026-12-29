import {
  bleConnect,
  disconnectPrinter,
  scheduleIdleDisconnect,
  writeBleFast,
} from "@deera/shared/lib/blePrinter";
import { grayToBitmap, rgbaToGray } from "@deera/shared/lib/tsplImage";
import { labelGray } from "./render";
import type { LabelItem, PrintProgress } from "./schema";
import {
  buildLabelJob,
  buildLabelJobEscPos,
  centerBitmapInWidth,
  concatJobs,
  DEFAULT_ESCPOS_PAPER_WIDTH,
  DEFAULT_PROTOCOL,
  ESCPOS_PAPER_WIDTHS,
  type EscposPaperWidth,
  type LabelBitmap,
  type PrinterProtocol,
} from "./utils";

export async function printLabels(
  items: LabelItem[],
  {
    onProgress,
    protocol = DEFAULT_PROTOCOL,
    escposPaperWidthMm = DEFAULT_ESCPOS_PAPER_WIDTH,
  }: {
    onProgress?: (progress: PrintProgress) => void;
    protocol?: PrinterProtocol;
    escposPaperWidthMm?: EscposPaperWidth;
  } = {},
): Promise<void> {
  if (!(navigator as Navigator & { bluetooth?: unknown }).bluetooth) {
    throw new Error(
      "Web Bluetooth tidak tersedia. Pakai Chrome/Edge di HP/PC dengan Bluetooth aktif (HTTPS).",
    );
  }
  const isEscPos = protocol === "escpos";
  const escposDots =
    ESCPOS_PAPER_WIDTHS[escposPaperWidthMm]?.dots ??
    ESCPOS_PAPER_WIDTHS[DEFAULT_ESCPOS_PAPER_WIDTH].dots;
  const jobs = await Promise.all(
    items
      .filter((it) => it.qty > 0)
      .map(async (it) => {
        const { data, w, h } = await labelGray(it);
        let bitmap: LabelBitmap = grayToBitmap(rgbaToGray(data, w, h), w, h, {
          algorithm: "binary",
          invert: isEscPos,
        });
        if (isEscPos) bitmap = centerBitmapInWidth(bitmap, escposDots);
        return isEscPos ? buildLabelJobEscPos(bitmap, it.qty) : buildLabelJob(bitmap, it.qty);
      }),
  );
  if (jobs.length === 0) throw new Error("Jumlah cetak masih 0.");
  const bytes = concatJobs(jobs);
  try {
    onProgress?.({ stage: "connect", pct: 0 });
    const conn = await bleConnect();
    await writeBleFast(conn.char, bytes, {
      onProgress: (p: number) => onProgress?.({ stage: "send", pct: Math.round(p * 100) }),
    });
    if (isEscPos) disconnectPrinter();
    else scheduleIdleDisconnect();
  } catch (err) {
    disconnectPrinter();
    throw err;
  }
}
