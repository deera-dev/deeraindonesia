import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useLaporanSubTab } from "./hooks";
import { useLaporanSubTabStore } from "./store";

describe("useLaporanSubTab", () => {
  it("remembers the chosen tab", () => {
    useLaporanSubTabStore.setState({ subTab: "ringkasan" });
    const { result } = renderHook(() => useLaporanSubTab());
    expect(result.current.subTab).toBe("ringkasan");
    act(() => result.current.setSubTab("stok"));
    expect(result.current.subTab).toBe("stok");
  });
});
