import type { ReactNode } from "react";

export interface PageHeaderProps {
  title: string;
  description?: string;
  onBack?: () => void;
  action?: ReactNode;
  menu?: ReactNode;
}

export function PageHeader({ title, description, onBack, action, menu }: PageHeaderProps) {
  return (
    <header className="flex items-start gap-3 px-4 pt-4 pb-3 bg-aurum-bg border-b border-aurum-border">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label="Kembali"
          className="-ml-2 mt-0.5 w-11 h-11 shrink-0 flex items-center justify-center rounded-full text-aurum-text-muted hover:bg-aurum-surface-raised hover:text-aurum-text"
        >
          <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true">
            <path
              d="M10 3L5 8l5 5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      )}
      <div className="flex-1 min-w-0">
        <h1 className="font-display text-2xl leading-tight text-aurum-text">{title}</h1>
        {description && (
          <p className="font-body text-sm text-aurum-text-muted mt-1">{description}</p>
        )}
      </div>
      {(action || menu) && (
        <div className="flex items-center gap-2 shrink-0">
          {action}
          {menu}
        </div>
      )}
    </header>
  );
}
