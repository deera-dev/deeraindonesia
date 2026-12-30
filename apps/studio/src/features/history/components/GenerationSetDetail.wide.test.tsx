import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
}));
vi.mock("../hooks", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useProductPhotos: () => ({ photos: [], loading: false }),
}));
vi.mock("./usePublishFlow", () => ({
  usePublishFlow: () => ({ run: vi.fn(), publishing: false }),
}));
vi.mock("./SetPhotos", () => ({ SetPhotos: () => null }));
vi.mock("./AddSeriPanel", () => ({ AddSeriPanel: () => null }));
vi.mock("../../reuse", () => ({
  ReuseForOtherCode: ({ setId }: { setId: string }) => <div data-testid="reuse">{setId}</div>,
}));

import { GenerationSetDetail } from "./GenerationSetDetail";

const set = (patch = {}) => ({
  id: "s1",
  product_kode: "D-01",
  sampel_nomor: null,
  status: "completed",
  total_cost: 0,
  video_cost: null,
  published_at: null,
  created_at: "2026-01-01T00:00:00Z",
  ai_generations: [
    { id: "g1", image_role: "utama", status: "completed", created_at: "2026-01-01T00:00:00Z" },
  ],
  ...patch,
});

afterEach(() => vi.unstubAllGlobals());

describe.each([390, 1440])("GenerationSetDetail at %i px", (width) => {
  it("offers its photos to another code once, and only when they are finished", () => {
    stubScreenWidth(width);
    const { rerender } = render(<GenerationSetDetail set={set() as never} />);
    expect(screen.getAllByTestId("reuse")).toHaveLength(1);
    rerender(<GenerationSetDetail set={set({ status: "processing" }) as never} />);
    expect(screen.queryByTestId("reuse")).not.toBeInTheDocument();
    rerender(<GenerationSetDetail set={set({ product_kode: null }) as never} />);
    expect(screen.queryByTestId("reuse")).not.toBeInTheDocument();
  });
});
