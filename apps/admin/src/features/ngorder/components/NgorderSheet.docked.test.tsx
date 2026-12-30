import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  const filter = { daerah: "", approach: "", search: "", sheetTab: "rencana", setFilter: vi.fn() };
  return { ...utils, usePetaFilter: () => filter };
});

const { default: NgorderSheet } = await import("./NgorderSheet");
const { default: PetaBottomBar } = await import("./PetaBottomBar");

const TOKO = { id: "a", nama: "Toko A", daerah: "Tegal", status_approach: "belum", lat: 1, lng: 2 };
const ROW = { id: "k1", toko_id: "a", status: "rencana" };
const noop = () => {};

describe("Ngorder with the list beside the map", () => {
  it("the list has no close button and still opens and locates a store", () => {
    const onOpenToko = vi.fn();
    const onFocus = vi.fn();
    render(
      <NgorderSheet
        docked
        tokoList={[TOKO] as never}
        filteredToko={[TOKO] as never}
        daerahOptions={["Tegal"]}
        rencana={{ rows: [ROW], byToko: new Map([["a", ROW]]) } as never}
        jarakByToko={null}
        onClose={noop}
        onFeedback={noop}
        onOpenToko={onOpenToko}
        onEdit={noop}
        onAdd={noop}
        onPlacePin={noop}
        onFocus={onFocus}
      />,
    );
    expect(screen.getByRole("complementary", { name: "Daftar toko" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Tutup" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Toko A"));
    expect(onOpenToko).toHaveBeenCalledWith(TOKO);
    fireEvent.click(screen.getByRole("button", { name: "Menu Toko A" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Lihat di peta" }));
    expect(onFocus).toHaveBeenCalledWith(TOKO);
  });

  it("the bar on the map only counts, there is no list left to open", () => {
    render(
      <PetaBottomBar
        listOpen
        next={null}
        onCatat={noop}
        nearestShown={[]}
        nearestMode={null}
        sheetOpen={false}
        selected={new Map()}
        visibleCount={12}
        noLocCount={0}
        routeStopCount={0}
        computingRoute={false}
        route={null}
        gmapsUrl={null}
        onToggle={noop}
        onSelectAll={noop}
        onFocus={noop}
        onCloseNearest={noop}
        onOpenSheet={noop}
        onHitungRute={noop}
      />,
    );
    expect(screen.getByText("12 toko")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
