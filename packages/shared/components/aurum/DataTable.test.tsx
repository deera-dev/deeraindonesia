import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DataTable, type TableColumn } from "./DataTable";

const rows = [
  { kode: "D-201", stok: 12 },
  { kode: "D-202", stok: 7 },
];
const columns: TableColumn<(typeof rows)[number]>[] = [
  { key: "kode", label: "Kode", cell: (r) => r.kode },
  { key: "stok", label: "Stok", cell: (r) => r.stok, align: "right", priority: 2 },
];

describe("DataTable", () => {
  it("opens a row from its first cell and from anywhere else in the row, once", async () => {
    const onOpen = vi.fn();
    render(
      <DataTable
        caption="Stok"
        columns={columns}
        rows={rows}
        rowKey={(r) => r.kode}
        onOpen={onOpen}
        openLabel={(r) => `Buka ${r.kode}`}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Buka D-201" }));
    await userEvent.click(screen.getByText("7"));
    expect(onOpen.mock.calls).toEqual([[rows[0]], [rows[1]]]);
  });

  it("does not open the row when a button at its end is pressed", async () => {
    const onOpen = vi.fn();
    const onPaid = vi.fn();
    render(
      <DataTable
        caption="Stok"
        columns={columns}
        rows={rows}
        rowKey={(r) => r.kode}
        onOpen={onOpen}
        actions={(r) => (
          <button type="button" onClick={() => onPaid(r.kode)}>
            Lunas {r.kode}
          </button>
        )}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Lunas D-202" }));
    expect(onPaid).toHaveBeenCalledWith("D-202");
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("shows groups with their heading and marks the open row", () => {
    render(
      <DataTable
        caption="Stok"
        columns={columns}
        groups={[
          { key: "a", label: "Gudang", aside: "12 pcs", rows: [rows[0] as (typeof rows)[number]] },
          { key: "b", label: "Cideng", rows: [rows[1] as (typeof rows)[number]] },
        ]}
        rowKey={(r) => r.kode}
        selectedKey="D-202"
      />,
    );
    expect(screen.getByRole("rowheader", { name: /Gudang.*12 pcs/ })).toBeInTheDocument();
    expect(screen.getByRole("row", { selected: true })).toHaveTextContent("D-202");
    expect(within(screen.getByRole("table")).getAllByRole("columnheader")).toHaveLength(2);
  });
});
