import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("./features/auth", () => ({ LoginPage: () => <div data-testid="login-page" /> }));
vi.mock("./features/dashboard", () => ({
  DashboardPage: () => <div data-testid="dashboard-page" />,
}));
vi.mock("./features/models", () => ({ ModelsPage: () => <div data-testid="models-page" /> }));
vi.mock("./features/presets", () => ({ PresetsPage: () => <div data-testid="presets-page" /> }));
vi.mock("./features/history", () => ({
  HistoryPage: () => <div data-testid="history-page" />,
  GenerationSetPage: ({ setId }) => <div data-testid="set-page">{setId}</div>,
}));
vi.mock("./features/generate", () => ({
  GeneratePage: ({ setId, productKode }) => (
    <div data-testid="generate-page">{`${setId ?? "baru"} ${productKode ?? "tanpa produk"}`}</div>
  ),
}));
vi.mock("./features/freeform", () => ({
  FreeformPage: () => <div data-testid="freeform-page" />,
}));
vi.mock("./features/content", () => ({
  ContentPage: ({ productKode }) => <div data-testid="content-page">{productKode}</div>,
}));
vi.mock("./shared/components/ProtectedRoute", () => ({
  default: ({ children }) => <>{children}</>,
}));
vi.mock("./shared/components/ToastContainer", () => ({ default: () => null }));

import App from "./App";
import { router } from "./router";

async function renderAt(path) {
  render(<App />);
  await router.navigate({ to: path });
}

afterEach(async () => {
  await router.navigate({ to: "/" });
});

describe("Studio routing (halaman dimuat terpisah)", () => {
  it.each([
    ["/", "dashboard-page"],
    ["/login", "login-page"],
    ["/models", "models-page"],
    ["/presets", "presets-page"],
    ["/hasil-foto", "history-page"],
    ["/generate-bebas", "freeform-page"],
    ["/content", "content-page"],
  ])("membuka %s", async (path, testId) => {
    await renderAt(path);
    expect(await screen.findByTestId(testId)).toBeInTheDocument();
  });

  it("meneruskan setId ke halaman detail hasil foto", async () => {
    await renderAt("/hasil-foto/abc");
    expect(await screen.findByTestId("set-page")).toHaveTextContent("abc");
  });

  it("meneruskan set dari URL ke halaman Generate", async () => {
    await renderAt("/generate?set=s1");
    expect(await screen.findByTestId("generate-page")).toHaveTextContent("s1");
  });

  it("meneruskan kode produk dari URL ke Generate dan Konten", async () => {
    await renderAt("/generate?produk=D-118-RTW");
    expect(await screen.findByTestId("generate-page")).toHaveTextContent("baru D-118-RTW");
    await router.navigate({ to: "/content", search: { produk: "D-118-RTW" } });
    expect(await screen.findByTestId("content-page")).toHaveTextContent("D-118-RTW");
  });

  it("mengarahkan /history lama ke /hasil-foto", async () => {
    await renderAt("/history");
    expect(await screen.findByTestId("history-page")).toBeInTheDocument();
  });
});
