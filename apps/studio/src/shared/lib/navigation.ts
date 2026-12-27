export type NavPath =
  | "/"
  | "/generate"
  | "/generate-bebas"
  | "/hasil-foto"
  | "/content"
  | "/models"
  | "/presets";

export type NavIcon = "home" | "generate" | "photos" | "content" | "library";

export interface NavLinkItem {
  to: NavPath;
  label: string;
}

export interface NavSection extends NavLinkItem {
  icon: NavIcon;
  short?: string;
  pages: NavLinkItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  { to: "/", label: "Beranda", icon: "home", pages: [] },
  {
    to: "/generate",
    label: "Generate",
    icon: "generate",
    pages: [
      { to: "/generate", label: "Generate Produk" },
      { to: "/generate-bebas", label: "Generate Bebas" },
    ],
  },
  { to: "/hasil-foto", label: "Hasil Foto", short: "Hasil", icon: "photos", pages: [] },
  { to: "/content", label: "Konten", icon: "content", pages: [] },
  {
    to: "/models",
    label: "Bahan Foto",
    short: "Bahan",
    icon: "library",
    pages: [
      { to: "/models", label: "Model & Pose" },
      { to: "/presets", label: "Gaya" },
    ],
  },
];

function matches(pathname: string, to: NavPath): boolean {
  if (to === "/") return pathname === "/";
  return pathname === to || pathname.startsWith(`${to}/`);
}

export function activeSection(pathname: string): NavSection | null {
  return (
    NAV_SECTIONS.find((s) =>
      s.pages.length > 0 ? s.pages.some((p) => matches(pathname, p.to)) : matches(pathname, s.to),
    ) ?? null
  );
}

export function isActivePage(pathname: string, to: NavPath): boolean {
  return matches(pathname, to);
}
