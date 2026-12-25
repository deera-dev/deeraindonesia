import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FreeformResult } from "./FreeformResult";

const poll = (over) => ({
  id: "f1",
  status: "processing",
  output_image_url: null,
  output_thumb_url: null,
  error_message: null,
  ...over,
});

describe("FreeformResult", () => {
  it("shows progress, failure, success and poll errors", () => {
    const { rerender } = render(<FreeformResult result={poll()} error={null} />);
    expect(screen.getByText(/Gambar sedang dibuat/)).toBeInTheDocument();

    rerender(
      <FreeformResult
        result={poll({ status: "failed", error_message: "Ditolak." })}
        error={null}
      />,
    );
    expect(screen.getByText("Gambar gagal dibuat. Ditolak.")).toBeInTheDocument();

    rerender(
      <FreeformResult
        result={poll({ status: "completed", output_image_url: "https://img/f1.png" })}
        error={null}
      />,
    );
    expect(screen.getByAltText("Hasil generate")).toHaveAttribute("src", "https://img/f1.png");

    rerender(<FreeformResult result={null} error={new Error("x")} />);
    expect(screen.getByText(/gagal dicek/)).toBeInTheDocument();
  });
});
