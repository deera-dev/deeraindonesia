import { PageHeader } from "@deera/shared/components/aurum";
import { Link } from "@tanstack/react-router";
import { NAV_GROUPS, type NavGroup, useNavBadges } from "../nav";
import AdminBottomNav from "./AdminBottomNav";
import AdminSidebar from "./AdminSidebar";
import NavCount from "./NavCount";
import ProfileMenu from "./ProfileMenu";

export default function GroupHubPage({ group }: { group: NavGroup["key"] }) {
  const badges = useNavBadges();
  const g = NAV_GROUPS.find((x) => x.key === group);
  if (!g) return null;

  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <PageHeader
        title={g.label}
        menu={
          <div className="md:hidden">
            <ProfileMenu />
          </div>
        }
      />
      <ul className="p-4 md:px-8 space-y-2 max-w-2xl">
        {g.pages.map((page) => (
          <li key={page.to}>
            <Link
              to={page.to}
              className="flex items-center gap-3 rounded-xl border border-aurum-border bg-aurum-surface px-4 py-3.5 hover:border-aurum-accent"
            >
              <span className="flex-1 min-w-0">
                <span className="block font-body text-base font-semibold text-aurum-text">
                  {page.label}
                </span>
                <span className="block font-body text-sm text-aurum-text-muted mt-0.5">
                  {page.desc}
                </span>
              </span>
              <NavCount count={page.badgeKey ? badges[page.badgeKey] : 0} />
              <svg
                viewBox="0 0 16 16"
                width="16"
                height="16"
                aria-hidden="true"
                className="text-aurum-text-muted"
              >
                <path
                  d="M6 3l5 5-5 5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
      <AdminSidebar />
      <AdminBottomNav />
    </main>
  );
}
