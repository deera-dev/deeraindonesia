import { beforeEach, describe, expect, it } from "vitest";
import { useConfirmStore } from "./store";

beforeEach(() => {
  useConfirmStore.setState({ request: null });
});

describe("useConfirmStore", () => {
  it("ask opens a request and answer(true) resolves true", async () => {
    const promise = useConfirmStore.getState().ask({ title: "Hapus?" });
    expect(useConfirmStore.getState().request?.title).toBe("Hapus?");
    useConfirmStore.getState().answer(true);
    await expect(promise).resolves.toBe(true);
    expect(useConfirmStore.getState().request).toBeNull();
  });

  it("answer(false) resolves false", async () => {
    const promise = useConfirmStore.getState().ask({ title: "Hapus?" });
    useConfirmStore.getState().answer(false);
    await expect(promise).resolves.toBe(false);
  });

  it("a new ask cancels the previous one", async () => {
    const first = useConfirmStore.getState().ask({ title: "Pertama" });
    const second = useConfirmStore.getState().ask({ title: "Kedua" });
    await expect(first).resolves.toBe(false);
    expect(useConfirmStore.getState().request?.title).toBe("Kedua");
    useConfirmStore.getState().answer(true);
    await expect(second).resolves.toBe(true);
  });

  it("answer without a request does nothing", () => {
    expect(() => useConfirmStore.getState().answer(true)).not.toThrow();
  });
});
