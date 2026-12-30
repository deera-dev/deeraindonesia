import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";

vi.mock("../hooks", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useDeleteGeneration: () => ({ deleteGeneration: vi.fn(), deletingId: null }),
}));
vi.mock("./RegeneratePanel", () => ({ RegeneratePanel: () => <p>catatan perbaikan</p> }));

import { SetPhotos } from "./SetPhotos";

const gen = (id: string, role: string) => ({
  id,
  image_role: role,
  status: "completed",
  output_image_url: `https://img/${id}.jpg`,
  output_thumb_url: null,
  error_message: null,
  variant_warna: null,
  video_status: null,
  video_url: null,
  created_at: "2026-01-01T00:00:00Z",
});
const gens = [gen("g1", "utama"), gen("g2", "angle")];
const set = { id: "s1", product_kode: "D-01", status: "completed", ai_generations: gens };

beforeEach(() => stubScreenWidth(1440));
afterEach(() => vi.unstubAllGlobals());

const dock = () => document.documentElement.dataset.dock;

describe("SetPhotos on a laptop", () => {
  it("keeps the photo beside the grid, and is centred while something is typed", async () => {
    render(<SetPhotos set={set as never} gens={gens as never} />);
    const [first, second] = screen.getAllByRole("button");
    await userEvent.click(first as HTMLElement);
    expect(dock()).toBe("default");
    const title = screen.getByRole("dialog").getAttribute("aria-label");
    await userEvent.click(second as HTMLElement);
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(screen.getByRole("dialog").getAttribute("aria-label")).not.toBe(title);
    await userEvent.click(screen.getByRole("button", { name: "Generate Ulang" }));
    expect(screen.getByText("catatan perbaikan")).toBeInTheDocument();
    expect(dock()).toBeUndefined();
  });
});
