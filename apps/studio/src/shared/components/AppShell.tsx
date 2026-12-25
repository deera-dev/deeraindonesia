import { AppVersionInfo, AppShell as AurumAppShell, Button } from "@deera/shared/components/aurum";
import { displayName, signOut, useAuth } from "@deera/shared/features/auth/hooks";
import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Images, LayoutGrid, Megaphone, Sparkles, UserRound } from "lucide-react";
import { useState } from "react";
import {
  activeSection,
  isActivePage,
  NAV_SECTIONS,
  type NavIcon,
  type NavSection,
} from "../lib/navigation";
import { cn } from "../lib/utils";

const ICONS: Record<NavIcon, typeof Home> = {
  home: Home,
  generate: Sparkles,
  photos: Images,
  content: Megaphone,
  library: LayoutGrid,
};

function Brand() {
  return <span className="font-display text-lg text-aurum-text">Deera Studio</span>;
}

function SidebarNav({ current }: { current: NavSection | null }) {
  const { user } = useAuth();
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 py-6">
        <Brand />
      </div>
      <nav aria-label="Menu utama" className="flex flex-1 flex-col gap-1 px-3">
        {NAV_SECTIONS.map((s) => {
          const Icon = ICONS[s.icon];
          const active = current?.label === s.label;
          return (
            <Link
              key={s.label}
              to={s.to}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-[var(--radius-sm)] px-3 py-2.5 text-sm transition-colors",
                active
                  ? "bg-aurum-surface-raised text-aurum-text"
                  : "text-aurum-text-muted hover:bg-aurum-surface-raised hover:text-aurum-text",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {s.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-aurum-border px-5 py-4">
        <p className="truncate text-sm text-aurum-text">{displayName(user)}</p>
        <Button variant="ghost" size="sm" className="mt-2 -ml-2" onClick={() => signOut()}>
          Keluar
        </Button>
        <AppVersionInfo app="studio" className="mt-3" />
      </div>
    </div>
  );
}

function BottomNav({ current }: { current: NavSection | null }) {
  return (
    <div className="grid grid-cols-5">
      {NAV_SECTIONS.map((s) => {
        const Icon = ICONS[s.icon];
        const active = current?.label === s.label;
        return (
          <Link
            key={s.label}
            to={s.to}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[11px] leading-tight",
              active ? "text-aurum-accent" : "text-aurum-text-muted",
            )}
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            <span className="text-center">{s.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

function MobileHeader() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-aurum-border bg-aurum-bg px-4 py-3 md:hidden">
      <Brand />
      <div className="relative">
        <button
          type="button"
          aria-label="Akun"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-aurum-border text-aurum-text-muted"
        >
          <UserRound className="h-5 w-5" aria-hidden="true" />
        </button>
        {open && (
          <div className="absolute right-0 mt-2 w-56 rounded-[var(--radius-md)] border border-aurum-border bg-aurum-surface p-4 shadow-[var(--shadow-md)]">
            <p className="truncate text-sm text-aurum-text">{displayName(user)}</p>
            <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => signOut()}>
              Keluar
            </Button>
            <AppVersionInfo app="studio" className="mt-3" />
          </div>
        )}
      </div>
    </header>
  );
}

function SectionTabs({ section, pathname }: { section: NavSection; pathname: string }) {
  if (section.pages.length === 0) return null;
  return (
    <nav
      aria-label={section.label}
      className="mb-6 flex gap-1 overflow-x-auto border-b border-aurum-border"
    >
      {section.pages.map((p) => {
        const active = isActivePage(pathname, p.to);
        return (
          <Link
            key={p.to}
            to={p.to}
            aria-current={active ? "page" : undefined}
            className={cn(
              "-mb-px whitespace-nowrap border-b-2 px-4 py-2.5 text-sm transition-colors",
              active
                ? "border-aurum-accent text-aurum-text"
                : "border-transparent text-aurum-text-muted hover:text-aurum-text",
            )}
          >
            {p.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const current = activeSection(pathname);

  return (
    <AurumAppShell
      sidebar={<SidebarNav current={current} />}
      bottomNav={<BottomNav current={current} />}
    >
      <MobileHeader />
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {current && <SectionTabs section={current} pathname={pathname} />}
        {children}
      </div>
    </AurumAppShell>
  );
}
