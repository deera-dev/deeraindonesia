import { Button } from "@deera/shared/components/aurum";
import { Plus, X } from "lucide-react";
import { useState } from "react";
import { usePoses } from "../hooks";
import { PoseCard } from "./PoseCard";
import { PoseForm } from "./PoseForm";

export function ModelPoses({ modelId, modelName }: { modelId: string; modelName: string }) {
  const { poses, loading } = usePoses(modelId);
  const [adding, setAdding] = useState(false);

  return (
    <section aria-label={`Pose ${modelName}`} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-text">
          Pose {modelName}
          {!loading && <span className="ml-1 text-text-faint">({poses.length})</span>}
        </h2>
        <Button variant="outline" size="sm" onClick={() => setAdding((v) => !v)}>
          {adding ? (
            <X className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Plus className="h-4 w-4" aria-hidden="true" />
          )}
          {adding ? "Tutup" : "Tambah Pose"}
        </Button>
      </div>

      {adding && <PoseForm modelId={modelId} />}

      {loading ? (
        <p className="text-sm text-text-faint">Memuat...</p>
      ) : poses.length === 0 ? (
        <p className="rounded-[var(--radius-md)] border border-dashed border-aurum-border px-4 py-6 text-center text-sm text-text-muted">
          Belum ada pose untuk model ini.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {poses.map((pose) => (
            <PoseCard key={pose.id} pose={pose} />
          ))}
        </div>
      )}
    </section>
  );
}
