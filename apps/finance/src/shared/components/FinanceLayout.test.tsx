import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("./FinanceBottomNav", () => ({ default: () => <div data-testid="bottom-nav" /> }));
vi.mock("./FinanceSidebar", () => ({ default: () => <div data-testid="sidebar" /> }));
vi.mock("./ProfileMenu", () => ({ default: () => <button type="button">Akun</button> }));

import BarPage from "./BarPage";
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

  it("hides the subtitle, shows header action and the profile button", () => {
    render(
      <FinanceLayout
        title="Beranda"
        subtitle="Minggu 27 Des"
        headerAction={<button>+ Tambah</button>}
      >
        <p />
      </FinanceLayout>,
    );
    expect(screen.queryByText("Minggu 27 Des")).toBeNull();
    expect(screen.getByText("+ Tambah")).toBeInTheDocument();
    expect(screen.getByText("Akun")).toBeInTheDocument();
  });

  it("leaves the sidebar and bottom bar to the shell so they stay put between pages", () => {
    render(
      <FinanceLayout title="Gajian">
        <p />
      </FinanceLayout>,
    );
    expect(screen.queryByTestId("sidebar")).toBeNull();
    expect(screen.queryByTestId("bottom-nav")).toBeNull();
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

  it("lifts the button to scroll up above a page's bottom bar", () => {
    const up = () => screen.getByLabelText("Kembali ke atas");
    render(
      <FinanceLayout title="Kasbon">
        <BarPage total="Rp 5">isi</BarPage>
      </FinanceLayout>,
    );
    // The rule needs the bar page inside the button's earlier sibling.
    expect(up().className).toContain("peer-has-[[data-bar-page=true]]:!bottom-");
    const before = up().previousElementSibling as HTMLElement;
    expect(before).toHaveClass("peer");
    expect(before.querySelector("[data-bar-page=true]")).not.toBeNull();
  });
});
