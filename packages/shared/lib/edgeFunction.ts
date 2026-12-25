import type { z } from "zod";
import { supabase } from "./supabase";

async function messageFromHttpError(error: unknown): Promise<string | null> {
  const context = (error as { context?: unknown } | null)?.context;
  if (!(context instanceof Response)) return null;
  try {
    const body = (await context.clone().json()) as { error?: unknown };
    return typeof body?.error === "string" && body.error ? body.error : null;
  } catch {
    return null;
  }
}

export async function invokeEdgeFunction<T = unknown>(
  name: string,
  action: string,
  input?: unknown,
  schema?: z.ZodType<T>,
): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body: { action, input } });
  if (error) {
    const message = await messageFromHttpError(error);
    if (message) throw new Error(message);
    throw error;
  }
  const body = data as { data?: unknown; error?: unknown } | null;
  if (typeof body?.error === "string" && body.error) throw new Error(body.error);
  return schema ? schema.parse(body?.data) : (body?.data as T);
}
