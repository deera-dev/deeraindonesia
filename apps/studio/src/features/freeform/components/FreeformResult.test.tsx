import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FreeformResult } from "./FreeformResult";

const poll = (over = {}) => ({
  id: "f1",
  status: "processing",
  output_image_url: null,
  output_thumb_url: null,
  error_message: null,
  ...over,
});

const onReuse = vi.fn();

describe("FreeformResult", () => {
  it("shows progress, failure, success and poll errors", () => {
    const { rerender } = render(
      <FreeformResult result={poll() as never} error={null} onReusePhoto={onReuse} />,
    );
    expect(screen.getByText(/Gambar sedang dibuat/)).toBeInTheDocument();

    rerender(
      <FreeformResult
        result={poll({ status: "failed", error_message: "Ditolak." }) as never}
        error={null}
        onReusePhoto={onReuse}
      />,
    );
    expect(screen.getByText("Gambar gagal dibuat. Ditolak.")).toBeInTheDocument();

    rerender(
      <FreeformResult
        result={poll({ status: "completed", output_image_url: "https://img/f1.png" }) as never}
        error={null}
        onReusePhoto={onReuse}
      />,
    );
    expect(screen.getByAltText("Hasil generate")).toHaveAttribute("src", "https://img/f1.png");
    expect(screen.getByRole("button", { name: "Unduh" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Jadikan Referensi" }));
    expect(onReuse).toHaveBeenCalledWith("https://img/f1.png");

    rerender(<FreeformResult result={null} error={new Error("x")} onReusePhoto={onReuse} />);
    expect(screen.getByText(/gagal dicek/)).toBeInTheDocument();
  });
});
