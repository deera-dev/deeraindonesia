import { type ToastAction, useToastStore } from "./store";

export type { ToastAction };
export { useToastStore };

export const UNDO_DURATION = 6000;

export const toast = {
  success: (msg: string) => useToastStore.getState().push("success", msg),
  error: (msg: string) => useToastStore.getState().push("error", msg),
  warn: (msg: string) => useToastStore.getState().push("warn", msg),
  undo: (msg: string, onUndo: () => void) =>
    useToastStore.getState().push("success", msg, {
      action: { label: "Batalkan", onClick: onUndo },
      duration: UNDO_DURATION,
    }),
};
