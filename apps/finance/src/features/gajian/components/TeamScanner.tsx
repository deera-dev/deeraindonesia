import { Button, ChoiceChips } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useEffect, useRef, useState } from "react";
import { errorText } from "../../../shared/lib/errors";
import type { useJahitTeam } from "../hooks";
import type { JahitCard } from "../schema";
import KartuScanner from "./KartuScanner";

interface TeamScannerProps {
  team: Pick<ReturnType<typeof useJahitTeam>, "scan" | "addCard" | "members">;
  /** Opened from one person: cards without a sewer go to them. */
  forId?: string | null;
  onClose: () => void;
}

const cardText = (nama: string, card: JahitCard) =>
  [nama, card.kode_produk, `${card.qty} pcs`].filter(Boolean).join(", ");

/** Every scanned card goes to its own sewer. Asks for the name only when the card has none. */
export default function TeamScanner({ team, forId, onClose }: TeamScannerProps) {
  const [lines, setLines] = useState<string[]>([]);
  const [ask, setAsk] = useState<JahitCard | null>(null);
  const answered = useRef<(() => void) | null>(null);
  const teamRef = useRef(team);
  teamRef.current = team;

  useEffect(() => () => answered.current?.(), []);

  const added = (nama: string, card: JahitCard) => setLines((p) => [cardText(nama, card), ...p]);

  async function handleScan(text: string): Promise<boolean> {
    try {
      const r = await teamRef.current.scan(text, forId);
      if (r.kind === "unknown") toast.error("QR tidak dikenali, bukan barcode kartu jahit.");
      else if (r.kind === "missing") toast.error("Kartu tidak ditemukan.");
      else if (r.kind === "listed") toast.warn(`${cardText(r.nama, r.card)} sudah ada di daftar.`);
      else if (r.kind === "paid") toast.warn(`${cardText(r.nama, r.card)} sudah masuk gajian ini.`);
      else if (r.kind === "added") added(r.nama, r.card);
      else {
        setAsk(r.card);
        await new Promise<void>((done) => {
          answered.current = done;
        });
      }
      return true;
    } catch (err) {
      toast.error(errorText("Data kartu jahit belum bisa diambil.", err));
      return false;
    }
  }

  function answer(karyawanId: string | null) {
    if (ask && karyawanId) {
      const r = teamRef.current.addCard(ask, karyawanId);
      if (r.kind === "added") added(r.nama, ask);
    }
    setAsk(null);
    answered.current?.();
    answered.current = null;
  }

  return (
    <KartuScanner onScan={handleScan} onClose={onClose} lines={lines}>
      {ask && (
        <div className="space-y-2 max-h-[45dvh] overflow-y-auto">
          <ChoiceChips
            label={`${cardText("", ask)}, siapa yang jahit?`}
            options={team.members.map((k) => ({ value: k.id, label: k.nama }))}
            value={[]}
            onToggle={answer}
          />
          <Button variant="ghost" size="sm" onClick={() => answer(null)}>
            Lewati kartu ini
          </Button>
        </div>
      )}
    </KartuScanner>
  );
}
