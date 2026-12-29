export type SosmedPlatform = "instagram" | "tiktok" | "facebook";

const SOSMED_URL: Record<SosmedPlatform, (h: string) => string> = {
  instagram: (h) => `https://instagram.com/${h}`,
  tiktok: (h) => `https://www.tiktok.com/@${h}`,
  facebook: (h) => `https://www.facebook.com/${h}`,
};

const SOSMED_SEARCH: Record<SosmedPlatform, (q: string) => string> = {
  instagram: (q) => `https://www.instagram.com/explore/search/keyword/?q=${encodeURIComponent(q)}`,
  tiktok: (q) => `https://www.tiktok.com/search/user?q=${encodeURIComponent(q)}`,
  facebook: (q) => `https://www.facebook.com/search/pages/?q=${encodeURIComponent(q)}`,
};

const PLATFORM_RE: Record<SosmedPlatform, RegExp> = {
  instagram: /\b(ig|insta|instagram)\b/i,
  tiktok: /\b(tiktok|tik tok|tt)\b/i,
  facebook: /\b(fb|facebook)\b/i,
};

const DOMAIN_PLATFORM: Record<string, SosmedPlatform> = {
  "instagram.com": "instagram",
  "tiktok.com": "tiktok",
  "facebook.com": "facebook",
  "fb.com": "facebook",
};

export interface SosmedResult {
  platform: SosmedPlatform;
  handle?: string;
  url: string;
  query?: string;
}

export function parseSosmed(text: string | null | undefined, fallbackName = ""): SosmedResult[] {
  const out: SosmedResult[] = [];
  const seen = new Set<string>();
  const add = (platform: SosmedPlatform, key: string, item: Omit<SosmedResult, "platform">) => {
    if (seen.has(`${platform}:${key}`)) return;
    seen.add(`${platform}:${key}`);
    out.push({ platform, ...item });
  };
  const pushHandle = (platform: SosmedPlatform, raw: string) => {
    const handle = raw.replace(/\.+$/, "");
    if (handle) add(platform, handle.toLowerCase(), { handle, url: SOSMED_URL[platform](handle) });
  };
  for (const seg of String(text ?? "").split(/[,;\n|]+|\s+dan\s+/i)) {
    const link =
      /(?:https?:\/\/)?(?:www\.|m\.)?(instagram\.com|tiktok\.com|facebook\.com|fb\.com)\/(@?[^\s?#/]+)?[^\s]*/i.exec(
        seg,
      );
    if (link) {
      const platform = DOMAIN_PLATFORM[link[1]!.toLowerCase()]!;
      const path = (link[2] ?? "").replace(/^@/, "");
      if (path && /^[A-Za-z0-9._-]{2,50}$/.test(path) && path !== "profile.php")
        pushHandle(platform, path);
      else
        add(platform, link[0].toLowerCase(), {
          url: `https://${link[0].replace(/^https?:\/\//i, "")}`,
        });
      continue;
    }
    const platforms = (Object.keys(PLATFORM_RE) as SosmedPlatform[]).filter((p) =>
      PLATFORM_RE[p].test(seg),
    );
    const at = /@([A-Za-z0-9._]{2,30})/.exec(seg);
    if (at) {
      for (const p of platforms.length ? platforms : (["instagram"] as SosmedPlatform[]))
        pushHandle(p, at[1]!);
      continue;
    }
    const query = (/[("“']([^)"”']{2,60})[)"”']/.exec(seg)?.[1] ?? fallbackName ?? "").trim();
    if (!query) continue;
    for (const p of platforms)
      add(p, `q:${query.toLowerCase()}`, { query, url: SOSMED_SEARCH[p](query) });
  }
  return out;
}
