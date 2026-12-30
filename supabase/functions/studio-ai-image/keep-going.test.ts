import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  ACCEPT_AGE_MS,
  acceptsHandOff,
  HAND_OFF_AGE_MS,
  keepGoing,
  LAST_STEP_AGE_MS,
  MAX_HAND_OFFS,
  parseContinueRequest,
  TICK_MS,
} from "./keep-going.ts";

function worker(steps: () => Promise<boolean>, handOff: () => Promise<boolean>, bornAt = 0) {
  let now = bornAt;
  return {
    advance: vi.fn(steps),
    handOff: vi.fn(handOff),
    workerAge: () => now,
    sleep: vi.fn(async (ms: number) => {
      now += ms;
    }),
  };
}

describe("keepGoing", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("steps until the set is finished", async () => {
    let step = 0;
    const deps = worker(
      async () => ++step === 3,
      async () => true,
    );
    expect(await keepGoing(deps)).toBe("finished");
    expect(deps.advance).toHaveBeenCalledTimes(3);
    expect(deps.handOff).not.toHaveBeenCalled();
  });

  it("hands the set to a fresh worker before this one is stopped", async () => {
    const deps = worker(
      async () => false,
      async () => true,
    );
    expect(await keepGoing(deps)).toBe("handed-off");
    expect(deps.workerAge()).toBeGreaterThanOrEqual(HAND_OFF_AGE_MS);
    expect(deps.workerAge()).toBeLessThan(LAST_STEP_AGE_MS);
  });

  it("keeps asking while nobody takes over, but starts no step it might not finish", async () => {
    const ages: number[] = [];
    const deps = worker(
      async () => {
        ages.push(deps.workerAge());
        return false;
      },
      async () => false,
    );
    expect(await keepGoing(deps)).toBe("stopped");
    expect(deps.handOff.mock.calls.length).toBeGreaterThan(1);
    expect(Math.max(...ages)).toBeLessThan(LAST_STEP_AGE_MS);
  });

  it("still hands over when the first worker takes long to be replaced", async () => {
    const deps = worker(
      async () => false,
      async () => deps.workerAge() >= 200_000,
    );
    expect(await keepGoing(deps)).toBe("handed-off");
  });

  it("survives one failed step, and gives up after several in a row", async () => {
    let step = 0;
    const once = worker(
      async () => {
        step += 1;
        if (step === 1) throw new Error("offline");
        return true;
      },
      async () => true,
    );
    expect(await keepGoing(once)).toBe("finished");

    const always = worker(
      async () => {
        throw new Error("JWT expired");
      },
      async () => true,
    );
    expect(await keepGoing(always)).toBe("failing");
    expect(always.workerAge()).toBeLessThan(TICK_MS * 6);
  });
});

describe("hand off", () => {
  it("is only taken by a young worker, and not without end", () => {
    expect(acceptsHandOff(1_000, 1)).toBe(true);
    expect(acceptsHandOff(ACCEPT_AGE_MS + 1, 1)).toBe(false);
    expect(acceptsHandOff(1_000, MAX_HAND_OFFS + 1)).toBe(false);
    expect(HAND_OFF_AGE_MS).toBeGreaterThan(ACCEPT_AGE_MS);
  });

  it("refuses a request without a count", () => {
    const request = parseContinueRequest({ setId: "s" });
    expect(request.setId).toBe("s");
    expect(acceptsHandOff(0, request.handOffs)).toBe(false);
    expect(parseContinueRequest({ setId: "s", handOffs: 2 }).handOffs).toBe(2);
  });
});
