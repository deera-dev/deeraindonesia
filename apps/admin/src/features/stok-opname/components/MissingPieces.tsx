import { Button } from "@deera/shared/components/aurum";
import type { MissingAnswer } from "../utils";

const EXPLAIN = {
  sewing: "Tetap dicatat di Gudang, dicek lagi nanti.",
  gone: "Dikurangi dari stok Gudang.",
};

/** New production goes on record before it is sewn, so a low count needs one question. */
export default function MissingPieces({
  pcs,
  answer,
  onAnswer,
}: {
  pcs: number;
  answer: MissingAnswer;
  onAnswer: (answer: MissingAnswer) => void;
}) {
  const option = (value: "sewing" | "gone", label: string) => (
    <Button
      size="sm"
      variant={answer === value ? "highlight" : "outline"}
      className="flex-1"
      aria-pressed={answer === value}
      onClick={() => onAnswer(value)}
    >
      {answer === value ? `✓ ${label}` : label}
    </Button>
  );
  return (
    <div className="space-y-2 px-3 py-2 rounded-2xl bg-aurum-warning-soft text-aurum-text">
      <p>{pcs} pcs produksi baru belum ada di rak. Masih dijahit?</p>
      <div className="flex gap-2">
        {option("sewing", "Masih dijahit")}
        {option("gone", "Memang kurang")}
      </div>
      {answer && <p className="text-aurum-text-muted">{EXPLAIN[answer]}</p>}
    </div>
  );
}
