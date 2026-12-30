import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { KeepOrder } from "../schema";
import { groupKeeps } from "../utils";
import KeepTable from "./KeepTable";

vi.mock("../hooks", async () => {
  const utils = await vi.importActual<typeof import("../utils")>("../utils");
  return { fmtKeepTanggal: utils.fmtKeepTanggal, keepPcs: utils.keepPcs };
});

const keep = (over: Partial<KeepOrder>) =>
  ({
    id: "k1",
    buyer_name: "BUDI",
    date: "2026-10-05",
    total: 200000,
    location: "cideng",
    status: "aktif",
    items: [{ kode: "D-01-SFN", qty: 2 }],
    ...over,
  }) as KeepOrder;

describe("KeepTable", () => {
  it("shows both stages with their next step and the menu at the end of the row", () => {
    const onShip = vi.fn();
    const onPay = vi.fn();
    const onStruk = vi.fn();
    render(
      <KeepTable
        groups={groupKeeps([
          keep({}),
          keep({ id: "k2", buyer_name: "SITI", status: "terkirim", total: 90000 }),
        ])}
        rowOf={(k) => ({
          keep: k,
          photo: null,
          busy: false,
          onShip: () => onShip(k.id),
          onPay: () => onPay(k.id),
          onStruk: () => onStruk(k.id),
          onCancel: vi.fn(),
        })}
      />,
    );
    const budi = screen.getByRole("row", { name: /BUDI/ });
    expect(budi).toHaveAttribute("data-record", "k1");
    expect(budi).toHaveTextContent(/D-01-SFN.*2.*Cideng.*Rp 200\.000/);
    fireEvent.click(within(budi).getByRole("button", { name: "Tandai Dikirim" }));
    expect(onShip).toHaveBeenCalledWith("k1");
    fireEvent.click(screen.getByRole("button", { name: "Terima Bayar" }));
    expect(onPay).toHaveBeenCalledWith("k2");
    fireEvent.click(within(budi).getByRole("button", { name: "Menu lainnya BUDI" }));
    expect(screen.getAllByRole("menuitem").map((m) => m.textContent)).toEqual([
      "Struk",
      "Batalkan",
    ]);
    expect(onStruk).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("SITI"));
    expect(onStruk).toHaveBeenCalledWith("k2");
  });
});
