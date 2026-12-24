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

const TONE_CLS: Record<Tone, string> = {
  success: "border-aurum-success/40 text-aurum-success bg-aurum-success-soft",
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

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`flex items-center gap-1.5 min-h-[36px] px-3 text-sm font-semibold border rounded-full ${TONE_CLS[tone]}`}
      >
        <span
          className={`w-2 h-2 rounded-full ${DOT_CLS[tone]} ${sync.syncing ? "animate-pulse" : ""}`}
        />
        {sync.syncing ? "Mengirim…" : label}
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
            <p>
              Transaksi tetap tersimpan di HP ini dan otomatis terkirim saat internet tersambung
              lagi.
            </p>
          )}
          {sync.isOnline && sync.syncError && (
            <p className="text-aurum-danger">
              Data terakhir belum terkirim, jadi stok mungkin belum akurat.{" "}
              {errorHint(sync.syncError)}
            </p>
          )}
          {sync.isOnline && !sync.syncError && sync.failedCount > 0 && (
            <p>
              {sync.failedCount} transaksi masih tersimpan di HP ini dan belum sampai ke server.
              Ketuk Kirim ulang.
            </p>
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
