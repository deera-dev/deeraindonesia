import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useSelection } from "./useSelection";

describe("useSelection", () => {
  it("toggles one id and clears", () => {
    const { result } = renderHook(() => useSelection());
    act(() => result.current.toggle("a"));
    expect(result.current.has("a")).toBe(true);
    act(() => result.current.toggle("a"));
    expect(result.current.count).toBe(0);
    act(() => result.current.set(["a", "b"]));
    act(() => result.current.clear());
    expect(result.current.ids).toEqual([]);
  });

  it("selects all, then clears only those ids", () => {
    const { result } = renderHook(() => useSelection(["a", "z"]));
    act(() => result.current.toggleAll(["a", "b"]));
    expect(result.current.ids).toEqual(["a", "z", "b"]);
    act(() => result.current.toggleAll(["a", "b"]));
    expect(result.current.ids).toEqual(["z"]);
  });
});
