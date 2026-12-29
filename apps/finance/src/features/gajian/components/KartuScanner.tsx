import { Button } from "@deera/shared/components/aurum";
import ScanKartuModal from "@deera/shared/components/ScanKartuModal";
import { type ReactNode, useEffect, useRef, useState } from "react";

const NEXT_SCAN_MS = 1200;

interface KartuScannerProps {
  /** Resolves when the card has been handled; false means the same card may be tried again. */
  onScan: (text: string) => Promise<boolean>;
  onClose: () => void;
  /** Scanned cards so far, newest first. */
  lines: string[];
  /** Asked before the next scan, e.g. whose card this is. */
  children?: ReactNode;
}

/** Camera that stays open until Selesai. The same card in view is only handled once. */
export default function KartuScanner({ onScan, onClose, lines, children }: KartuScannerProps) {
  const [round, setRound] = useState(0);
  const lastText = useRef("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  async function handleDetect(text: string) {
    if (text !== lastText.current) {
      lastText.current = text;
      if (!(await onScan(text))) lastText.current = "";
    }
    if (!alive.current) return;
    timer.current = setTimeout(() => setRound((r) => r + 1), NEXT_SCAN_MS);
  }

  return (
    <>
      <ScanKartuModal key={round} onDetect={handleDetect} onClose={onClose} />
      <div className="fixed inset-x-0 bottom-0 z-[71] rounded-t-[26px] bg-aurum-surface px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))] space-y-3 md:left-1/2 md:right-auto md:w-[420px] md:-translate-x-1/2">
        {children ?? (
          <ul aria-label="Kartu yang sudah discan" className="font-body text-sm font-semibold">
            {lines.length === 0 ? (
              <li className="text-aurum-text-muted">Belum ada kartu. Arahkan kamera ke barcode.</li>
            ) : (
              lines.slice(0, 3).map((line, i) => (
                <li
                  key={`${lines.length - i}-${line}`}
                  className={i === 0 ? "text-aurum-text" : "text-aurum-text-muted"}
                >
                  {line}
                </li>
              ))
            )}
          </ul>
        )}
        <Button variant="highlight" className="w-full" onClick={onClose}>
          {lines.length > 0 ? `Selesai, ${lines.length} kartu` : "Selesai"}
        </Button>
      </div>
    </>
  );
}
