import { vi } from "vitest";

/** Gives jsdom a window this many pixels wide, for layouts that only exist on a laptop or desktop. */
export function stubScreenWidth(width: number) {
  vi.stubGlobal("matchMedia", (query: string) => {
    const min = Number(/min-width:\s*(\d+)px/.exec(query)?.[1] ?? Number.POSITIVE_INFINITY);
    return { matches: width >= min, media: query, addEventListener() {}, removeEventListener() {} };
  });
}
