import type { ReactNode } from "react";

export default function SectionHeader({ children }: { children: ReactNode }) {
  return (
    <p className="font-body text-[10px] tracking-[0.22em] uppercase text-aurum-text-muted mt-5 mb-2">
      {children}
    </p>
  );
}
