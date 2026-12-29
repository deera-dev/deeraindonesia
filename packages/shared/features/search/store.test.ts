import { beforeEach, describe, expect, it } from "vitest";
import { useRecentStore } from "./store";

const item = (n: number) => ({ title: `Halaman ${n}`, target: { page: `/${n}` } });
const titles = () => useRecentStore.getState().items.map((i) => i.title);

beforeEach(() => useRecentStore.setState({ owner: null, items: [] }));

describe("useRecentStore", () => {
  it("keeps the newest first without repeats", () => {
    const { add } = useRecentStore.getState();
    add("u1", item(1));
    add("u1", item(2));
    add("u1", item(1));
    expect(titles()).toEqual(["Halaman 1", "Halaman 2"]);
  });

  it("keeps at most six", () => {
    for (let n = 1; n <= 8; n++) useRecentStore.getState().add("u1", item(n));
    expect(titles()).toHaveLength(6);
    expect(titles()[0]).toBe("Halaman 8");
  });

  it("never shows one account's items to the next account", () => {
    useRecentStore.getState().add("u1", item(1));
    useRecentStore.getState().add("u2", item(2));
    expect(titles()).toEqual(["Halaman 2"]);
  });

  it("clears the list", () => {
    useRecentStore.getState().add("u1", item(1));
    useRecentStore.getState().clear();
    expect(titles()).toEqual([]);
  });
});
