import { useState } from "react";
import { isFinished, useFreeformResult } from "../hooks";
import { FreeformForm } from "./FreeformForm";
import { FreeformHistory } from "./FreeformHistory";
import { FreeformResult } from "./FreeformResult";

export default function FreeformPage() {
  const [currentId, setCurrentId] = useState<string | null>(null);
  const { result, error } = useFreeformResult(currentId);
  const busy = !!currentId && !error && !isFinished(result?.status);

  return (
    <>
      <div className="mb-4">
        <h1 className="font-display text-[26px] leading-tight text-aurum-text">Generate Bebas</h1>
      </div>
      <div className="flex flex-col gap-4">
        <FreeformForm busy={busy} onStarted={setCurrentId} />
        {currentId && <FreeformResult result={result} error={error} />}
        <FreeformHistory onResume={setCurrentId} />
      </div>
    </>
  );
}
