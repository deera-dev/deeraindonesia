import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DenseTable } from "./DenseTable";

describe("DenseTable", () => {
  it("labels rows and columns, fills empty cells with 0 and shows the total", () => {
    render(
      <DenseTable
        caption="Stok D-118"
        firstLabel="Warna"
        columns={[
          { key: "s", label: "S" },
          { key: "total", label: "Total" },
        ]}
        rows={[
          { key: "hitam", label: "Hitam", cells: { s: 4, total: 4 } },
          { key: "nude", label: "Nude", cells: { total: 0 }, tone: "warning" },
        ]}
        total={{ key: "t", label: "Total", cells: { s: 4, total: 4 } }}
      />,
    );
    expect(screen.getByRole("table", { name: "Stok D-118" })).toBeInTheDocument();
    const nude = screen.getByRole("row", { name: /Nude/ });
    expect(within(nude).getAllByText("0")).toHaveLength(2);
    expect(screen.getByRole("columnheader", { name: "S" })).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Total" })).toBeInTheDocument();
  });
});
