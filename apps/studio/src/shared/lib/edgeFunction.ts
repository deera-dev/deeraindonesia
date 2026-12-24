import { supabase } from "@deera/shared/lib/supabase";
import { z } from "zod";

export const okResponseSchema = z.object({ ok: z.literal(true) });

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
  if (error) throw new Error((await functionErrorMessage(error)) ?? fallbackError);
  const parsed = schema.safeParse(data?.data);
  if (!parsed.success) throw new Error(fallbackError);
  return parsed.data;
}
