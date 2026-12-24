import { createContext, useContext } from "react";
import type { PosLocation } from "./types";

export interface PosShell {
  location: PosLocation;
  setLocation: (location: PosLocation) => void;
  laporanKey: number;
  onSaleCreated: () => void;
}

export const PosShellContext = createContext<PosShell | null>(null);

export function usePosShell(): PosShell {
  const shell = useContext(PosShellContext);
  if (!shell) throw new Error("usePosShell dipakai di luar PosShellContext");
  return shell;
}
