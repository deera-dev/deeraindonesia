import { AppShell } from "../../../shared/components/AppShell";
import { useGenerateForm } from "../hooks";
import { FlatLaySection } from "./FlatLaySection";
import { GenerateProgress } from "./GenerateProgress";
import { ModelPoseSection } from "./ModelPoseSection";
import { ProductSection } from "./ProductSection";
import { SeriSection } from "./SeriSection";
import { StyleSection } from "./StyleSection";
import { SummarySection } from "./SummarySection";

interface GeneratePageProps {
  setId: string | null;
  onSetIdChange: (setId: string | null) => void;
}

export default function GeneratePage({ setId, onSetIdChange }: GeneratePageProps) {
  const api = useGenerateForm();

  return (
    <AppShell>
      <div className="mb-6">
        <p className="text-xs uppercase tracking-wider text-gold-soft">Foto AI</p>
        <h1 className="font-display text-2xl text-text">Generate</h1>
        <p className="mt-1 text-sm text-text-muted">
          Buat set foto model memakai produk Deera dari foto flat-lay. Hasilnya tersimpan di
          History.
        </p>
      </div>

      {setId ? (
        <GenerateProgress setId={setId} onNew={() => onSetIdChange(null)} />
      ) : (
        <div className="flex flex-col gap-4">
          <ModelPoseSection api={api} />
          <ProductSection api={api} />
          <FlatLaySection api={api} />
          <SeriSection api={api} />
          <StyleSection api={api} />
          <SummarySection api={api} onStarted={onSetIdChange} />
        </div>
      )}
    </AppShell>
  );
}
