import { useToastStore } from "../features/toast/hooks";

type ToastKind = "success" | "error" | "warn";

const ICONS: Record<ToastKind, string> = {
  success: "✓",
  error: "✕",
  warn: "!",
};

const STYLES: Record<ToastKind, string> = {
  success: "bg-aurum-surface border-aurum-success text-aurum-text",
  error: "bg-aurum-surface border-aurum-danger text-aurum-text",
  warn: "bg-aurum-surface border-aurum-warning text-aurum-text",
};

const ICON_STYLES: Record<ToastKind, string> = {
  success: "bg-aurum-success text-white",
  error: "bg-aurum-danger   text-white",
  warn: "bg-aurum-warning text-white",
};

export default function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const remove = useToastStore((s) => s.remove);

  if (!toasts.length) return null;

  return (
    <div className="fixed top-4 inset-x-4 ml-auto z-[70] flex flex-col gap-2 pointer-events-none max-w-xs">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-start gap-3 border-2 shadow-lg px-3 py-3 animate-[fadeSlideIn_0.2s_ease] ${STYLES[t.type]}`}
          onClick={() => remove(t.id)}
          role="alert"
        >
          <span
            className={`flex-shrink-0 w-6 h-6 flex items-center justify-center text-sm font-bold leading-none ${ICON_STYLES[t.type]}`}
          >
            {ICONS[t.type]}
          </span>
          <p className="text-sm font-medium leading-snug flex-1 min-w-0 break-words">{t.msg}</p>
          {t.action && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                t.action?.onClick();
                remove(t.id);
              }}
              className="shrink-0 -my-2 min-h-11 px-2 font-semibold text-sm text-aurum-accent underline-offset-2 hover:underline"
            >
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
