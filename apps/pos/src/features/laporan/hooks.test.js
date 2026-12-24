import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useLaporanSubTab } from "./hooks";
import { useLaporanSubTabStore } from "./store";

describe("useLaporanSubTab", () => {
  it("bisa diganti dan meta ikut berubah", () => {
    useLaporanSubTabStore.setState({ subTab: "ringkasan" });
    const { result } = renderHook(() => useLaporanSubTab());
    expect(result.current.subTab).toBe("ringkasan");
    expect(result.current.meta.label).toBe("Ringkasan");
    act(() => result.current.setSubTab("stok"));
    expect(result.current.meta.label).toBe("Stok");
  });
});
