import { useNavigate } from "@tanstack/react-router";
import { useGenerateForm } from "../hooks";
import { FlatLaySection } from "./FlatLaySection";
import { GenerateBar } from "./GenerateBar";
import { GenerateProgress } from "./GenerateProgress";
import { ModelPoseSection } from "./ModelPoseSection";
import { OptionsSection } from "./OptionsSection";
import { ProductSection } from "./ProductSection";

interface GeneratePageProps {
  setId: string | null;
  onSetIdChange: (setId: string | null) => void;
}

export default function GeneratePage({ setId, onSetIdChange }: GeneratePageProps) {
  const api = useGenerateForm();
  const navigate = useNavigate();

  return (
    <>
      <h1 className="mb-4 font-display text-[26px] leading-tight text-aurum-text">
        Generate Produk
      </h1>

      {setId ? (
        <GenerateProgress
          setId={setId}
          onNew={() => onSetIdChange(null)}
          onFinished={() =>
            navigate({ to: "/hasil-foto/$setId", params: { setId }, replace: true })
          }
        />
      ) : (
        <div className="flex flex-col gap-3">
          <ProductSection api={api} />
          <FlatLaySection api={api} />
          <ModelPoseSection api={api} />
          <OptionsSection api={api} />
          <GenerateBar api={api} onStarted={onSetIdChange} />
        </div>
      )}
    </>
  );
}
