import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../test/helpers/screenWidth";
import { Modal } from "../components/aurum/Modal";

afterEach(() => vi.unstubAllGlobals());

const detail = (over = {}) => (
  <Modal open dock title="Detail D-201" onClose={() => {}} {...over}>
    Isi
  </Modal>
);
const dock = () => document.documentElement.dataset.dock;

describe("a detail sheet that can dock", () => {
  it("stays a sheet over the page on a phone", () => {
    stubScreenWidth(407);
    render(detail());
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
    expect(document.querySelector(".aurum-modal-scrim")).not.toBeNull();
    expect(dock()).toBeUndefined();
  });

  it("stands beside the list on a laptop and gives the room back when closed", () => {
    stubScreenWidth(1366);
    const { rerender } = render(detail());
    expect(screen.getByRole("dialog")).not.toHaveAttribute("aria-modal");
    expect(document.querySelector(".aurum-modal-scrim")).toBeNull();
    expect(dock()).toBe("default");
    rerender(detail({ open: false }));
    expect(dock()).toBeUndefined();
  });

  it("closes with Escape, and a sheet above it closes first", () => {
    stubScreenWidth(1440);
    const closeDetail = vi.fn();
    const closeTop = vi.fn();
    render(
      <>
        {detail({ onClose: closeDetail, size: "wide" })}
        <Modal open title="Yakin?" onClose={closeTop}>
          Isi
        </Modal>
      </>,
    );
    expect(dock()).toBe("wide");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(closeTop).toHaveBeenCalledTimes(1);
    expect(closeDetail).not.toHaveBeenCalled();
  });

  it("leaves other sheets centred on a laptop", () => {
    stubScreenWidth(1440);
    render(detail({ dock: false }));
    expect(screen.getByRole("dialog")).toHaveAttribute("aria-modal", "true");
    expect(dock()).toBeUndefined();
  });
});
