import { PageHeader } from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { Link, useLocation } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { isPageActive, NAV_GROUPS } from "../nav";
import AdminBottomNav from "./AdminBottomNav";
import AdminSidebar from "./AdminSidebar";

const PRODUKSI_PAGES = NAV_GROUPS.find((g) => g.key === "produksi")?.pages ?? [];

export default function ProduksiLayout({
  children,
  headerAction,
}: {
  children?: ReactNode;
  headerAction?: ReactNode;
}) {
  const { pathname } = useLocation();
  const current = PRODUKSI_PAGES.find((p) => isPageActive(p, pathname));

  return (
    <div className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <div className="sticky top-0 z-30 bg-aurum-bg">
        <PageHeader
          title={current?.label ?? "Produksi"}
          description={current?.desc}
          action={headerAction ?? undefined}
        />
        <nav
          aria-label="Halaman Produksi"
          className="flex overflow-x-auto no-scrollbar border-b border-aurum-border"
        >
          {PRODUKSI_PAGES.map(({ to, label }) => {
            const active = isPageActive({ to, label, desc: "" }, pathname);
            return (
              <Link
                key={to}
                to={to}
                aria-current={active ? "page" : undefined}
                className={`shrink-0 min-h-11 flex items-center px-4 font-body text-sm whitespace-nowrap border-b-2 transition ${
                  active
                    ? "border-aurum-accent text-aurum-accent font-semibold"
                    : "border-transparent text-aurum-text-muted hover:text-aurum-text"
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>

      <main className="px-4 py-4 md:px-8 xl:px-10 2xl:px-12 md:py-6">{children}</main>

      <BackToTop />
      <AdminSidebar />
      <AdminBottomNav />
    </div>
  );
}
