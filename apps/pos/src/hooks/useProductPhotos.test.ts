import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "../lib/db";
import { useProductPhotos } from "./useProductPhotos";

beforeEach(async () => {
  await db.products.clear();
});

describe("useProductPhotos", () => {
  it("finds the photo by code, or the picture with all colors", async () => {
    await db.products.bulkPut([
      { kode: "D-01", image: "a.jpg", seri_warna: "b.jpg" },
      { kode: "D-02", image: null, seri_warna: "c.jpg" },
      { kode: "D-03", image: null },
    ]);
    const { result } = renderHook(() => useProductPhotos());
    await waitFor(() => expect(result.current("D-01")).toBe("a.jpg"));
    expect(result.current("D-02")).toBe("c.jpg");
    expect(result.current("D-03")).toBeNull();
    expect(result.current(undefined)).toBeNull();
  });

  it("picks up products that are saved later", async () => {
    const { result } = renderHook(() => useProductPhotos());
    expect(result.current("D-09")).toBeNull();
    await act(async () => {
      await db.products.put({ kode: "D-09", image: "late.jpg" });
    });
    await waitFor(() => expect(result.current("D-09")).toBe("late.jpg"));
  });
});
