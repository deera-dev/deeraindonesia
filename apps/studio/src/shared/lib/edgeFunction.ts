import { errorHint } from "@deera/shared/lib/friendlyError";
import { supabase } from "@deera/shared/lib/supabase";
import { z } from "zod";

export const okResponseSchema = z.object({ ok: z.literal(true) });

const TECHNICAL_ERROR =
  /permission denied|jwt|duplicate key|violates|does not exist|syntax error|failed to fetch|fetch failed|network|load failed|unknown action|missing `action`|internal error|invalid json|method not allowed|edge function|non-2xx/i;
const GENERIC_HINT = "Coba lagi. Kalau masih gagal, hubungi admin.";

export function serverErrorMessage(raw: string | null, fallback: string): string {
  if (!raw?.trim()) return fallback;
  if (!TECHNICAL_ERROR.test(raw)) return raw;
  const hint = errorHint({ message: raw });
  return hint === GENERIC_HINT ? fallback : hint;
}

async function functionErrorMessage(error: unknown): Promise<string | null> {
  const context = (error as { context?: unknown } | null)?.context;
  if (!(context instanceof Response)) return null;
  try {
    const body = (await context.json()) as { error?: unknown };
    return typeof body.error === "string" ? body.error : null;
  } catch {
    return null;
  }
}

export async function invokeAction<T>(
  name: string,
  action: string,
  input: unknown,
  schema: z.ZodType<T>,
  fallbackError: string,
): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body: { action, input } });
  if (error) throw new Error(serverErrorMessage(await functionErrorMessage(error), fallbackError));
  const parsed = schema.safeParse(data?.data);
  if (!parsed.success) throw new Error(fallbackError);
  return parsed.data;
}
