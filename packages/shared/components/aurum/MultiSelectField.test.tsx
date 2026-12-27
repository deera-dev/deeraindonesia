import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MultiSelectField } from "./MultiSelectField";

const options = [
  { value: "midi", label: "Midi" },
  { value: "gamis", label: "Gamis" },
];

describe("MultiSelectField", () => {
  it("menampilkan pilihan terpilih dan menambah pilihan lewat lembar", () => {
    const onChange = vi.fn();
    render(
      <MultiSelectField label="Size" options={options} values={["midi"]} onChange={onChange} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Size: Midi" }));
    expect(screen.getByRole("checkbox", { name: "Midi" })).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("checkbox", { name: "Gamis" }));
    expect(onChange).toHaveBeenCalledWith(["midi", "gamis"]);
  });

  it("kosong menampilkan placeholder", () => {
    render(
      <MultiSelectField
        label="Size"
        options={options}
        values={[]}
        onChange={() => {}}
        placeholder="Pilih size"
      />,
    );
    expect(screen.getByRole("button", { name: "Size: Pilih size" })).toBeInTheDocument();
  });
});
