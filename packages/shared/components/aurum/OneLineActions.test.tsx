import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OneLineActions } from "./OneLineActions";

describe("OneLineActions", () => {
  it("menampilkan semua tombol kalau muat", () => {
    const onKeep = vi.fn();
    render(
      <OneLineActions
        label="Aksi"
        items={[
          { key: "keep", label: "Keep", count: 2, onClick: onKeep, testId: "keep" },
          { key: "lok", label: "Semua Lokasi", pressed: true, onClick: () => {} },
        ]}
      />,
    );
    fireEvent.click(screen.getByTestId("keep"));
    expect(onKeep).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Semua Lokasi" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.queryByRole("button", { name: /Lainnya/ })).toBeNull();
  });

  it("tombol yang tidak muat pindah ke Lainnya", () => {
    const w = vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(100);
    const cw = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(250);
    const onCari = vi.fn();
    render(
      <OneLineActions
        label="Peta"
        items={[
          { key: "a", label: "Rencana", onClick: () => {} },
          { key: "b", label: "Pelanggan", onClick: () => {} },
          { key: "c", label: "Cari toko", onClick: onCari },
        ]}
      />,
    );
    expect(screen.queryByRole("button", { name: "Cari toko" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Lainnya/ }));
    fireEvent.click(screen.getByRole("button", { name: "Cari toko" }));
    expect(onCari).toHaveBeenCalled();
    w.mockRestore();
    cw.mockRestore();
  });
});
