import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const mockProgress = vi.hoisted(() => vi.fn());
const mockWaiting = vi.hoisted(() => vi.fn(() => ({ groups: [] as unknown[] })));
const values = vi.hoisted(() => ({
  totalRequest: 9640000,
  isFinal: false,
  pettycash: 0,
  sTambahan: 0,
  sKasbonDed: 0,
  fullTambahan: [] as unknown[],
  totals: { potong: 1240000 },
  totalGaji: 1290000,
}));
const mockValues = vi.hoisted(() => vi.fn(() => values));
const mockTeam = vi.hoisted(() => vi.fn(() => ({ groups: [] as unknown[] })));
vi.mock("../hooks", () => ({
  useJahitTeam: mockTeam,
  useGajianTimProgress: mockProgress,
  usePendingCmtSetoran: mockWaiting,
  useRingkasanValues: mockValues,
}));
vi.mock("./WeekExtras", () => ({ default: () => <p>extras</p> }));
vi.mock("../../../shared/lib/format", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../shared/lib/format")>()),
  fmtRp: (v) => `Rp ${v}`,
}));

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
    render(
      <GajianLangkah
        gajianId="g1"
        gajian={{ id: "g1" } as never}
        karyawanList={[]}
        onOpen={vi.fn()}
      />,
    );
    expect(screen.getByText("Isi per tim, 2 dari 6 sudah")).toBeInTheDocument();
    expect(screen.getByText("4 orang")).toBeInTheDocument();
    expect(screen.getAllByText("Rp 1240000").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Belum diisi").length).toBeGreaterThanOrEqual(4);
    expect(screen.getAllByLabelText("Sudah diisi")).toHaveLength(2);
  });

  it("opens a team, and the check from the bar", () => {
    mockProgress.mockReturnValue({ tim, loading: false });
    const onOpen = vi.fn();
    render(
      <GajianLangkah
        gajianId="g1"
        gajian={{ id: "g1" } as never}
        karyawanList={[]}
        onOpen={onOpen}
      />,
    );
    fireEvent.click(screen.getByText("Jahit"));
    fireEvent.click(screen.getByText("Lanjut cek"));
    expect(onOpen.mock.calls.map((c) => c[0])).toEqual(["Jahit", "Cek"]);
  });

  it("keeps the weekly total in view", () => {
    mockProgress.mockReturnValue({ tim, loading: false });
    render(
      <GajianLangkah
        gajianId="g1"
        gajian={{ id: "g1" } as never}
        karyawanList={[]}
        onOpen={vi.fn()}
      />,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Total mingguanRp 9640000");
  });

  it("shows the summary and the extras on this page, and what the total includes", () => {
    mockProgress.mockReturnValue({ tim, loading: false });
    mockValues.mockReturnValueOnce({
      ...values,
      pettycash: 85000,
      sTambahan: 100000,
      fullTambahan: [{ label: "Beli Gas", jumlah: 100000 }],
    });
    const onOpen = vi.fn();
    render(
      <GajianLangkah
        gajianId="g1"
        gajian={{ id: "g1" } as never}
        karyawanList={[]}
        onOpen={onOpen}
      />,
    );
    expect(screen.getByText("Ringkasan minggu ini")).toBeInTheDocument();
    expect(screen.getByText("+ Kas yang terpakai")).toBeInTheDocument();
    expect(screen.getByText("+ Beli Gas")).toBeInTheDocument();
    expect(screen.getByText("extras")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Total, termasuk kas dan tambahan");
    fireEvent.click(screen.getByText("Lihat dibayar ke siapa saja"));
    expect(onOpen).toHaveBeenCalledWith("Cek");
  });

  it("a locked week keeps the summary but takes no extras", () => {
    mockProgress.mockReturnValue({ tim, loading: false });
    mockValues.mockReturnValueOnce({ ...values, isFinal: true });
    render(
      <GajianLangkah
        gajianId="g1"
        gajian={{ id: "g1", pettycash: 50000 } as never}
        karyawanList={[]}
        onOpen={vi.fn()}
      />,
    );
    expect(screen.queryByText("extras")).not.toBeInTheDocument();
    expect(screen.getByText("Ringkasan minggu ini")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Total, termasuk kas");
  });

  it("says on the CMT tile that deposits are waiting", () => {
    mockProgress.mockReturnValue({ tim, loading: false });
    mockWaiting.mockReturnValueOnce({ groups: [{}, {}] });
    render(
      <GajianLangkah
        gajianId="g1"
        gajian={{ id: "g1" } as never}
        karyawanList={[]}
        onOpen={vi.fn()}
      />,
    );
    expect(screen.getByText("2 setoran menunggu")).toBeInTheDocument();
  });

  it("says on the Jahit tile how many sewers are not in yet", () => {
    mockTeam.mockReturnValueOnce({ groups: [{}, {}, {}] });
    mockProgress.mockReturnValue({
      tim: tim.map((t) => (t.key === "Jahit" ? { ...t, filled: true, detail: "1 orang" } : t)),
      loading: false,
    });
    render(
      <GajianLangkah
        gajianId="g1"
        gajian={{ id: "g1" } as never}
        karyawanList={[]}
        onOpen={vi.fn()}
      />,
    );
    expect(screen.getByText("1 orang, 3 belum masuk")).toBeInTheDocument();
  });

  it("shows Memuat while loading", () => {
    mockProgress.mockReturnValue({ tim, loading: true });
    render(
      <GajianLangkah
        gajianId="g1"
        gajian={{ id: "g1" } as never}
        karyawanList={[]}
        onOpen={vi.fn()}
      />,
    );
    expect(screen.getAllByText("Memuat...")).toHaveLength(6);
  });

  it("opens a team's form straight from the + button", () => {
    mockProgress.mockReturnValue({ tim, loading: false });
    const onOpen = vi.fn();
    const onAdd = vi.fn();
    render(
      <GajianLangkah
        gajianId="g1"
        gajian={{ id: "g1" } as never}
        karyawanList={[]}
        onOpen={onOpen}
        onAdd={onAdd}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Tambah QC" }));
    expect(onAdd).toHaveBeenCalledWith("QC");
    expect(onOpen).not.toHaveBeenCalled();
    expect(screen.getAllByRole("button", { name: /^Tambah / })).toHaveLength(6);
  });

  it("shows no + button without onAdd", () => {
    mockProgress.mockReturnValue({ tim, loading: false });
    render(
      <GajianLangkah
        gajianId="g1"
        gajian={{ id: "g1" } as never}
        karyawanList={[]}
        onOpen={vi.fn()}
      />,
    );
    expect(screen.queryByRole("button", { name: /^Tambah / })).toBeNull();
  });
});
