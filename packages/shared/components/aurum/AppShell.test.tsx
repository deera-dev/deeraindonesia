import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppShell } from "./AppShell";

describe("AppShell", () => {
  it("render isi, sidebar, dan bar bawah", () => {
    render(
      <AppShell sidebar={<p>Sidebar</p>} bottomNav={<p>Bar bawah</p>}>
        <p>Isi halaman</p>
      </AppShell>,
    );
    expect(screen.getByRole("main")).toHaveTextContent("Isi halaman");
    expect(screen.getByRole("complementary")).toHaveTextContent("Sidebar");
    expect(screen.getByRole("navigation")).toHaveTextContent("Bar bawah");
  });

  it("tanpa sidebar dan bar bawah hanya render isi", () => {
    render(
      <AppShell>
        <p>Isi</p>
      </AppShell>,
    );
    expect(screen.queryByRole("complementary")).toBeNull();
    expect(screen.queryByRole("navigation")).toBeNull();
  });
});
