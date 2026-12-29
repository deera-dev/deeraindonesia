import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { holdPadInset, installKeyboardInset } from "./keyboardInset";

class FakeViewport extends EventTarget {
  height = 800;
  width = 375;
  offsetTop = 0;
  scale = 1;
}

const html = document.documentElement;
let vv: FakeViewport;
let uninstall: () => void;

beforeEach(() => {
  vi.useFakeTimers();
  vv = new FakeViewport();
  vi.stubGlobal("visualViewport", vv);
  Object.defineProperty(html, "clientHeight", { value: 800, configurable: true });
  document.body.innerHTML = '<input id="nama" /><input id="qty" inputmode="none" />';
  uninstall = installKeyboardInset();
});
afterEach(() => {
  uninstall();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  delete html.dataset.keyboard;
  html.style.removeProperty("--aurum-kb-h");
});

function setHeight(height: number) {
  vv.height = height;
  vv.dispatchEvent(new Event("resize"));
}

describe("installKeyboardInset", () => {
  it("reports the part Safari's keyboard covers, and clears it after", () => {
    document.getElementById("nama")?.focus();
    setHeight(460);
    expect(html.dataset.keyboard).toBe("text");
    expect(html.style.getPropertyValue("--aurum-kb-h")).toBe("340px");
    setHeight(800);
    expect(html.dataset.keyboard).toBeUndefined();
    expect(html.style.getPropertyValue("--aurum-kb-h")).toBe("");
  });

  it("reports no covered part when the browser shrinks the page", () => {
    document.getElementById("nama")?.focus();
    Object.defineProperty(html, "clientHeight", { value: 460, configurable: true });
    setHeight(460);
    expect(html.dataset.keyboard).toBe("text");
    expect(html.style.getPropertyValue("--aurum-kb-h")).toBe("0px");
  });

  it("ignores a hidden address bar, zoom and fields without a phone keyboard", () => {
    document.getElementById("nama")?.focus();
    setHeight(740);
    expect(html.dataset.keyboard).toBeUndefined();
    vv.scale = 2;
    setHeight(400);
    expect(html.dataset.keyboard).toBeUndefined();
    vv.scale = 1;
    document.getElementById("qty")?.focus();
    setHeight(400);
    expect(html.dataset.keyboard).toBeUndefined();
  });
});

describe("holdPadInset", () => {
  it("stays on while moving between two fields", () => {
    const first = holdPadInset();
    expect(html.dataset.keyboard).toBe("pad");
    first();
    const second = holdPadInset();
    vi.runAllTimers();
    expect(html.dataset.keyboard).toBe("pad");
    second();
    vi.runAllTimers();
    expect(html.dataset.keyboard).toBeUndefined();
  });
});
