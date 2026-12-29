import { describe, expect, it } from "vitest";
import { el } from "./vdom.ts";

describe("el", () => {
  it("drops empty children and unwraps a single child", () => {
    expect(el("div", {})).toEqual({ type: "div", props: {} });
    expect(el("span", { style: { color: "red" } }, "hi", null, false)).toEqual({
      type: "span",
      props: { style: { color: "red" }, children: "hi" },
    });
    expect(el("div", {}, "a", "b").props.children).toEqual(["a", "b"]);
  });
});
