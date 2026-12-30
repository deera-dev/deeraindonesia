import { toast } from "@deera/shared/features/toast/hooks";
import { useRef, useState } from "react";
import { isFinished, useFreeformResult } from "../hooks";
import { emptyDraft, type FreeformDraft, FreeformForm } from "./FreeformForm";
import { FreeformHistory } from "./FreeformHistory";
import { FreeformResult } from "./FreeformResult";

export default function FreeformPage() {
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [draft, setDraft] = useState<FreeformDraft>(emptyDraft);
  const formRef = useRef<HTMLDivElement>(null);
  const { result, error } = useFreeformResult(currentId);
  const busy = !!currentId && !error && !isFinished(result?.status);

  const setPrompt = (prompt: string) => setDraft((d) => ({ ...d, prompt }));
  const setReference = (index: number, url: string | null) =>
    setDraft((d) => ({ ...d, references: d.references.map((r, i) => (i === index ? url : r)) }));
  const showForm = () => formRef.current?.scrollIntoView?.({ block: "start", behavior: "smooth" });

  function reusePrompt(prompt: string) {
    setPrompt(prompt);
    toast.success("Deskripsinya udah masuk ke form.");
    showForm();
  }

  function reusePhoto(url: string) {
    setDraft((d) => {
      if (d.references.includes(url)) return d;
      const empty = d.references.indexOf(null);
      const slot = empty === -1 ? d.references.length - 1 : empty;
      return { ...d, references: d.references.map((r, i) => (i === slot ? url : r)) };
    });
    toast.success("Gambarnya jadi foto referensi.");
    showForm();
  }

  return (
    <>
      <h1 className="mb-3 font-display text-[26px] leading-tight text-aurum-text">
        Generate Bebas
      </h1>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start xl:grid-cols-[440px_minmax(0,1fr)]">
        <div ref={formRef} className="scroll-mt-20">
          <FreeformForm
            busy={busy}
            draft={draft}
            onPrompt={setPrompt}
            onReference={setReference}
            onStarted={setCurrentId}
          />
        </div>
        <div className="flex flex-col gap-4">
          {currentId && <FreeformResult result={result} error={error} onReusePhoto={reusePhoto} />}
          <FreeformHistory
            onResume={setCurrentId}
            onReusePrompt={reusePrompt}
            onReusePhoto={reusePhoto}
          />
        </div>
      </div>
    </>
  );
}
