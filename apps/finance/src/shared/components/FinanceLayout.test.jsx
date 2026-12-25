import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./FinanceBottomNav", () => ({ default: () => <div data-testid="bottom-nav" /> }));
vi.mock("./FinanceSidebar", () => ({ default: () => <div data-testid="sidebar" /> }));
vi.mock("./ProfileMenu", () => ({ default: () => <button type="button">Akun</button> }));
vi.mock("@deera/shared/components/BackToTop", () => ({ default: () => null }));

import FinanceLayout from "./FinanceLayout";

describe("FinanceLayout", () => {
  it("shows the page title as the heading, on HP too", () => {
    render(
      <FinanceLayout title="Kasbon">
        <p>isi</p>
      </FinanceLayout>,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Kasbon" })).toBeInTheDocument();
    expect(screen.getByText("isi")).toBeInTheDocument();
  });

  it("shows subtitle, header action and the profile button", () => {
    render(
      <FinanceLayout
        title="Beranda"
        subtitle="Minggu 27 Des"
        headerAction={<button>+ Tambah</button>}
      >
        <p />
      </FinanceLayout>,
    );
    expect(screen.getByText("Minggu 27 Des")).toBeInTheDocument();
    expect(screen.getByText("+ Tambah")).toBeInTheDocument();
    expect(screen.getByText("Akun")).toBeInTheDocument();
  });

  it("renders the sidebar and bottom bar inside the shared AppShell", () => {
    render(
      <FinanceLayout title="Gajian">
        <p />
      </FinanceLayout>,
    );
    expect(screen.getByTestId("sidebar")).toBeInTheDocument();
    expect(screen.getByTestId("bottom-nav")).toBeInTheDocument();
  });

  it("shows a back button only when onBack is given", () => {
    const onBack = vi.fn();
    const { rerender } = render(
      <FinanceLayout title="Gajian">
        <p />
      </FinanceLayout>,
    );
    expect(screen.queryByLabelText("Kembali")).toBeNull();
    rerender(
      <FinanceLayout title="Gajian" onBack={onBack}>
        <p />
      </FinanceLayout>,
    );
    fireEvent.click(screen.getByLabelText("Kembali"));
    expect(onBack).toHaveBeenCalled();
  });
});
