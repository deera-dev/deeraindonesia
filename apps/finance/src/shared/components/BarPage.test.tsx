import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import BarPage from "./BarPage";

describe("BarPage", () => {
  it("shows the total and the main button in the bar", () => {
    render(
      <BarPage summary="Total" total="Rp 5" bar={<button type="button">Simpan</button>}>
        isi
      </BarPage>,
    );
    expect(screen.getByText("Rp 5")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Simpan" })).toBeInTheDocument();
  });

  it("has no bar when there is nothing to put in it", () => {
    render(<BarPage summary="Total">isi</BarPage>);
    expect(screen.getByText("isi")).toBeInTheDocument();
    expect(screen.queryByText("Total")).toBeNull();
  });
});
