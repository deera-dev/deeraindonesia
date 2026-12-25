import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useConfirm, useConfirmRequest } from "./hooks";
import { useConfirmStore } from "./store";

beforeEach(() => {
  useConfirmStore.setState({ request: null });
});

describe("confirm hooks", () => {
  it("useConfirm returns ask, useConfirmRequest sees the request", async () => {
    const { result: ask } = renderHook(() => useConfirm());
    const { result: req } = renderHook(() => useConfirmRequest());
    let promise;
    act(() => {
      promise = ask.current({ title: "Yakin?" });
    });
    expect(req.current.request?.title).toBe("Yakin?");
    act(() => req.current.answer(true));
    await expect(promise).resolves.toBe(true);
  });
});
