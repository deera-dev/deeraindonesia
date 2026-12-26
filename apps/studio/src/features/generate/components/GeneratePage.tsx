import { Button } from "@deera/shared/components/aurum";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AppShell } from "../../../shared/components/AppShell";
import { Steps } from "../../../shared/components/Steps";
import { GENERATE_STEPS, stepProblems, useGenerateForm, useHasBackPose } from "../hooks";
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

const LAST_STEP = GENERATE_STEPS.length - 1;

export default function GeneratePage({ setId, onSetIdChange }: GeneratePageProps) {
  const api = useGenerateForm();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const hasBackPose = useHasBackPose(api.form.modelId);
  const problems = stepProblems(api.form, hasBackPose, step);

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="font-display text-2xl text-aurum-text">Generate Produk</h1>
        <p className="mt-1 text-sm text-aurum-text-muted">
          Buat set foto model memakai produk Deera dari foto flat-lay. Setelah selesai, hasilnya
          langsung terbuka.
        </p>
      </div>

      {setId ? (
        <GenerateProgress
          setId={setId}
          onNew={() => onSetIdChange(null)}
          onFinished={() =>
            navigate({ to: "/hasil-foto/$setId", params: { setId }, replace: true })
          }
        />
      ) : (
        <>
          <Steps steps={GENERATE_STEPS} current={step} label="Langkah generate" />
          <div className="flex flex-col gap-4">
            {step === 0 && <ProductSection api={api} />}
            {step === 1 && <FlatLaySection api={api} />}
            {step === 2 && <ModelPoseSection api={api} />}
            {step === 3 && (
              <>
                <StyleSection api={api} />
                <SeriSection api={api} />
              </>
            )}
            {step === LAST_STEP && <SummarySection api={api} onStarted={onSetIdChange} />}
          </div>

          {step < LAST_STEP && problems.length > 0 && (
            <ul className="mt-4 flex flex-col gap-1 text-sm text-aurum-danger">
              {problems.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}

          <div className="mt-6 flex items-center justify-between gap-3">
            {step > 0 ? (
              <Button variant="outline" onClick={() => setStep((s) => s - 1)}>
                Kembali
              </Button>
            ) : (
              <span />
            )}
            {step < LAST_STEP && (
              <Button disabled={problems.length > 0} onClick={() => setStep((s) => s + 1)}>
                Lanjut
              </Button>
            )}
          </div>
        </>
      )}
    </AppShell>
  );
}
