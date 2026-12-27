import type { ReactNode } from "react";

export default function SectionHeader({ children }: { children: ReactNode }) {
  return <p className="font-body text-sm font-bold text-aurum-text-muted mt-5 mb-2">{children}</p>;
}
