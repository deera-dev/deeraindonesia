import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

const mockFinishing = vi.hoisted(() => vi.fn());
vi.mock("../hooks", () => ({ useFinishing: mockFinishing }));

function fakeForm(name: string) {
  return {
    default: ({ initial, onSave, onSaveNext }) => {
      const [id] = useState(() => Math.random().toString(36).slice(2));
      return (
        <div data-testid={name} data-mount={id} data-initial={initial?.id ?? ""}>
          <button type="button" onClick={onSave}>
            simpan {name}
          </button>
          {onSaveNext && (
            <button type="button" onClick={onSaveNext}>
              lagi {name}
            </button>
          )}
        </div>
      );
    },
  };
}
vi.mock("./PotongForm", () => fakeForm("PotongForm"));
vi.mock("./JahitForm", () => fakeForm("JahitForm"));
vi.mock("./QCForm", () => fakeForm("QCForm"));
vi.mock("./KreatifForm", () => fakeForm("KreatifForm"));
vi.mock("./CmtForm", () => fakeForm("CmtForm"));
vi.mock("./FinishingForm", () => fakeForm("FinishingForm"));

import TimQuickForm from "./TimQuickForm";

describe("TimQuickForm", () => {
  it.each([
    ["Potong", "PotongForm"],
    ["Jahit", "JahitForm"],
    ["QC", "QCForm"],
    ["Kreatif", "KreatifForm"],
    ["CMT", "CmtForm"],
  ] as const)("opens the %s form for a new person", (tim, form) => {
    render(<TimQuickForm tim={tim} gajianId="g1" karyawanList={[]} onClose={vi.fn()} />);
    expect(screen.getByTestId(form)).toBeInTheDocument();
  });

  it("closes after Simpan", () => {
    const onClose = vi.fn();
    render(<TimQuickForm tim="Jahit" gajianId="g1" karyawanList={[]} onClose={onClose} />);
    fireEvent.click(screen.getByText("simpan JahitForm"));
    expect(onClose).toHaveBeenCalled();
  });

  it("opens an empty form again after Simpan & tambah lagi", () => {
    const onClose = vi.fn();
    render(<TimQuickForm tim="Potong" gajianId="g1" karyawanList={[]} onClose={onClose} />);
    const first = screen.getByTestId("PotongForm").getAttribute("data-mount");
    fireEvent.click(screen.getByText("lagi PotongForm"));
    expect(screen.getByTestId("PotongForm").getAttribute("data-mount")).not.toBe(first);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("opens the period's one Finishing entry", () => {
    mockFinishing.mockReturnValue({ record: { id: "f1" }, loading: false });
    render(<TimQuickForm tim="Finishing" gajianId="g1" karyawanList={[]} onClose={vi.fn()} />);
    expect(screen.getByTestId("FinishingForm")).toHaveAttribute("data-initial", "f1");
    expect(screen.queryByText("lagi FinishingForm")).toBeNull();
  });

  it("waits for Finishing to load", () => {
    mockFinishing.mockReturnValue({ record: null, loading: true });
    render(<TimQuickForm tim="Finishing" gajianId="g1" karyawanList={[]} onClose={vi.fn()} />);
    expect(screen.queryByTestId("FinishingForm")).toBeNull();
  });
});
