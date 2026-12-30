import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

let state;
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return { ...utils, useGenerateProgress: () => state };
});

import { GenerateProgress } from "./GenerateProgress";

const gen = (patch: Record<string, unknown> = {}) => ({
  id: patch.id,
  image_role: "utama",
  status: "processing",
  variant_warna: null,
  output_image_url: null,
  output_thumb_url: null,
  error_message: null,
  ...patch,
});

beforeEach(() => {
  state = { progress: null, loading: false, error: null };
});

describe("GenerateProgress", () => {
  it("shows loading", () => {
    state.loading = true;
    render(<GenerateProgress setId="s1" onNew={vi.fn()} onFinished={vi.fn()} />);
    expect(screen.getByText("Memuat status generate...")).toBeInTheDocument();
  });

  it("shows the error and lets the user go back", () => {
    state.error = new Error("Set tidak ditemukan.");
    const onNew = vi.fn();
    render(<GenerateProgress setId="s1" onNew={onNew} onFinished={vi.fn()} />);
    expect(screen.getByText("Set tidak ditemukan.")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Kembali ke form"));
    expect(onNew).toHaveBeenCalled();
  });

  it("shows running progress per photo", () => {
    state.progress = {
      status: "processing",
      totalCost: 0,
      generations: [
        gen({
          id: "g1",
          status: "completed",
          output_image_url: "full.png",
          output_thumb_url: "thumb.jpg",
        }),
        gen({ id: "g2", image_role: "seri", variant_warna: "MERAH", status: "queued" }),
      ],
    };
    render(<GenerateProgress setId="s1" onNew={vi.fn()} onFinished={vi.fn()} />);
    expect(screen.getByText("Sedang membuat foto")).toBeInTheDocument();
    expect(screen.getByText("1/2")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Foto selesai" })).toHaveAttribute(
      "aria-valuenow",
      "1",
    );
    expect(screen.getByAltText("Utama")).toHaveAttribute("src", "thumb.jpg");
    expect(screen.getByText("Menunggu giliran")).toBeInTheDocument();
    expect(screen.getByText(/Boleh ditinggal.*Hasil Foto/)).toBeInTheDocument();
  });

  it("opens the result page once when the set is finished", () => {
    state.progress = {
      status: "partial",
      totalCost: 2685,
      generations: [gen({ id: "g1", status: "failed", error_message: "Waktu habis." })],
    };
    const onFinished = vi.fn();
    const { rerender } = render(
      <GenerateProgress setId="s1" onNew={vi.fn()} onFinished={onFinished} />,
    );
    expect(screen.getByText(/Sebagian foto gagal/)).toBeInTheDocument();
    expect(screen.getByText("Waktu habis.")).toBeInTheDocument();
    expect(screen.queryByText(/Boleh ditinggal/)).toBeNull();
    expect(screen.getByText("Biaya tercatat Rp 2.685.")).toBeInTheDocument();
    rerender(<GenerateProgress setId="s1" onNew={vi.fn()} onFinished={onFinished} />);
    expect(onFinished).toHaveBeenCalledTimes(1);
  });

  it("does not open the result page while photos are still being made", () => {
    state.progress = { status: "processing", totalCost: 0, generations: [gen({ id: "g1" })] };
    const onFinished = vi.fn();
    render(<GenerateProgress setId="s1" onNew={vi.fn()} onFinished={onFinished} />);
    expect(onFinished).not.toHaveBeenCalled();
  });
});
