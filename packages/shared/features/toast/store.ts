import { create } from "zustand";

export type ToastType = "success" | "error" | "warn";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface Toast {
  id: number;
  type: ToastType;
  msg: string;
  action?: ToastAction;
}

export interface ToastOptions {
  action?: ToastAction;
  duration?: number;
}

interface ToastState {
  toasts: Toast[];
  push: (type: ToastType, msg: string, opts?: ToastOptions) => number;
  remove: (id: number) => void;
}

const DURATIONS: Record<ToastType, number> = { success: 4000, error: 6000, warn: 5000 };
let _id = 0;

export const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  push: (type, msg, opts) => {
    const id = ++_id;
    const toast: Toast = opts?.action ? { id, type, msg, action: opts.action } : { id, type, msg };
    set((s) => ({ toasts: [...s.toasts, toast] }));
    setTimeout(() => get().remove(id), opts?.duration ?? DURATIONS[type] ?? 4000);
    return id;
  },
  remove: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
