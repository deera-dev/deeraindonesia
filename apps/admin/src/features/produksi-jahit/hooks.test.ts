import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../test/utils";

vi.mock("./queries", () => ({
  useJahitCardsQuery: vi.fn(),
  useDoneJahitCardsQuery: vi.fn(),
  useKaryawanJahitQuery: vi.fn(),
  useLookupJahitCardMutation: vi.fn(),
  useReceiveCardMutation: vi.fn(),
  useUnassignCardMutation: vi.fn(),
  useMarkCardDoneMutation: vi.fn(),
  useMarkCardsDoneMutation: vi.fn(),
}));

import {
  useDoneJahitCards,
  useJahitCards,
  useKaryawanJahit,
  useLookupJahitCard,
  useMarkCardDone,
  useMarkCardsDone,
  useReceiveCard,
  useUnassignCard,
} from "./hooks";
import {
  useDoneJahitCardsQuery,
  useJahitCardsQuery,
  useKaryawanJahitQuery,
  useLookupJahitCardMutation,
  useMarkCardDoneMutation,
  useMarkCardsDoneMutation,
  useReceiveCardMutation,
  useUnassignCardMutation,
} from "./queries";

const wrapper = createWrapper();
const mockMutate = vi.fn().mockResolvedValue(undefined);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useJahitCardsQuery).mockReturnValue({
    data: [{ id: "c1" } as never],
    isLoading: false,
  } as never);
  vi.mocked(useDoneJahitCardsQuery).mockReturnValue({
    data: [{ id: "c-done" } as never],
    isLoading: false,
  } as never);
  vi.mocked(useKaryawanJahitQuery).mockReturnValue({
    data: [{ id: "k1", nama: "Budi" }],
    isLoading: false,
  } as never);
  vi.mocked(useLookupJahitCardMutation).mockReturnValue({
    mutateAsync: mockMutate,
    isPending: false,
  } as never);
  vi.mocked(useReceiveCardMutation).mockReturnValue({
    mutateAsync: mockMutate,
    isPending: false,
  } as never);
  vi.mocked(useUnassignCardMutation).mockReturnValue({ mutateAsync: mockMutate } as never);
  vi.mocked(useMarkCardDoneMutation).mockReturnValue({ mutateAsync: mockMutate } as never);
  vi.mocked(useMarkCardsDoneMutation).mockReturnValue({
    mutateAsync: mockMutate,
    isPending: false,
  } as never);
});

describe("useJahitCards", () => {
  it("returns cards & loading state, fallback [] saat data undefined", () => {
    const { result } = renderHook(() => useJahitCards(), { wrapper });
    expect(result.current.cards).toEqual([{ id: "c1" }]);
    expect(result.current.loading).toBe(false);

    vi.mocked(useJahitCardsQuery).mockReturnValue({ data: undefined, isLoading: true } as never);
    const { result: r2 } = renderHook(() => useJahitCards(), { wrapper });
    expect(r2.current.cards).toEqual([]);
    expect(r2.current.loading).toBe(true);
  });
});

describe("useKaryawanJahit", () => {
  it("returns karyawanList & loading state", () => {
    const { result } = renderHook(() => useKaryawanJahit(), { wrapper });
    expect(result.current.karyawanList).toEqual([{ id: "k1", nama: "Budi" }]);
    expect(result.current.loading).toBe(false);
  });
});

describe("useLookupJahitCard", () => {
  it("expose lookup() dan looking flag", async () => {
    const { result } = renderHook(() => useLookupJahitCard(), { wrapper });
    expect(result.current.looking).toBe(false);
    await result.current.lookup("c1");
    expect(mockMutate).toHaveBeenCalledWith("c1");
  });
});

describe("useReceiveCard", () => {
  it("expose receive() dan receiving flag", async () => {
    const { result } = renderHook(() => useReceiveCard(), { wrapper });
    expect(result.current.receiving).toBe(false);
    await result.current.receive({ cardId: "c1", karyawanId: "k1", qty: 5 } as never);
    expect(mockMutate).toHaveBeenCalledWith({ cardId: "c1", karyawanId: "k1", qty: 5 });
  });
});

describe("useUnassignCard", () => {
  it("meneruskan params ke mutateAsync", async () => {
    const { result } = renderHook(() => useUnassignCard(), { wrapper });
    await result.current({ cardId: "c1" } as never);
    expect(mockMutate).toHaveBeenCalledWith({ cardId: "c1" });
  });
});

describe("useDoneJahitCards", () => {
  it("returns cards & loading state, fallback [] saat data undefined", () => {
    const { result } = renderHook(() => useDoneJahitCards({}, true), { wrapper });
    expect(result.current.cards).toEqual([{ id: "c-done" }]);
    expect(result.current.loading).toBe(false);

    vi.mocked(useDoneJahitCardsQuery).mockReturnValue({
      data: undefined,
      isLoading: true,
    } as never);
    const { result: r2 } = renderHook(() => useDoneJahitCards({}, true), { wrapper });
    expect(r2.current.cards).toEqual([]);
    expect(r2.current.loading).toBe(true);
  });
});

describe("useMarkCardDone", () => {
  it("meneruskan params ke mutateAsync", async () => {
    const { result } = renderHook(() => useMarkCardDone(), { wrapper });
    await result.current({ cardId: "c1" } as never);
    expect(mockMutate).toHaveBeenCalledWith({ cardId: "c1" });
  });
});

describe("useMarkCardsDone", () => {
  it("meneruskan params ke mutateAsync + expose marking", async () => {
    const { result } = renderHook(() => useMarkCardsDone(), { wrapper });
    await result.current.markCardsDone({ cardIds: ["c1", "c2"] } as never);
    expect(mockMutate).toHaveBeenCalledWith({ cardIds: ["c1", "c2"] });
    expect(result.current.marking).toBe(false);
  });
});
