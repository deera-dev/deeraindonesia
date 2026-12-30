import { Button, EmptyState, Modal } from "@deera/shared/components/aurum";
import { Plus } from "lucide-react";
import { useState } from "react";
import { ModelPoses } from "../../poses";
import { useModels } from "../hooks";
import { ModelCard } from "./ModelCard";
import { ModelForm } from "./ModelForm";

export default function ModelsPage() {
  const { models, loading } = useModels();
  const [adding, setAdding] = useState(false);

  return (
    <>
      <div className="mb-3 flex items-center gap-2">
        <h1 className="min-w-0 flex-1 font-display text-[26px] leading-tight text-aurum-text">
          Model &amp; Pose
        </h1>
        <Button variant="highlight" onClick={() => setAdding(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Model
        </Button>
      </div>

      {loading ? (
        <p className="text-sm text-aurum-text-muted">Memuat...</p>
      ) : models.length === 0 ? (
        <EmptyState message="Belum ada model. Tambah model dulu, lalu tambahkan pose di bawahnya." />
      ) : (
        <div className="flex flex-col gap-6">
          {models.map((model) => (
            <div
              key={model.id}
              className="flex flex-col gap-2 lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:items-start lg:gap-4"
            >
              <ModelCard model={model} />
              <ModelPoses modelId={model.id} modelName={model.name} />
            </div>
          ))}
        </div>
      )}

      <Modal
        open={adding}
        compact
        closeOnBack
        title="Tambah Model"
        onClose={() => setAdding(false)}
      >
        <ModelForm onDone={() => setAdding(false)} />
      </Modal>
    </>
  );
}
