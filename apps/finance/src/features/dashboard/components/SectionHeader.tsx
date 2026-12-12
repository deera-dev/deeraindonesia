import type { ReactNode } from "react";

export default function SectionHeader({ children }: { children: ReactNode }) {
  return (
    <p className="font-editorial text-[10px] tracking-[0.22em] uppercase text-skin-text3 mt-5 mb-2">
      {children}
    </p>
  );
}
