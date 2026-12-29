import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";

export function SetHeader({
  title,
  status,
  menu,
}: {
  title: string;
  status?: string;
  menu?: ReactNode;
}) {
  return (
    <header className="mb-3 flex items-center gap-1">
      <Link
        to="/hasil-foto"
        aria-label="Kembali ke Hasil Foto"
        className="-ml-3 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-aurum-text-muted hover:text-aurum-text"
      >
        <ChevronLeft className="h-6 w-6" aria-hidden="true" />
      </Link>
      <div className="min-w-0 flex-1">
        <h1 className="break-words font-display text-[22px] leading-tight text-aurum-text">
          {title}
        </h1>
        {status && <p className="text-sm font-semibold text-aurum-text-muted">{status}</p>}
      </div>
      {menu}
    </header>
  );
}
