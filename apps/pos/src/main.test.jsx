import { describe, expect, it, vi } from "vitest";

const mockRender = vi.fn();
const mockCreateRoot = vi.fn(() => ({ render: mockRender }));
const mockInvoke = vi.fn(() => Promise.reject(new TypeError("Failed to fetch")));

vi.mock("react-dom/client", () => ({ createRoot: mockCreateRoot }));
vi.mock("@tanstack/react-query", () => ({
  QueryClientProvider: ({ children }) => children,
}));
vi.mock("@deera/shared/lib/queryClient", () => ({
  createAppQueryClient: vi.fn(() => ({})),
}));
vi.mock("@deera/shared/lib/supabase", () => ({
  supabase: { functions: { invoke: mockInvoke } },
}));
vi.mock("./styles/numeric-font.css", () => ({}));
vi.mock("@deera/shared/styles/index.css", () => ({}));
vi.mock("@deera/shared/styles/aurum-tokens.css", () => ({}));
vi.mock("@deera/shared/styles/aurum-components.css", () => ({}));
vi.mock("@deera/shared/styles/rounded.css", () => ({}));
vi.mock("./App", () => ({ default: () => null }));

if (!document.getElementById("root")) {
  const root = document.createElement("div");
  root.id = "root";
  document.body.appendChild(root);
}

const mainModule = await import("./main");

describe("main.tsx", () => {
  it("renders without error when root element exists", () => {
    expect(mainModule).toBeDefined();
    expect(mockCreateRoot).toHaveBeenCalledWith(
      document.getElementById("root"),
      expect.any(Object),
    );
  });

  it("memasang pelaporan error React di root", () => {
    const options = mockCreateRoot.mock.calls[0][1];
    expect(typeof options.onUncaughtError).toBe("function");
    expect(typeof options.onCaughtError).toBe("function");
    expect(mockRender).toHaveBeenCalledTimes(1);
  });

  it("melaporkan error halaman sebagai app pos tanpa error tambahan saat offline", async () => {
    Object.defineProperty(navigator, "onLine", { value: false, configurable: true });
    window.dispatchEvent(new ErrorEvent("error", { error: new Error("rusak"), message: "rusak" }));
    expect(mockInvoke).toHaveBeenCalledWith("app-errors", {
      body: { action: "report", input: expect.objectContaining({ app: "pos", message: "rusak" }) },
    });
    await Promise.resolve();
    await Promise.resolve();
    Object.defineProperty(navigator, "onLine", { value: true, configurable: true });
  });
});
