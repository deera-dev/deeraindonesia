import { Button } from "@deera/shared/components/aurum";
import { useState } from "react";
import type { Decision } from "../schema";
import { chipCls } from "./chip";

export const REJECT_REASONS = ["Bahan kurang cocok", "Modelnya kurang", "HPP kemahalan"];

export default function DecisionPanel({
  held,
  saving,
  onDecide,
}: {
  held: boolean;
  saving: boolean;
  onDecide: (decision: Decision) => void;
}) {
  const [note, setNote] = useState("");
  const [rejecting, setRejecting] = useState(false);
  const text = note.trim();

  return (
    <div>
      <h2 className="font-body text-xl font-bold leading-tight mb-3">
        {rejecting
          ? "Kenapa ditolak?"
          : held
            ? "Masih ditahan. Udah ada keputusan?"
            : "Gimana sampelnya?"}
      </h2>
      {rejecting && (
        <div className="flex flex-wrap gap-2 mb-2">
          {REJECT_REASONS.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={note === r}
              className={chipCls(note === r)}
              onClick={() => setNote(r)}
            >
              {r}
            </button>
          ))}
        </div>
      )}
      <textarea
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        aria-label={rejecting ? "Alasan ditolak" : "Yang perlu diubah"}
        placeholder={rejecting ? "Atau tulis alasannya" : "Yang perlu diubah, boleh kosong"}
        className="block w-full px-4 py-3 rounded-2xl border border-transparent bg-aurum-surface-raised font-body text-base text-aurum-text placeholder:text-aurum-text-muted resize-none focus:outline-none focus:border-aurum-accent"
      />
      <div className="flex flex-wrap gap-2 mt-3">
        {rejecting ? (
          <>
            <Button
              variant="ghost"
              className="flex-1 lg:flex-none lg:min-w-[100px]"
              onClick={() => setRejecting(false)}
            >
              Nggak jadi
            </Button>
            <Button
              className="flex-1 lg:flex-none lg:min-w-[100px]"
              loading={saving}
              disabled={!text}
              onClick={() => onDecide({ choice: "reject", alasan: text })}
            >
              Tolak sampel
            </Button>
          </>
        ) : (
          <>
            <Button
              className="flex-1 lg:flex-none lg:min-w-[100px]"
              loading={saving}
              onClick={() => onDecide({ choice: "approve", catatan: text })}
            >
              Terima
            </Button>
            <Button
              variant="outline"
              className="flex-1 lg:flex-none lg:min-w-[100px]"
              disabled={saving}
              onClick={() => onDecide({ choice: "ditahan", catatan: text })}
            >
              Tahan
            </Button>
            <Button
              variant="outline"
              className="flex-1 lg:flex-none lg:min-w-[100px]"
              disabled={saving}
              onClick={() => setRejecting(true)}
            >
              Tolak
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
