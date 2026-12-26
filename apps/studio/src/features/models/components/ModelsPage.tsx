import { UserRound } from "lucide-react";
import { AppShell } from "../../../shared/components/AppShell";
import { Card } from "../../../shared/components/ui/Card";
import { ModelPoses } from "../../poses";
import { useModels } from "../hooks";
import { ModelCard } from "./ModelCard";
import { ModelForm } from "./ModelForm";

export default function ModelsPage() {
  const { models, loading } = useModels();

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="font-display text-2xl text-aurum-text">Model &amp; Pose</h1>
        <p className="mt-1 text-sm text-aurum-text-muted">
          Model dan pose-nya jadi acuan wajah, badan, dan gaya berdiri saat Generate. Pose ada di
          bawah modelnya masing-masing.
        </p>
      </div>

      <div className="flex flex-col gap-6">
        <ModelForm />

        {loading ? (
          <p className="text-sm text-aurum-text-muted">Memuat...</p>
        ) : models.length === 0 ? (
          <Card className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <UserRound className="h-8 w-8 text-aurum-text-muted" aria-hidden="true" />
            <p className="text-sm text-aurum-text-muted">
              Belum ada model. Tambah model dulu, lalu tambahkan pose di bawahnya.
            </p>
          </Card>
        ) : (
          models.map((model) => (
            <div
              key={model.id}
              className="flex flex-col gap-4 border-t border-aurum-border pt-6 lg:flex-row"
            >
              <div className="w-full shrink-0 sm:w-64">
                <ModelCard model={model} />
              </div>
              <div className="min-w-0 flex-1">
                <ModelPoses modelId={model.id} modelName={model.name} />
              </div>
            </div>
          ))
        )}
      </div>
    </AppShell>
  );
}
