import { Modal } from "@deera/shared/components/aurum";
import { fmtRp } from "../../../shared/lib/format";
import type { SewerGroup } from "../jahitTeam";
import { SewerCards } from "./SewerRow";

interface SewerDetailProps {
  g: SewerGroup;
  onCard: (index: number) => void;
  onMore: () => void;
  onClose: () => void;
}

/** Cards of one sewer, beside the list on a laptop. */
export default function SewerDetail({ g, onCard, onMore, onClose }: SewerDetailProps) {
  return (
    <Modal
      open
      dock
      compact
      title={g.nama}
      subtitle={`${g.cards.length} kartu, ${g.pcs} pcs, ${fmtRp(g.total)}`}
      onClose={onClose}
    >
      <div className="divide-y divide-aurum-border">
        <SewerCards g={g} onCard={onCard} onMore={onMore} />
      </div>
    </Modal>
  );
}
