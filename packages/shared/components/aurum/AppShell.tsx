import type { ReactNode } from "react";

export interface AppShellProps {
  sidebar?: ReactNode;
  bottomNav?: ReactNode;
  children: ReactNode;
}

export function AppShell({ sidebar, bottomNav, children }: AppShellProps) {
  return (
    <div className="min-h-[100dvh] flex bg-aurum-bg text-aurum-text font-body">
      {sidebar && (
        <aside className="hidden md:flex md:flex-col w-64 shrink-0 border-r border-aurum-border bg-aurum-surface sticky top-0 h-[100dvh] overflow-y-auto">
          {sidebar}
        </aside>
      )}
      <div
        className={`flex-1 min-w-0 flex flex-col ${bottomNav ? "pb-24 md:pb-0 [--aurum-nav-h:6rem] md:[--aurum-nav-h:0px]" : ""}`}
      >
        <main className="flex-1 min-w-0">{children}</main>
      </div>
      {bottomNav && (
        <nav data-aurum-bottom-nav aria-label="Menu utama" className="aurum-dock">
          {bottomNav}
        </nav>
      )}
    </div>
  );
}
