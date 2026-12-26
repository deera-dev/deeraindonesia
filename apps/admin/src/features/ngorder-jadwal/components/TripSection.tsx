import type { ReactNode } from "react";

export default function Section({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-body font-semibold text-aurum-text">
        {title}
        {hint ? <span className="ml-2 font-normal text-aurum-text-muted">{hint}</span> : null}
      </h3>
      {children}
    </section>
  );
}
