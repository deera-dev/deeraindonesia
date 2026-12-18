import { useEffect, useRef } from "react";
import { useConfirmRequest } from "../confirm/hooks";

export default function ConfirmDialog() {
  const { request, answer } = useConfirmRequest();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!request) return;
    cancelRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") answer(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [request, answer]);

  if (!request) return null;

  const confirmCls = request.danger
    ? "text-white bg-red-600 hover:bg-red-700"
    : "text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover";

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/75 backdrop-blur-sm px-4">
      <div className="absolute inset-0" onClick={() => answer(false)} />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        aria-describedby={request.message ? "confirm-dialog-message" : undefined}
        className="relative bg-skin-card w-full max-w-sm mx-auto border-2 border-skin-bdr shadow-2xl overflow-hidden"
      >
        <div className="bg-skin-header px-4 py-3">
          <h2
            id="confirm-dialog-title"
            className="text-sm tracking-[0.1em] uppercase text-white font-medium"
          >
            {request.title}
          </h2>
        </div>
        <div className="p-5">
          {request.message && (
            <p
              id="confirm-dialog-message"
              className="text-sm text-skin-text2 leading-relaxed mb-4 whitespace-pre-line"
            >
              {request.message}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <button
              ref={cancelRef}
              type="button"
              onClick={() => answer(false)}
              className="py-3 text-sm tracking-[0.08em] uppercase font-semibold text-skin-text3 border border-skin-bdr hover:text-skin-text hover:border-skin-text transition"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => answer(true)}
              className={`py-3 text-sm tracking-[0.08em] uppercase font-semibold transition ${confirmCls}`}
            >
              {request.confirmLabel ?? "Ya, Lanjutkan"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
