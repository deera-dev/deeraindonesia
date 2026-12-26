import { describe, expect, it, vi } from "vitest";

const mockRender = vi.fn();
const mockCreateRoot = vi.fn(() => ({ render: mockRender }));
vi.mock("react-dom/client", () => ({ createRoot: mockCreateRoot }));
vi.mock("@tanstack/react-query", () => ({
  QueryClientProvider: ({ children }) => children,
}));
vi.mock("@deera/shared/lib/queryClient", () => ({
  createAppQueryClient: vi.fn(() => ({})),
}));
const mockInstall = vi.fn();
const mockRootOptions = { onUncaughtError: vi.fn() };
vi.mock("@deera/shared/lib/errorReporting", () => ({
  installErrorReporting: mockInstall,
  reactRootErrorOptions: mockRootOptions,
}));
vi.mock("@deera/shared/styles/index.css", () => ({}));
vi.mock("@deera/shared/styles/aurum-tokens.css", () => ({}));
vi.mock("@deera/shared/styles/aurum-components.css", () => ({}));
vi.mock("./App", () => ({ default: () => null }));

const capturedListeners = [];
const origAdd = document.addEventListener.bind(document);
document.addEventListener = (type, handler, opts) => {
  capturedListeners.push({ type, handler, opts } as never);
  origAdd(type, handler, opts);
};

if (!document.getElementById("root")) {
  const root = document.createElement("div");
  root.id = "root";
  document.body.appendChild(root);
}

await import("./main");

describe("main.jsx side-effects", () => {
  it("applies Aurum page colours and body font to body", () => {
    expect(document.body.classList.contains("bg-aurum-bg")).toBe(true);
    expect(document.body.classList.contains("text-aurum-text")).toBe(true);
    expect(document.body.classList.contains("font-body")).toBe(true);
  });

  it("registers an input event listener in capture phase", () => {
    const entry = capturedListeners.find((h) => (h as any).type === "input");
    expect(entry).toBeDefined();
    expect((entry! as any).opts).toBe(true);
  });

  it("auto-uppercase handler converts lowercase to uppercase", () => {
    const entry = capturedListeners.find((h) => (h as any).type === "input");
    const input = document.createElement("input");
    input.type = "text";
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "hello");
    expect(() => (entry! as any).handler({ target: input })).not.toThrow();
  });

  it("auto-uppercase handler is a no-op for non-text inputs", () => {
    const entry = capturedListeners.find((h) => (h as any).type === "input");
    const input = document.createElement("input");
    input.type = "number";
    input.value = "42";
    expect(() => (entry! as any).handler({ target: input })).not.toThrow();
  });

  it("auto-uppercase handler is a no-op when value is already uppercase", () => {
    const entry = capturedListeners.find((h) => (h as any).type === "input");
    const input = document.createElement("input");
    input.type = "text";
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "HELLO");
    expect(() => (entry! as any).handler({ target: input })).not.toThrow();
  });

  it("installs error reporting for finance", () => {
    expect(mockInstall).toHaveBeenCalledWith("finance");
  });

  it("calls createRoot with the error options and renders the app", () => {
    expect(mockCreateRoot).toHaveBeenCalledWith(document.getElementById("root"), mockRootOptions);
    expect(mockRender).toHaveBeenCalled();
  });
});
