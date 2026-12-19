export const DEFAULT_GRAPH_VERSION = "v26.0";
export const NOT_CONNECTED =
  "Instagram belum terhubung. Untuk sementara salin caption dan foto lalu posting manual.";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface InstagramConfig {
  accessToken: string;
  accountId: string;
  version: string;
}

export interface PostRow {
  id: string;
  status: string;
  content_type: string;
  caption: string | null;
  hashtags: string[] | null;
  image_urls: string[] | null;
  video_url: string | null;
}

export type PublishPlan =
  | { kind: "single"; imageUrl: string; caption: string }
  | { kind: "carousel"; imageUrls: string[]; caption: string }
  | { kind: "reel"; videoUrl: string; caption: string };

export function instagramConfig(env: (key: string) => string | undefined): InstagramConfig | null {
  const accessToken = env("INSTAGRAM_ACCESS_TOKEN");
  const accountId = env("INSTAGRAM_BUSINESS_ACCOUNT_ID");
  if (!accessToken || !accountId) return null;
  return {
    accessToken,
    accountId,
    version: env("INSTAGRAM_GRAPH_API_VERSION") || DEFAULT_GRAPH_VERSION,
  };
}

export function connectionInfo(config: InstagramConfig | null) {
  return {
    configured: !!config,
    accountMasked: config ? `...${config.accountId.slice(-4)}` : null,
  };
}

export function parsePostId(raw: unknown): string {
  const id = ((raw ?? {}) as Record<string, unknown>).postId;
  if (typeof id !== "string" || !UUID.test(id)) throw new Error("Konten tidak ditemukan.");
  return id;
}

export function parseContainerId(raw: unknown): string {
  const id = ((raw ?? {}) as Record<string, unknown>).containerId;
  if (typeof id !== "string" || !/^\d{1,40}$/.test(id)) {
    throw new Error("Proses publish Reel tidak dikenal. Coba publish lagi.");
  }
  return id;
}

export function captionWithHashtags(caption: string | null, hashtags: string[] | null): string {
  return [caption?.trim(), hashtags?.length ? hashtags.join(" ") : null]
    .filter(Boolean)
    .join("\n\n");
}

export function planPublish(post: PostRow): PublishPlan {
  if (post.status === "published") throw new Error("Konten ini sudah diterbitkan.");
  const caption = captionWithHashtags(post.caption, post.hashtags);
  const images = post.image_urls ?? [];
  if (post.content_type === "reel") {
    if (!post.video_url) throw new Error("Reel ini belum punya video.");
    return { kind: "reel", videoUrl: post.video_url, caption };
  }
  if (post.content_type === "carousel") {
    if (images.length < 2 || images.length > 10) {
      throw new Error("Carousel Instagram butuh 2 sampai 10 foto.");
    }
    return { kind: "carousel", imageUrls: images, caption };
  }
  if (!images[0]) throw new Error("Konten ini belum punya foto.");
  return { kind: "single", imageUrl: images[0], caption };
}

export interface Graph {
  post: (path: string, params: Record<string, string>) => Promise<{ id: string }>;
  get: (path: string, params: Record<string, string>) => Promise<{ status_code?: string }>;
}

export function graphClient(config: InstagramConfig, fetchFn: typeof fetch = fetch): Graph {
  const base = `https://graph.facebook.com/${config.version}`;
  async function call(path: string, init: RequestInit, url: URL) {
    const res = await fetchFn(url.toString(), init);
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    const error = data.error as { message?: string } | undefined;
    if (!res.ok || error) {
      throw new Error(`Instagram menolak: ${error?.message ?? `HTTP ${res.status}`}`);
    }
    return data;
  }
  return {
    post: async (path, params) => {
      const body = new URLSearchParams({ ...params, access_token: config.accessToken });
      const data = await call(path, { method: "POST", body }, new URL(`${base}${path}`));
      return { id: String(data.id ?? "") };
    },
    get: async (path, params) => {
      const url = new URL(`${base}${path}`);
      for (const [k, v] of Object.entries({ ...params, access_token: config.accessToken })) {
        url.searchParams.set(k, v);
      }
      const data = await call(path, { method: "GET" }, url);
      return { status_code: typeof data.status_code === "string" ? data.status_code : undefined };
    },
  };
}

export type StartResult =
  | { status: "published"; mediaId: string }
  | { status: "processing"; containerId: string };

export async function startPublish(
  graph: Graph,
  accountId: string,
  plan: PublishPlan,
): Promise<StartResult> {
  if (plan.kind === "reel") {
    const container = await graph.post(`/${accountId}/media`, {
      media_type: "REELS",
      video_url: plan.videoUrl,
      caption: plan.caption,
    });
    return { status: "processing", containerId: container.id };
  }
  let creationId: string;
  if (plan.kind === "carousel") {
    const children: string[] = [];
    for (const imageUrl of plan.imageUrls) {
      const child = await graph.post(`/${accountId}/media`, {
        image_url: imageUrl,
        is_carousel_item: "true",
      });
      children.push(child.id);
    }
    const parent = await graph.post(`/${accountId}/media`, {
      media_type: "CAROUSEL",
      caption: plan.caption,
      children: children.join(","),
    });
    creationId = parent.id;
  } else {
    const container = await graph.post(`/${accountId}/media`, {
      image_url: plan.imageUrl,
      caption: plan.caption,
    });
    creationId = container.id;
  }
  const published = await graph.post(`/${accountId}/media_publish`, { creation_id: creationId });
  return { status: "published", mediaId: published.id };
}

export type CheckResult = { status: "published"; mediaId: string } | { status: "processing" };

export async function checkReel(
  graph: Graph,
  accountId: string,
  containerId: string,
): Promise<CheckResult> {
  const state = await graph.get(`/${containerId}`, { fields: "status_code" });
  if (state.status_code === "ERROR") {
    throw new Error("Instagram gagal memproses video Reel ini.");
  }
  if (state.status_code !== "FINISHED") return { status: "processing" };
  const published = await graph.post(`/${accountId}/media_publish`, { creation_id: containerId });
  return { status: "published", mediaId: published.id };
}
