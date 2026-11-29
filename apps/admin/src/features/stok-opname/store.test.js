import { describe, it, expect, beforeEach } from "vitest";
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

  it("dismissGuide / showGuide", () => {
    useStokOpnameSessionStore.getState().dismissGuide();
    expect(useStokOpnameSessionStore.getState().guideDismissed).toBe(true);
    useStokOpnameSessionStore.getState().showGuide();
    expect(useStokOpnameSessionStore.getState().guideDismissed).toBe(false);
  });

  it("dipersist dengan key stok_opname_session_v1", () => {
    useStokOpnameSessionStore.getState().setLoc("tegalgubug");
    const raw = JSON.parse(localStorage.getItem("stok_opname_session_v1"));
    expect(raw.state.loc).toBe("tegalgubug");
  });
});
