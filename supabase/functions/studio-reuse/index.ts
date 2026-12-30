/**
 * studio-reuse: one code uses the finished photos of another code (same model, other size).
 * Nothing here calls fal, so it costs nothing. Runs with the caller's own login, like studio-publish.
 */
import { createClient, type SupabaseClient } from "jsr:@supabase/supabase-js@2";
import { createActionHandler } from "../_shared/actions.ts";
import { type CloudinaryConfig, storeGeneratedImage } from "../studio-ai-image/storage.ts";
import { fetchAsset, loadFonts, type TemplateFont, toBase64 } from "../studio-template/assets.ts";
import { COLLAGE_WIDTH } from "../studio-template/collage.ts";
import { sizedForTemplate } from "../studio-template/images.ts";
import { renderPng } from "../studio-template/render.ts";
import { copy } from "./copy.ts";
import { print } from "./print.ts";
import { sources, targets } from "./sources.ts";

let fontsCache: Promise<TemplateFont[]> | null = null;

function getClient(req: Request): SupabaseClient {
  return createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
}

function cloudinaryConfig(): CloudinaryConfig | null {
  const cloudName = Deno.env.get("CLOUDINARY_CLOUD_NAME");
  const apiKey = Deno.env.get("CLOUDINARY_API_KEY");
  const apiSecret = Deno.env.get("CLOUDINARY_API_SECRET");
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null;
}

function fonts(): Promise<TemplateFont[]> {
  if (!fontsCache) {
    fontsCache = loadFonts(fetchAsset()).catch((err) => {
      fontsCache = null;
      throw err;
    });
  }
  return fontsCache;
}

type Action = (db: SupabaseClient, input: unknown) => Promise<unknown>;

const signedIn =
  (run: Action) =>
  async (input: unknown, { supabase }: { supabase: SupabaseClient }) => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) throw new Error("Sesi login sudah habis. Silakan login ulang.");
    return run(supabase, input);
  };

Deno.serve(
  createActionHandler(
    {
      sources: signedIn(sources),
      targets: signedIn(targets),
      copy: signedIn((db, input) => copy(db, input, cloudinaryConfig())),
      print: signedIn((db, input) =>
        print(db, input, {
          store: (dataUri, setId, id) =>
            storeGeneratedImage(dataUri, setId, id, cloudinaryConfig()),
          render: async (node, height) =>
            `data:image/png;base64,${toBase64(await renderPng(node, COLLAGE_WIDTH, height, await fonts()))}`,
          sized: (url) => sizedForTemplate(url, COLLAGE_WIDTH),
        }),
      ),
    },
    getClient,
  ),
);
