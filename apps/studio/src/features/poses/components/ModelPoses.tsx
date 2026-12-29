import { Modal, PhotoGrid } from "@deera/shared/components/aurum";
import { Plus } from "lucide-react";
import { useState } from "react";
import { usePoses } from "../hooks";
import { PoseCard } from "./PoseCard";
import { PoseForm } from "./PoseForm";

export function ModelPoses({ modelId, modelName }: { modelId: string; modelName: string }) {
  const { poses, loading } = usePoses(modelId);
  const [adding, setAdding] = useState(false);

  return (
    <section aria-label={`Pose ${modelName}`}>
      <h2 className="px-1 pt-1 pb-1.5 text-sm font-bold text-aurum-text-muted">
        {loading
          ? "Memuat pose..."
          : poses.length === 0
            ? "Belum ada pose untuk model ini."
            : `${poses.length} pose, tap buat ubah`}
      </h2>
      <PhotoGrid className="lg:grid-cols-6">
        {poses.map((pose) => (
          <PoseCard key={pose.id} pose={pose} />
        ))}
        <button
          type="button"
          aria-label={`Tambah pose ${modelName}`}
          onClick={() => setAdding(true)}
          className="flex aspect-[3/4] flex-col items-center justify-center gap-1 rounded-[18px] border-2 border-dashed border-aurum-border-strong text-sm font-bold text-aurum-text-muted hover:text-aurum-text"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          Pose
        </button>
      </PhotoGrid>
      <Modal
        open={adding}
        compact
        closeOnBack
        title="Tambah Pose"
        subtitle={modelName}
        onClose={() => setAdding(false)}
      >
        <PoseForm modelId={modelId} onDone={() => setAdding(false)} />
      </Modal>
    </section>
  );
}
