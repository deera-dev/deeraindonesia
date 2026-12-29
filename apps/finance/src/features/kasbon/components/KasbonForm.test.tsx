import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  JAM_3_PAGI_WIB_SABTU,
  restoreClock,
  setWibClock,
} from "../../../../../../test/helpers/wibClock";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/lib/format", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../shared/lib/format")>()),
  fmtRp: vi.fn((v) => `Rp${v}`),
  inputCls: "",
  labelCls: "",
}));
const mockCreate = vi
  .fn()
  .mockResolvedValue({ accumulated: false, karyawanNama: "BUDI", newJumlah: 500000 });
const mockUpdate = vi.fn().mockResolvedValue({ newSisa: 400000 });
vi.mock("../hooks", () => ({
  useCreateOrAccumulateKasbon: vi.fn(() => mockCreate),
  useUpdateKasbonJumlah: vi.fn(() => mockUpdate),
}));

import KasbonForm from "./KasbonForm";

const kList = [{ id: "k1", nama: "BUDI", tim: "jahit" }];
const existingRows = [];

beforeEach(() => {
  vi.clearAllMocks();
  mockCreate.mockResolvedValue({ accumulated: false, karyawanNama: "BUDI", newJumlah: 500000 });
  mockUpdate.mockResolvedValue({ newSisa: 400000 });
});

describe("KasbonForm — new", () => {
  it("renders Kasbon Baru title", () => {
    render(
      <KasbonForm
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText(/Kasbon Baru/i)).toBeInTheDocument();
  });

  it("shows error when no karyawan selected", async () => {
    render(
      <KasbonForm
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Pilih karyawan."));
  });

  it("shows error when jumlah is 0", async () => {
    render(
      <KasbonForm
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "BUDI" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Jumlah harus lebih dari 0."));
  });

  it("shows error when jumlah is above Rp 100.000.000", async () => {
    render(
      <KasbonForm
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "BUDI" }));
    const numInput = document.querySelector("input[data-number-field]")!;
    fireEvent.change(numInput, { target: { value: "100000001" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(
        "Jumlah terlalu besar. Maksimal Rp 100.000.000 per kasbon.",
      ),
    );
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it("saves plain rupiah when the typed amount shows separators", async () => {
    render(
      <KasbonForm
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "BUDI" }));
    const field = document.querySelector<HTMLInputElement>("input[data-number-field]")!;
    await userEvent.type(field, "1500000");
    expect(field).toHaveValue("1.500.000");
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(mockCreate).toHaveBeenCalledWith(expect.objectContaining({ jumlah: 1500000 })),
    );
  });

  it("calls createOrAccumulate on valid submit", async () => {
    const onSave = vi.fn();
    render(
      <KasbonForm
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={onSave}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "BUDI" }));
    const numInput = document.querySelector("input[data-number-field]")!;
    if (numInput) fireEvent.change(numInput, { target: { value: "500000" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockCreate).toHaveBeenCalled());
    expect(onSave).toHaveBeenCalled();
  });

  it("shows accumulated toast when accumulated=true", async () => {
    mockCreate.mockResolvedValueOnce({
      accumulated: true,
      karyawanNama: "BUDI",
      newJumlah: 1000000,
    });
    render(
      <KasbonForm
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "BUDI" }));
    const numInput = document.querySelector("input[data-number-field]")!;
    if (numInput) fireEvent.change(numInput, { target: { value: "500000" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(mockToast.success).toHaveBeenCalledWith(expect.stringContaining("Ditambahkan")),
    );
  });
});

describe("KasbonForm: name and amount are taps", () => {
  const people = [
    { id: "k3", nama: "CICI", tim: "qc" },
    { id: "k1", nama: "BUDI", tim: "jahit" },
    { id: "k2", nama: "ANI", tim: "jahit" },
  ];
  const rows = [{ id: "kb1", karyawan_id: "k3", status: "belum" }];
  function open() {
    render(
      <KasbonForm
        karyawanList={people as never}
        existingRows={rows as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
  }

  it("puts people who still owe first, then the teams", () => {
    open();
    const names = screen.getByRole("group", { name: "Siapa?" }).querySelectorAll("button");
    expect([...names].map((b) => b.textContent)).toEqual(["CICI", "ANI", "BUDI"]);
  });

  it("saves after three taps, without any typing", async () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "BUDI" }));
    expect(screen.queryByRole("button", { name: "ANI" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "500 rb" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockCreate).toHaveBeenCalledTimes(1));
    expect(mockCreate).toHaveBeenCalledWith({
      karyawanId: "k1",
      tanggal: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      jumlah: 500000,
      keterangan: null,
      existingRows: rows,
    });
  });

  it("the person can be changed again", () => {
    open();
    fireEvent.click(screen.getByRole("button", { name: "BUDI" }));
    fireEvent.click(screen.getByRole("button", { name: "Ganti orang" }));
    fireEvent.click(screen.getByRole("button", { name: "ANI" }));
    expect(screen.getByText("ANI")).toBeInTheDocument();
  });
});

