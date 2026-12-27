import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const mockProgress = vi.hoisted(() => vi.fn());
vi.mock("../hooks", () => ({ useGajianTimProgress: mockProgress }));
vi.mock("../../../shared/lib/format", () => ({ fmtRp: (v) => `Rp ${v}` }));

import GajianLangkah from "./GajianLangkah";

const tim = [
  { key: "Potong", filled: true, detail: "4 orang", total: 1240000 },
  { key: "Jahit", filled: false, detail: "0 orang", total: 0 },
  { key: "Finishing", filled: false, detail: "0 produk", total: 0 },
  { key: "QC", filled: true, detail: "1 orang", total: 50000 },
  { key: "Kreatif", filled: false, detail: "0 orang", total: 0 },
  { key: "CMT", filled: false, detail: "0 vendor", total: 0 },
];

describe("GajianLangkah", () => {
  it("lists the 6 teams with done/not done and the count", () => {
    mockProgress.mockReturnValue({ tim, loading: false });
    render(<GajianLangkah gajianId="g1" onOpen={vi.fn()} />);
    expect(screen.getByText("1. Isi per tim (2/6)")).toBeInTheDocument();
    expect(screen.getByText("4 orang")).toBeInTheDocument();
    expect(screen.getByText("Rp 1240000")).toBeInTheDocument();
    expect(screen.getAllByText("Belum diisi").length).toBeGreaterThanOrEqual(4);
    expect(screen.getAllByLabelText("Sudah diisi")).toHaveLength(2);
  });

  it("opens a team, Tambahan and Ringkasan", () => {
    mockProgress.mockReturnValue({ tim, loading: false });
    const onOpen = vi.fn();
    render(<GajianLangkah gajianId="g1" onOpen={onOpen} />);
    fireEvent.click(screen.getByText("Jahit"));
    fireEvent.click(screen.getByText("Tambahan & potongan kasbon"));
    fireEvent.click(screen.getByText("Ringkasan & kunci gajian"));
    expect(onOpen.mock.calls.map((c) => c[0])).toEqual(["Jahit", "Tambahan", "Ringkasan"]);
  });

  it("shows Memuat while loading", () => {
    mockProgress.mockReturnValue({ tim, loading: true });
    render(<GajianLangkah gajianId="g1" onOpen={vi.fn()} />);
    expect(screen.getAllByText("Memuat...")).toHaveLength(6);
  });

  it("opens a team's form straight from the + button", () => {
    mockProgress.mockReturnValue({ tim, loading: false });
    const onOpen = vi.fn();
    const onAdd = vi.fn();
    render(<GajianLangkah gajianId="g1" onOpen={onOpen} onAdd={onAdd} />);
    fireEvent.click(screen.getByRole("button", { name: "Tambah QC" }));
    expect(onAdd).toHaveBeenCalledWith("QC");
    expect(onOpen).not.toHaveBeenCalled();
    expect(screen.getAllByRole("button", { name: /^Tambah / })).toHaveLength(6);
  });

  it("shows no + button without onAdd", () => {
    mockProgress.mockReturnValue({ tim, loading: false });
    render(<GajianLangkah gajianId="g1" onOpen={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /^Tambah / })).toBeNull();
  });
});
