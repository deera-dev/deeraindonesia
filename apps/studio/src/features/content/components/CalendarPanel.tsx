import { Button } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { X } from "lucide-react";
import { useState } from "react";
import { Card, CardBody, CardHeader, CardTitle } from "../../../shared/components/ui/Card";
import { confirmDialog } from "../../../shared/components/ui/ConfirmDialog";
import { FieldHint, Input, Label, Select } from "../../../shared/components/ui/Field";
import {
  type CalendarResult,
  calendarDates,
  nextMonthValue,
  POSTS_PER_WEEK_OPTIONS,
  useContentCalendar,
} from "../hooks";

export function CalendarPanel({ onClose }: { onClose: () => void }) {
  const [month, setMonth] = useState(nextMonthValue);
  const [postsPerWeek, setPostsPerWeek] = useState(3);
  const [result, setResult] = useState<CalendarResult | null>(null);
  const { run, running, progress } = useContentCalendar();
  const count = calendarDates(month, postsPerWeek).length;

  async function handleRun() {
    const ok = await confirmDialog({
      title: `Buat ${count} konten terjadwal?`,
      description:
        "AI menulis caption untuk tiap konten memakai produk terbaru yang punya foto. Semua jadi terjadwal jam 09.00 WIB dan masih bisa diubah atau dihapus.",
      confirmLabel: "Ya, buat jadwal",
    });
    if (!ok) return;
    try {
      const res = await run(month, postsPerWeek);
      setResult(res);
      if (res.failed.length === 0) toast.success(`${res.created} konten terjadwal sudah dibuat.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Jadwal konten gagal dibuat. Coba lagi.");
    }
  }

  return (
    <Card className="mb-6">
      <CardHeader className="flex items-center justify-between">
        <CardTitle>Jadwal Konten Sebulan</CardTitle>
        <button
          type="button"
          aria-label="Tutup jadwal"
          onClick={onClose}
          disabled={running}
          className="text-aurum-text-muted hover:text-aurum-text"
        >
          <X className="h-4 w-4" />
        </button>
      </CardHeader>
      <CardBody className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-3">
          <div className="min-w-40">
            <Label htmlFor="calendar-month">Bulan</Label>
            <Input
              id="calendar-month"
              type="month"
              value={month}
              disabled={running}
              onChange={(e) => setMonth(e.target.value)}
            />
          </div>
          <div className="min-w-40">
            <Label htmlFor="calendar-per-week">Konten per minggu</Label>
            <Select
              id="calendar-per-week"
              value={postsPerWeek}
              disabled={running}
              onChange={(e) => setPostsPerWeek(Number(e.target.value))}
            >
              {POSTS_PER_WEEK_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n} kali
                </option>
              ))}
            </Select>
          </div>
        </div>
        <FieldHint>
          {count > 0 ? `Akan dibuat ${count} konten.` : "Pilih bulan dulu."} Tiap caption memakai AI
          teks yang biayanya sangat kecil.
        </FieldHint>
        <Button
          type="button"
          className="self-start"
          loading={running}
          disabled={count === 0}
          onClick={handleRun}
        >
          Buat Jadwal
        </Button>
        {running && progress && (
          <p className="text-sm text-aurum-text-muted">
            Membuat konten {progress.done} dari {progress.total}...
          </p>
        )}
        {result && result.failed.length > 0 && (
          <div className="text-sm">
            <p className="text-aurum-text">
              {result.created} konten jadi, {result.failed.length} gagal:
            </p>
            <ul className="mt-1 list-disc pl-5 text-aurum-danger">
              {result.failed.map((f) => (
                <li key={f.scheduledAt}>
                  {f.productKode} ({f.scheduledAt.slice(0, 10)}): {f.error}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
