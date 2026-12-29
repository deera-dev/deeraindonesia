import { Button, Modal } from "@deera/shared/components/aurum";
import { errorHint } from "@deera/shared/lib/friendlyError";
import { useState } from "react";
import type { PosSyncState } from "../posShell";

type Tone = "success" | "warning" | "danger";

export function dataStatus({ isOnline, syncError, failedCount }: PosSyncState): {
  label: string;
  tone: Tone;
} {
  if (!isOnline) return { label: "Tidak ada internet", tone: "warning" };
  if (syncError) return { label: "Gagal kirim", tone: "danger" };
  if (failedCount > 0) return { label: `${failedCount} belum terkirim`, tone: "warning" };
  return { label: "Tersimpan", tone: "success" };
}

const TONE_CLS: Record<Exclude<Tone, "success">, string> = {
  warning: "border-aurum-warning/40 text-aurum-warning bg-aurum-warning-soft",
  danger: "border-aurum-danger/40 text-aurum-danger bg-aurum-danger-soft",
};

const DOT_CLS: Record<Tone, string> = {
  success: "bg-aurum-success",
  warning: "bg-aurum-warning",
  danger: "bg-aurum-danger",
};

function jam(d: Date) {
  return d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
}

export default function DataStatus({ sync }: { sync: PosSyncState }) {
  const [open, setOpen] = useState(false);
  const { label, tone } = dataStatus(sync);
  const text = sync.syncing ? "Mengirim…" : label;
  const quiet = tone === "success";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={quiet ? `Status data: ${text}` : undefined}
        className={
          quiet
            ? "w-11 h-11 flex items-center justify-center rounded-full"
            : `flex items-center gap-1.5 min-h-11 max-sm:max-w-[7.5rem] px-3 text-left text-sm font-semibold leading-tight border rounded-full ${TONE_CLS[tone]}`
        }
      >
        <span
          className={`shrink-0 w-2.5 h-2.5 rounded-full ${DOT_CLS[tone]} ${sync.syncing ? "animate-pulse" : ""}`}
        />
        {!quiet && text}
      </button>

      <Modal
        open={open}
        title="Status data"
        onClose={() => setOpen(false)}
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Tutup
            </Button>
            <Button onClick={sync.onSync} loading={sync.syncing} disabled={!sync.isOnline}>
              Kirim ulang
            </Button>
          </>
        }
      >
        <div className="space-y-3 font-body text-sm text-aurum-text">
          <p className="font-semibold">{label}</p>
          {!sync.isOnline && (
            <p>Transaksi tersimpan di HP ini, terkirim otomatis saat ada internet.</p>
          )}
          {sync.isOnline && sync.syncError && (
            <p className="text-aurum-danger">
              Stok mungkin belum akurat. {errorHint(sync.syncError)}
            </p>
          )}
          {sync.isOnline && !sync.syncError && sync.failedCount > 0 && (
            <p>{sync.failedCount} transaksi belum terkirim. Ketuk Kirim ulang.</p>
          )}
          {sync.isOnline && !sync.syncError && sync.failedCount === 0 && (
            <p>Semua transaksi sudah sampai ke server.</p>
          )}
          {sync.lastSyncAt && (
            <p className="text-aurum-text-muted">Terakhir dikirim jam {jam(sync.lastSyncAt)}.</p>
          )}
        </div>
      </Modal>
    </>
  );
}
