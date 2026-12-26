import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/hooks/useAppVersion", () => ({
  useAppVersion: () => ({ updateAvailable: false }),
}));
vi.mock("./App", () => ({ default: () => null }));
vi.mock("@deera/shared/lib/queryClient", () => ({
  createAppQueryClient: () => ({
    getQueryCache: () => ({ subscribe: vi.fn(), clear: vi.fn() }),
    getMutationCache: () => ({ subscribe: vi.fn() }),
    mount: vi.fn(),
    unmount: vi.fn(),
    clear: vi.fn(),
    defaultOptions: {},
    setDefaultOptions: vi.fn(),
  }),
}));
vi.mock("@deera/shared/styles/index.css", () => ({}));
vi.mock("@deera/shared/styles/rounded.css", () => ({}));
vi.mock("@deera/shared/styles/aurum-tokens.css", () => ({}));
vi.mock("@deera/shared/styles/aurum-components.css", () => ({}));
const mockRender = vi.fn();
const mockCreateRoot = vi.fn(() => ({ render: mockRender }));
vi.mock("react-dom/client", () => ({ createRoot: mockCreateRoot }));
const mockInstall = vi.fn();
const mockRootOptions = { onUncaughtError: vi.fn() };
vi.mock("@deera/shared/lib/errorReporting", () => ({
  installErrorReporting: mockInstall,
  reactRootErrorOptions: mockRootOptions,
}));

function applyUppercase(el) {
  if (!(el instanceof HTMLInputElement) || el.type !== "text") return;
  const upper = el.value.toUpperCase();
  if (upper === el.value) return;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, upper);
  try {
    el.setSelectionRange(0, 0);
  } catch (_) {}
}

describe("auto-uppercase listener logic", () => {
  let input;
  beforeEach(() => {
    input = document.createElement("input");
    input.type = "text";
    document.body.appendChild(input);
  });
  afterEach(() => {
    document.body.removeChild(input);
  });

  it("uppercases lowercase value", () => {
    input.value = "hello";
    applyUppercase(input);
    expect(input.value).toBe("HELLO");
  });

  it("does nothing when already uppercase", () => {
    input.value = "HELLO";
    const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    const spy = vi.spyOn(descriptor as never, "set");
    applyUppercase(input);
    expect(spy).not.toHaveBeenCalled();
    (spy as any).mockRestore();
  });

  it("does nothing for non-text input", () => {
    const numInput = document.createElement("input");
    numInput.type = "number";
    numInput.value = "42";
    applyUppercase(numInput);
    expect(numInput.value).toBe("42");
  });

  it("does nothing for non-input element", () => {
    const div = document.createElement("div");
    expect(() => applyUppercase(div)).not.toThrow();
  });

  it("handles mixed case", () => {
    input.value = "hElLo";
    applyUppercase(input);
    expect(input.value).toBe("HELLO");
  });

  it("handles empty string without error", () => {
    input.value = "";
    expect(() => applyUppercase(input)).not.toThrow();
    expect(input.value).toBe("");
  });
});

describe("main.jsx bootstrap", () => {
  it("renders without error when root element exists", async () => {
    const div = document.createElement("div");
    div.id = "root";
    document.body.appendChild(div);
    await expect(import("./main")).resolves.toBeDefined();
    document.body.removeChild(div);
  });
});

describe("main bootstrap", () => {
  it("installs admin error reporting and passes its root options to createRoot", async () => {
    const root = document.createElement("div");
    root.id = "root";
    document.body.appendChild(root);
    await import("./main");
    expect(mockInstall).toHaveBeenCalledWith("admin");
    expect(mockCreateRoot).toHaveBeenCalledWith(root, mockRootOptions);
    expect(mockRender).toHaveBeenCalled();
  });
});
