import { Button } from "@deera/shared/components/aurum";
import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";

export interface SetAction {
  label: string;
  onSelect: () => void;
  busy?: boolean;
}

export function SetHeader({
  title,
  status,
  actions = [],
}: {
  title: string;
  status?: string;
  actions?: SetAction[];
}) {
  return (
    <header className="mb-3 flex flex-wrap items-center gap-1">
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
      {actions.length > 0 && (
        <div className="flex w-full flex-wrap gap-2 pt-1 sm:w-auto sm:pt-0">
          {actions.map((a) => (
            <Button key={a.label} size="sm" variant="outline" loading={a.busy} onClick={a.onSelect}>
              {a.label}
            </Button>
          ))}
        </div>
      )}
    </header>
  );
}
