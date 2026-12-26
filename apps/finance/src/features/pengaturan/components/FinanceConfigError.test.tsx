import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../hooks", () => ({ useFinanceConfig: vi.fn() }));

import { useFinanceConfig } from "../hooks";
import FinanceConfigError from "./FinanceConfigError";

beforeEach(() => vi.clearAllMocks());

describe("FinanceConfigError", () => {
  it("renders nothing when the tarif loaded", () => {
    vi.mocked(useFinanceConfig).mockReturnValue({
      failed: false,
      retrying: false,
      retry: vi.fn(),
    } as never);
    const { container } = render(<FinanceConfigError />);
    expect(container).toBeEmptyDOMElement();
  });

  it("explains the problem and retries on Coba Lagi", () => {
    const retry = vi.fn();
    vi.mocked(useFinanceConfig).mockReturnValue({ failed: true, retrying: false, retry } as never);
    render(<FinanceConfigError />);
    expect(screen.getByRole("alert")).toHaveTextContent("hitungan gaji di sini bisa salah");
    fireEvent.click(screen.getByText("Coba Lagi"));
    expect(retry).toHaveBeenCalled();
  });

  it("disables the button while retrying", () => {
    vi.mocked(useFinanceConfig).mockReturnValue({
      failed: true,
      retrying: true,
      retry: vi.fn(),
    } as never);
    render(<FinanceConfigError />);
    expect(screen.getByText("Mencoba...").closest("button")).toBeDisabled();
    expect(
      screen.getByText("Mencoba...").closest("button")!.querySelector(".aurum-spinner"),
    ).not.toBeNull();
  });
});