describe("KasbonForm — edit", () => {
  const initial = { id: "kb1", karyawan_id: "k1", jumlah: 1000000, sisa: 700000 };

  it("renders Edit Kasbon title", () => {
    render(
      <KasbonForm
        initial={initial as never}
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText(/Edit Kasbon/i)).toBeInTheDocument();
  });

  it("calls updateKasbonJumlah on edit submit with new jumlah", async () => {
    const onSave = vi.fn();
    render(
      <KasbonForm
        initial={initial as never}
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={onSave}
        onClose={vi.fn()}
      />,
    );
    const numInput = document.querySelector("input[data-number-field]")!;
    if (numInput) fireEvent.change(numInput, { target: { value: "1200000" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockUpdate).toHaveBeenCalled());
    expect(onSave).toHaveBeenCalled();
  });
});

describe("KasbonForm — field interactions", () => {
  it("changes tanggal field", () => {
    render(
      <KasbonForm
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText("Tanggal pinjam: hari ini")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ganti tanggal pinjam" }));
    const dateInput = document.querySelector('input[type="date"]')!;
    fireEvent.change(dateInput, { target: { value: "2026-06-15" } });
    expect((dateInput as HTMLInputElement).value).toBe("2026-06-15");
  });

  it("changes keterangan field", () => {
    render(
      <KasbonForm
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    const ketInput = document.querySelector('input[type="text"]:not([data-number-field])')!;
    fireEvent.change(ketInput, { target: { value: "keperluan darurat" } });
    expect((ketInput as HTMLInputElement).value).toBe("keperluan darurat");
  });

  it("calls onClose when backdrop clicked", () => {
    const onClose = vi.fn();
    render(
      <KasbonForm
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={vi.fn()}
        onClose={onClose}
      />,
    );
    fireEvent.click(document.querySelector(".aurum-modal-scrim") as never);
    expect(onClose).toHaveBeenCalled();
  });

  it("shows accumulation warning when karyawan already has belum kasbon", () => {
    const withBelum = [{ id: "kb1", karyawan_id: "k1", status: "belum" }];
    render(
      <KasbonForm
        karyawanList={kList as never}
        existingRows={withBelum as never}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "BUDI" }));
    expect(screen.getByText(/ditambahkan ke kasbon itu/)).toBeInTheDocument();
  });

  it("shows jumlah fmtRp preview when jumlah entered in new mode", () => {
    render(
      <KasbonForm
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    const numInput = document.querySelector("input[data-number-field]")!;
    fireEvent.change(numInput, { target: { value: "250000" } });
    expect(screen.getByText("Simpan Rp250000")).toBeInTheDocument();
  });
});

describe("KasbonForm — edit mode edge cases", () => {
  const initial = { id: "kb1", karyawan_id: "k1", jumlah: 1000000, sisa: 700000 };

  it("uses initial.jumlah when jumlah field left empty in edit mode", async () => {
    const onSave = vi.fn();
    render(
      <KasbonForm
        initial={initial as never}
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={onSave}
        onClose={vi.fn()}
      />,
    );
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockUpdate).toHaveBeenCalled());
    expect(onSave).toHaveBeenCalled();
  });

  it("shows error when effJumlah < totalDibayar", async () => {
    render(
      <KasbonForm
        initial={initial as never}
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    const numInput = document.querySelector("input[data-number-field]")!;
    fireEvent.change(numInput, { target: { value: "100000" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(expect.stringContaining("tidak boleh kurang")),
    );
  });

  it("shows error toast when updateKasbonJumlah throws", async () => {
    mockUpdate.mockRejectedValueOnce(new Error("DB error"));
    render(
      <KasbonForm
        initial={initial as never}
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    const numInput = document.querySelector("input[data-number-field]")!;
    fireEvent.change(numInput, { target: { value: "1200000" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Kasbon belum tersimpan. DB error"),
    );
  });

  it("shows error toast when createOrAccumulate throws (new mode)", async () => {
    mockCreate.mockRejectedValueOnce(new Error("network fail"));
    render(
      <KasbonForm
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "BUDI" }));
    const numInput = document.querySelector("input[data-number-field]")!;
    fireEvent.change(numInput, { target: { value: "500000" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Kasbon belum tersimpan. network fail"),
    );
  });
});

describe("KasbonForm — Number(jumlah) || 0 false branch", () => {
  it("renders fmtRp(0) preview when jumlah is '0'", () => {
    render(
      <KasbonForm
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    const numInput = document.querySelector("input[data-number-field]")!;
    fireEvent.change(numInput, { target: { value: "0" } });
    expect(screen.getByText("Simpan Rp0")).toBeInTheDocument();
  });
});

describe("KasbonForm — tanggal default lokal (WIB)", () => {
  beforeEach(() => setWibClock(JAM_3_PAGI_WIB_SABTU));
  afterEach(() => restoreClock());

  it("jam 03.00 WIB pakai tanggal hari ini, bukan kemarin", () => {
    render(
      <KasbonForm
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Ganti tanggal pinjam" }));
    expect((document.querySelector('input[type="date"]') as HTMLInputElement).value).toBe(
      "2026-12-12",
    );
  });
});

describe("KasbonForm — Aurum buttons", () => {
  it("submits through the footer button and shows a busy state while saving", async () => {
    let finish;
    mockCreate.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = () => resolve({ accumulated: false, karyawanNama: "BUDI", newJumlah: 1000 });
      }),
    );
    const onSave = vi.fn();
    render(
      <KasbonForm
        karyawanList={kList as never}
        existingRows={existingRows}
        onSave={onSave}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "BUDI" }));
    fireEvent.change(document.querySelector("input[data-number-field]") as never, {
      target: { value: "1000" },
    });
    const simpan = screen.getByText("Simpan Rp1000").closest("button");
    expect(simpan!.getAttribute("form")).toBe("kasbon-form");
    fireEvent.submit(document.querySelector("form#kasbon-form") as never);

    const busy = await screen.findByText("Menyimpan...");
    expect(busy.closest("button")).toBeDisabled();
    expect(busy.closest("button")!.querySelector(".aurum-spinner")).not.toBeNull();
    expect(screen.getByText("Batal").closest("button")).toBeDisabled();

    finish();
    await waitFor(() => expect(onSave).toHaveBeenCalled());
  });
});
