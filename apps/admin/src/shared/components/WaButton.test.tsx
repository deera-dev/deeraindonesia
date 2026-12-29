import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import WaButton from "./WaButton";

describe("WaButton", () => {
  it("membuka chat WhatsApp ke nomor orangnya", () => {
    render(<WaButton nama="Bu Ani" noHp="0812-3456" />);
    const link = screen.getByRole("link", { name: "WA Bu Ani" });
    expect(link).toHaveAttribute("href", "https://wa.me/628123456?text=Halo%20Bu%20Ani");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it.each([null, "", " - "])("tanpa nomor (%j) tidak ada tombol", (noHp) => {
    const { container } = render(<WaButton nama="Bu Ani" noHp={noHp} />);
    expect(container).toBeEmptyDOMElement();
  });
});
