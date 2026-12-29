import { createContext, useContext } from "react";
import type { PosLocation } from "./types";

export interface PosSyncState {
  isOnline: boolean;
  syncing: boolean;
  syncError: string | null;
  failedCount: number;
  lastSyncAt: Date | null;
  onSync: () => void;
}

export interface PosShell {
  location: PosLocation;
  setLocation: (location: PosLocation) => void;
  laporanKey: number;
  onSaleCreated: () => void;
  sync: PosSyncState;
}

export const PosShellContext = createContext<PosShell | null>(null);

export function usePosShell(): PosShell {
  const shell = useContext(PosShellContext);
  if (!shell) throw new Error("usePosShell dipakai di luar PosShellContext");
  return shell;
}
