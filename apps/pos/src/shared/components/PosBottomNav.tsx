import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { useLaporanSubTab } from "../../features/laporan";

interface NavTab {
  to: string;
  end: boolean;
  label: string;
  icon: ReactNode;
}

const [KASIR_TAB, ...OTHER_TABS]: NavTab[] = [
  {
    to: "/",
    end: true,
    label: "Kasir",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-6 h-6"
      >
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <path d="M8 21h8M12 17v4" />
        <path d="M7 8h.01M12 8h.01M17 8h.01M7 12h.01M12 12h.01M17 12h.01" strokeWidth="2.2" />
      </svg>
    ),
  },
  {
    to: "/pelanggan",
    end: false,
    label: "Pelanggan",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-6 h-6"
      >
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
  {
    to: "/riwayat",
    end: false,
    label: "Riwayat",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-6 h-6"
      >
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </svg>
    ),
  },
];

function SubTabIcon({ paths }: { paths: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-6 h-6"
    >
      {paths.split("|").map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

export default function PosBottomNav() {
  const { meta } = useLaporanSubTab() as { meta: { label: string; paths: string } };
  const tabs: NavTab[] = [
    KASIR_TAB as NavTab,
    { to: "/laporan", end: false, label: meta.label, icon: <SubTabIcon paths={meta.paths} /> },
    ...OTHER_TABS,
  ];
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-skin-card border-t-2 border-skin-bdr pb-[env(safe-area-inset-bottom)] flex">
      {tabs.map((t) => (
        <NavLink
          key={t.to}
          to={t.to}
          end={t.end}
          className={({ isActive }) =>
            `relative flex-1 flex flex-col items-center justify-center gap-1 py-2.5 transition ${
              isActive ? "text-skin-accent-text" : "text-skin-text3 hover:text-skin-text2"
            }`
          }
        >
          {({ isActive }) => (
            <>
              {t.icon}
              <span className="text-[10px] tracking-[0.1em] uppercase font-semibold leading-none">
                {t.label}
              </span>
              {isActive && <span className="absolute bottom-0 w-8 h-0.5 bg-skin-accent" />}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
