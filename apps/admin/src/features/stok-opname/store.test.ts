import { beforeEach, describe, expect, it } from "vitest";
import { useStokOpnameSessionStore } from "./store";

beforeEach(() => {
  useStokOpnameSessionStore.setState({ loc: null, guideDismissed: false });
  localStorage.clear();
});

describe("useStokOpnameSessionStore", () => {
  it("setLoc mengubah lokasi", () => {
    useStokOpnameSessionStore.getState().setLoc("cideng");
    expect(useStokOpnameSessionStore.getState().loc).toBe("cideng");
  });

  it("dismissGuide", () => {
    useStokOpnameSessionStore.getState().dismissGuide();
    expect(useStokOpnameSessionStore.getState().guideDismissed).toBe(true);
  });

  it("dipersist dengan key stok_opname_session_v1", () => {
    useStokOpnameSessionStore.getState().setLoc("tegalgubug");
    const raw = JSON.parse(localStorage.getItem("stok_opname_session_v1") ?? "null");
    expect(raw.state.loc).toBe("tegalgubug");
  });
});
