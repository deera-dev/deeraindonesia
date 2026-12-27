import { AppVersionInfo, AppShell as AurumAppShell, Button } from "@deera/shared/components/aurum";
import { displayName, signOut, useAuth } from "@deera/shared/features/auth/hooks";
import { useTheme } from "@deera/shared/features/theme/hooks";
import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Images, LayoutGrid, Megaphone, Moon, Sparkles, Sun } from "lucide-react";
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
  return <span className="font-display text-xl text-aurum-text">Deera Studio</span>;
}

function initial(name: string): string {
  return name.trim().charAt(0).toUpperCase() || "D";
}

function ThemeButton({ className }: { className?: string }) {
  const { isDark, toggleTheme } = useTheme();
  const Icon = isDark ? Sun : Moon;
  return (
    <Button variant="ghost" size="sm" className={className} onClick={toggleTheme}>
      <Icon className="h-4 w-4" aria-hidden="true" />
      {isDark ? "Mode terang" : "Mode gelap"}
    </Button>
  );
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
                "flex min-h-11 items-center gap-3 rounded-full px-4 text-sm font-semibold transition-colors",
                active
                  ? "bg-aurum-dock text-white"
                  : "text-aurum-text-muted hover:bg-aurum-bg hover:text-aurum-text",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {s.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-aurum-border px-5 py-4">
        <p className="truncate text-sm font-semibold text-aurum-text">{displayName(user)}</p>
        <ThemeButton className="mt-2 -ml-2" />
        <Button variant="ghost" size="sm" className="-ml-2" onClick={() => signOut()}>
          Keluar
        </Button>
        <AppVersionInfo app="studio" className="mt-3" />
      </div>
    </div>
  );
}

function BottomNav({ current }: { current: NavSection | null }) {
  return (
    <div className="flex w-full gap-0.5">
      {NAV_SECTIONS.map((s) => {
        const Icon = ICONS[s.icon];
        const active = current?.label === s.label;
        return (
          <Link
            key={s.label}
            to={s.to}
            aria-current={active ? "page" : undefined}
            aria-label={s.label}
            className="aurum-dock__item"
          >
            <Icon className="h-5 w-5" aria-hidden="true" />
            <span className="aurum-dock__label">{s.short ?? s.label}</span>
          </Link>
        );
      })}
    </div>
  );
}

function MobileHeader() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const name = displayName(user);
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between bg-aurum-bg/95 px-4 py-3 backdrop-blur md:hidden">
      <Brand />
      <div className="relative">
        <button
          type="button"
          aria-label="Akun"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-aurum-dock font-extrabold text-aurum-lime"
        >
          {initial(name)}
        </button>
        {open && (
          <div className="absolute right-0 mt-2 w-60 rounded-[var(--radius-md)] bg-aurum-surface p-4 shadow-[var(--shadow-md)]">
            <p className="truncate text-sm font-semibold text-aurum-text">{name}</p>
            <ThemeButton className="mt-2 -ml-2" />
            <Button variant="outline" size="sm" className="mt-2 w-full" onClick={() => signOut()}>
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
      className="mb-6 inline-flex max-w-full flex-wrap gap-1 rounded-full bg-aurum-surface p-1"
    >
      {section.pages.map((p) => {
        const active = isActivePage(pathname, p.to);
        return (
          <Link
            key={p.to}
            to={p.to}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-10 items-center rounded-full px-4 text-sm font-semibold transition-colors",
              active ? "bg-aurum-dock text-white" : "text-aurum-text-muted hover:text-aurum-text",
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
