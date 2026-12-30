/**
 * Keeps a set moving on the server after the request is answered, so it finishes with the page
 * closed. Supabase stops a worker after 150 seconds on the free plan and 400 on a paid one, and
 * photos can take longer, so an ageing worker hands the set to a fresh one. If that fails, an open
 * page still moves it on.
 */
export const TICK_MS = 8_000;
/** From this age a worker tries to hand its set over. */
export const HAND_OFF_AGE_MS = 90_000;
/** Past this age a step could be cut off halfway, between paying for a photo and saving it. */
export const LAST_STEP_AGE_MS = 125_000;
/** On a paid plan a fresh worker may only come after 200 seconds, so it keeps asking until here. */
export const GIVE_UP_AGE_MS = 390_000;
/** Only a young worker takes a set over, or the same old worker would hand it to itself. */
export const ACCEPT_AGE_MS = 45_000;
export const MAX_HAND_OFFS = 45;
const MAX_FAILURES = 5;

export interface KeepGoingDeps {
  /** Moves the set one step. True when nothing is left to do. */
  advance: () => Promise<boolean>;
  /** True when another worker took the set over. */
  handOff: () => Promise<boolean>;
  workerAge: () => number;
  sleep: (ms: number) => Promise<void>;
}

export type KeepGoingEnd = "finished" | "handed-off" | "stopped" | "failing";

export async function keepGoing(deps: KeepGoingDeps): Promise<KeepGoingEnd> {
  let failures = 0;
  while (deps.workerAge() < GIVE_UP_AGE_MS) {
    if (deps.workerAge() < LAST_STEP_AGE_MS) {
      try {
        if (await deps.advance()) return "finished";
        failures = 0;
      } catch (err) {
        failures += 1;
        console.error("[studio-ai-image] background step failed:", (err as Error).message);
        if (failures >= MAX_FAILURES) return "failing";
      }
    }
    if (deps.workerAge() >= HAND_OFF_AGE_MS && (await deps.handOff())) return "handed-off";
    await deps.sleep(TICK_MS);
  }
  return "stopped";
}

export function acceptsHandOff(workerAge: number, handOffs: number): boolean {
  return workerAge <= ACCEPT_AGE_MS && handOffs <= MAX_HAND_OFFS;
}

export interface ContinueRequest {
  setId: unknown;
  handOffs: number;
}

export function parseContinueRequest(raw: unknown): ContinueRequest {
  const body = (raw ?? {}) as Record<string, unknown>;
  const handOffs = Number.isInteger(body.handOffs) ? (body.handOffs as number) : MAX_HAND_OFFS + 1;
  return { setId: body.setId, handOffs };
}
