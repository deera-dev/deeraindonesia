import { useState } from "react";
import { AppShell } from "../../../shared/components/AppShell";
import { isFinished, useFreeformResult } from "../hooks";
import { FreeformForm } from "./FreeformForm";
import { FreeformHistory } from "./FreeformHistory";
import { FreeformResult } from "./FreeformResult";

export default function FreeformPage() {
  const [currentId, setCurrentId] = useState<string | null>(null);
  const { result, error } = useFreeformResult(currentId);
  const busy = !!currentId && !error && !isFinished(result?.status);

  return (
    <AppShell>
      <div className="mb-6">
        <p className="text-xs uppercase tracking-wider text-gold-soft">Foto AI</p>
        <h1 className="font-display text-2xl text-text">Generate Bebas</h1>
        <p className="mt-1 text-sm text-text-muted">
          Buat gambar AI apa saja dari teks, tidak terikat produk. Boleh lampirkan foto sebagai
          acuan.
        </p>
      </div>
      <div className="flex flex-col gap-4">
        <FreeformForm busy={busy} onStarted={setCurrentId} />
        {currentId && <FreeformResult result={result} error={error} />}
        <FreeformHistory onResume={setCurrentId} />
      </div>
    </AppShell>
  );
}
