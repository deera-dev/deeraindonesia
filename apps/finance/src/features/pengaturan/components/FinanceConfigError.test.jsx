import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../hooks", () => ({ useFinanceConfig: vi.fn() }));

import { useFinanceConfig } from "../hooks";
import FinanceConfigError from "./FinanceConfigError";

beforeEach(() => vi.clearAllMocks());

describe("FinanceConfigError", () => {
  it("renders nothing when the tarif loaded", () => {
    useFinanceConfig.mockReturnValue({ failed: false, retrying: false, retry: vi.fn() });
    const { container } = render(<FinanceConfigError />);
    expect(container).toBeEmptyDOMElement();
  });

  it("explains the problem and retries on Coba Lagi", () => {
    const retry = vi.fn();
    useFinanceConfig.mockReturnValue({ failed: true, retrying: false, retry });
    render(<FinanceConfigError />);
    expect(screen.getByRole("alert")).toHaveTextContent("hitungan gaji di sini bisa salah");
    fireEvent.click(screen.getByText("Coba Lagi"));
    expect(retry).toHaveBeenCalled();
  });

  it("disables the button while retrying", () => {
    useFinanceConfig.mockReturnValue({ failed: true, retrying: true, retry: vi.fn() });
    render(<FinanceConfigError />);
    expect(screen.getByText("Mencoba...").closest("button")).toBeDisabled();
    expect(
      screen.getByText("Mencoba...").closest("button").querySelector(".aurum-spinner"),
    ).not.toBeNull();
  });
});
