import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import TaskScreen from "./TaskScreen";

describe("TaskScreen", () => {
  it("shows the title, the note, the body and the bottom bar", () => {
    render(
      <TaskScreen
        title="Potong"
        note="Batch baru"
        onBack={vi.fn()}
        summary="2 kode"
        total="40 pcs"
        footer={<button type="button">Simpan</button>}
      >
        <p>Isi</p>
      </TaskScreen>,
    );
    expect(screen.getByRole("region", { name: "Potong" })).toBeInTheDocument();
    for (const text of ["Batch baru", "Isi", "2 kode", "40 pcs", "Simpan"]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it("goes back from the arrow", async () => {
    const onBack = vi.fn();
    render(
      <TaskScreen title="Potong" onBack={onBack}>
        <p>Isi</p>
      </TaskScreen>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Kembali" }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
