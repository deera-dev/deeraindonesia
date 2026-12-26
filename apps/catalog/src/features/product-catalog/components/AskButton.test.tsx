import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const trackEvent = vi.fn();
vi.mock("../../analytics", () => ({ trackEvent: (...args) => trackEvent(...args) }));

const { default: AskButton } = await import("./AskButton");

describe("AskButton", () => {
  it("opens WhatsApp with a message that names the product", () => {
    render(<AskButton kode="D-07-OSK" nama="Gamis Alya" />);
    const link = screen.getByRole("link", { name: "Tanya D-07-OSK via WhatsApp" });
    expect(link.getAttribute("href")).toContain("https://wa.me/62811947254?text=");
    expect(decodeURIComponent(link.getAttribute("href") ?? "")).toContain("D-07-OSK - Gamis Alya");
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("records the click and does not open the product detail behind it", () => {
    const parentClick = vi.fn();
    render(
      <div onClick={parentClick}>
        <AskButton kode="D-07-OSK" nama="Gamis Alya" />
      </div>,
    );
    fireEvent.click(screen.getByRole("link"));
    expect(trackEvent).toHaveBeenCalledWith("click_wa", { place: "slide", kode: "D-07-OSK" });
    expect(parentClick).not.toHaveBeenCalled();
  });
});
