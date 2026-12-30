import { createContext, type ReactNode, useContext } from "react";

const GajianLock = createContext(false);

/** Tells everything on the page of one week whether that week is locked. */
export function GajianLockProvider({
  status,
  children,
}: {
  status: string | null | undefined;
  children: ReactNode;
}) {
  return <GajianLock.Provider value={status === "final"}>{children}</GajianLock.Provider>;
}

export const useGajianLocked = () => useContext(GajianLock);
