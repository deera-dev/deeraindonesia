export const FAL_TEXT_ROUTER = "openrouter/router";
export const TEXT_MODEL_DEFAULT = "anthropic/claude-sonnet-4.5";

export interface FalTextInput {
  prompt: string;
  systemPrompt?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface FalTextResult {
  output: string;
  costUsd: number | null;
  model: string;
}

export async function falText(
  input: FalTextInput,
  falKey: string | undefined,
  fetchFn: typeof fetch = fetch,
): Promise<FalTextResult> {
  if (!falKey) throw new Error("Kunci fal.ai belum diatur di server.");
  const model = input.model ?? TEXT_MODEL_DEFAULT;
  const res = await fetchFn(`https://fal.run/${FAL_TEXT_ROUTER}`, {
    method: "POST",
    headers: { Authorization: `Key ${falKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt: input.prompt,
      system_prompt: input.systemPrompt,
      model,
      temperature: input.temperature ?? 0.9,
      max_tokens: input.maxTokens ?? 800,
    }),
  });
  if (!res.ok) {
    throw new Error(`Text-gen gagal (${res.status}): ${(await res.text()).slice(0, 300)}`);
  }
  const data = (await res.json()) as { output?: string; error?: string; usage?: { cost?: number } };
  if (data.error) throw new Error(`Text-gen gagal: ${data.error}`);
  if (typeof data.output !== "string") throw new Error("Text-gen tidak mengembalikan teks.");
  return { output: data.output, costUsd: data.usage?.cost ?? null, model };
}
