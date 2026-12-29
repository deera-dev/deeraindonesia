import { Modal } from "@deera/shared/components/aurum";
import { useBackButtonClose } from "@deera/shared/hooks/useBackButtonClose";
import type { Sampel } from "../schema";
import { planTitle } from "../utils";
import Timeline from "./Timeline";

export default function RiwayatModal({ sampel, onClose }: { sampel: Sampel; onClose: () => void }) {
  useBackButtonClose(true, onClose);
  return (
    <Modal open title={`Riwayat ${planTitle(sampel)}`} onClose={onClose}>
      <Timeline sampel={sampel} />
    </Modal>
  );
}
