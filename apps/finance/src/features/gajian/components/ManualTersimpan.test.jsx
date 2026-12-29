import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import ManualTersimpan from "./ManualTersimpan";

describe("ManualTersimpan", () => {
  it("shows the saved amount and how to remove it", () => {
    render(<ManualTersimpan jumlah={75000} />);
    expect(screen.getByText(/75\.000/)).toHaveTextContent("isi 0 untuk menghapus");
  });

  it("shows nothing when there is no saved amount", () => {
    const { container } = render(<ManualTersimpan jumlah={0} />);
    expect(container).toBeEmptyDOMElement();
  });
});
