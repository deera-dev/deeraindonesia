import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NOW } from "./testData";

beforeEach(() => {
  vi.resetModules();
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["Date"], now: NOW });
});
afterEach(() => vi.useRealTimers());

const load = async () => (await import("./store")).useNgorderPackStore;

it("starts with three series and one sample, nothing picked yet", async () => {
  const store = await load();
  expect(store.getState()).toMatchObject({ size: { seri: 3, sample: 1 }, selected: null });
});

it("keeps today's picks after a reload, and only the amounts the day after", async () => {
  const first = await load();
  first.getState().setSize({ seri: 2, sample: 0 });
  first.getState().setSelected({ a: 1 });

  vi.resetModules();
  expect((await load()).getState()).toMatchObject({
    selected: { a: 1 },
    size: { seri: 2, sample: 0 },
  });

  vi.setSystemTime(new Date("2026-12-31T08:00:00"));
  vi.resetModules();
  expect((await load()).getState()).toMatchObject({
    selected: null,
    size: { seri: 2, sample: 0 },
  });
});
