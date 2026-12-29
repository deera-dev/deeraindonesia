import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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
vi.mock("../utils", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils")>()),
  PETTYCASH_KATEGORI_OPTIONS: ["Operasional", "ATK"],
}));
const mockSave = vi.fn().mockResolvedValue(undefined);
vi.mock("../hooks", () => ({ useSavePettycash: vi.fn(() => mockSave) }));

import PettycashForm from "./PettycashForm";

beforeEach(() => {
  vi.clearAllMocks();
  mockSave.mockResolvedValue(undefined);
});

describe("PettycashForm", () => {
  it("renders form", () => {
    render(<PettycashForm onSave={vi.fn()} onClose={vi.fn()} />);
    expect(document.querySelector("form")).toBeInTheDocument();
  });

  it("shows error when jumlah = 0 on submit", async () => {
    render(<PettycashForm onSave={vi.fn()} onClose={vi.fn()} />);
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Jumlah harus lebih dari 0."));
  });

  it("calls savePettycash on valid submit and shows success", async () => {
    const onSave = vi.fn();
    render(<PettycashForm onSave={onSave} onClose={vi.fn()} />);
    const numInput = document.querySelector("input[data-number-field]")!;
    if (numInput) fireEvent.change(numInput, { target: { value: "50000" } });
    fireEvent.click(screen.getByRole("button", { name: "ATK" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSave).toHaveBeenCalled());
    expect(onSave).toHaveBeenCalled();
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("shows error toast when save throws", async () => {
    mockSave.mockRejectedValueOnce(new Error("fail"));
    render(<PettycashForm onSave={vi.fn()} onClose={vi.fn()} />);
    const numInput = document.querySelector("input[data-number-field]")!;
    if (numInput) fireEvent.change(numInput, { target: { value: "50000" } });
    fireEvent.click(screen.getByRole("button", { name: "ATK" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Petty cash belum tersimpan. fail"),
    );
  });

  it("calls onClose on backdrop click", () => {
    const onClose = vi.fn();
    render(<PettycashForm onSave={vi.fn()} onClose={onClose} />);
    fireEvent.click(document.querySelector(".aurum-modal-scrim") as never);
    expect(onClose).toHaveBeenCalled();
  });

  it("shows isi ulang in toast when jenis=isi", async () => {
    render(<PettycashForm onSave={vi.fn()} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Ganti tanggal atau jenis" }));
    fireEvent.click(screen.getByText("Isi saldo"));
    fireEvent.change(document.querySelector("input[data-number-field]")!, {
      target: { value: "50000" },
    });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(mockToast.success).toHaveBeenCalledWith(expect.stringContaining("Isi ulang")),
    );
  });
});

describe("PettycashForm — edit mode", () => {
  const editInitial = {
    id: "pc1",
    tanggal: "2026-07-01",
    jenis: "keluar",
    kategori: "ATK",
    jumlah: 100000,
  };

  it("shows Edit Petty Cash title", () => {
    render(<PettycashForm initial={editInitial as never} onSave={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText("Edit Petty Cash")).toBeInTheDocument();
  });

  it("shows fmtRp preview using initial.jumlah when form.jumlah empty", () => {
    render(<PettycashForm initial={editInitial as never} onSave={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText("Simpan Rp100000")).toBeInTheDocument();
  });

  it("submits with diperbarui in toast", async () => {
    const onSave = vi.fn();
    render(<PettycashForm initial={editInitial as never} onSave={onSave} onClose={vi.fn()} />);
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(mockToast.success).toHaveBeenCalledWith(expect.stringContaining("diperbarui")),
    );
    expect(onSave).toHaveBeenCalled();
  });

  it("uses initial.keterangan fallback when form.keterangan is empty", async () => {
    const onSave = vi.fn();
    const init = { ...editInitial, keterangan: "prev ket" };
    render(<PettycashForm initial={init} onSave={onSave} onClose={vi.fn()} />);
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(mockSave).toHaveBeenCalledWith(
        expect.objectContaining({ keterangan: "prev ket" }),
        expect.anything(),
      ),
    );
  });
});

describe("PettycashForm: angka dulu", () => {
  const amount = () => screen.getByLabelText("Berapa?");
  const rows = [
    { jenis: "keluar", kategori: "ATK", keterangan: "Lakban" },
    { jenis: "keluar", kategori: "ATK", keterangan: "Plastik" },
    { jenis: "keluar", kategori: "ATK", keterangan: "Plastik" },
    { jenis: "keluar", kategori: "Operasional", keterangan: "Listrik" },
  ] as never;

  it("starts in the amount, and saves after the amount and one chip", async () => {
    render(<PettycashForm rows={rows} onSave={vi.fn()} onClose={vi.fn()} />);
    expect(amount()).toHaveFocus();
    fireEvent.change(amount(), { target: { value: "35000" } });
    fireEvent.click(screen.getByRole("button", { name: "ATK" }));
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
    expect(mockSave).toHaveBeenCalledWith(
      {
        tanggal: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
        jenis: "keluar",
        kategori: "ATK",
        keterangan: null,
        jumlah: 35000,
      },
      null,
    );
  });

  it("asks what it was for instead of guessing", async () => {
    render(<PettycashForm onSave={vi.fn()} onClose={vi.fn()} />);
    fireEvent.change(amount(), { target: { value: "35000" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Pilih dulu buat apa."));
    expect(mockSave).not.toHaveBeenCalled();
  });

  it("a top up needs no category and keeps the one it always had", async () => {
    render(<PettycashForm jenis="isi" onSave={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByRole("dialog", { name: "Isi saldo" })).toBeInTheDocument();
    fireEvent.change(amount(), { target: { value: "500000" } });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(mockSave).toHaveBeenCalledWith(
        expect.objectContaining({ jenis: "isi", kategori: "Operasional", jumlah: 500000 }),
        null,
      ),
    );
  });

  it("offers the notes used most in that category", async () => {
    render(<PettycashForm rows={rows} onSave={vi.fn()} onClose={vi.fn()} />);
    expect(screen.queryByText("Plastik")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "ATK" }));
    const notes = screen.getByRole("group", { name: "Keterangan yang sering dipakai" });
    expect([...notes.querySelectorAll("button")].map((b) => b.textContent)).toEqual([
      "Plastik",
      "Lakban",
    ]);
    fireEvent.click(screen.getByText("Lakban"));
    expect(screen.getByLabelText("Keterangan, boleh kosong")).toHaveValue("Lakban");
  });

  it("Simpan & lagi keeps the form open and empty for the next one", async () => {
    const onSave = vi.fn();
    render(<PettycashForm onSave={onSave} onClose={vi.fn()} />);
    fireEvent.change(amount(), { target: { value: "35000" } });
    fireEvent.click(screen.getByRole("button", { name: "ATK" }));
    fireEvent.click(screen.getByText("Simpan & lagi"));
    await waitFor(() => expect(mockSave).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(amount()).toHaveValue(""));
    expect(onSave).not.toHaveBeenCalled();
  });

  it("Enter in a field presses the normal Simpan, not Simpan & lagi", () => {
    render(<PettycashForm onSave={vi.fn()} onClose={vi.fn()} />);
    const form = document.querySelector("form") as HTMLFormElement;
    const pressedByEnter = [...form.elements].find(
      (el) => el instanceof HTMLButtonElement && el.type === "submit",
    );
    expect(pressedByEnter).toHaveTextContent(/^Simpan$/);
  });

  it("an existing entry can be deleted from its form", () => {
    const onDelete = vi.fn();
    render(
      <PettycashForm
        initial={{ id: "pc1", jenis: "keluar", kategori: "ATK", jumlah: 1000 } as never}
        onSave={vi.fn()}
        onDelete={onDelete}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText("Hapus"));
    expect(onDelete).toHaveBeenCalled();
  });
});

describe("PettycashForm — onChange handlers", () => {
  it("tanggal onChange updates form state", () => {
    render(<PettycashForm onSave={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText("Hari ini, pengeluaran")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Ganti tanggal atau jenis" }));
    const dateInput = screen.getByLabelText("Tanggal");
    fireEvent.change(dateInput, { target: { value: "2026-08-01" } });
    expect(dateInput).toHaveValue("2026-08-01");
  });

  it("kategori onChange updates form state", () => {
    render(<PettycashForm onSave={vi.fn()} onClose={vi.fn()} />);
    const chip = screen.getByRole("button", { name: "ATK" });
    expect(chip).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(chip);
    expect(chip).toHaveAttribute("aria-pressed", "true");
  });

  it("keterangan onChange updates form state", () => {
    render(<PettycashForm onSave={vi.fn()} onClose={vi.fn()} />);
    const ket = document.querySelector('input[type="text"]:not([data-number-field])')!;
    fireEvent.change(ket, { target: { value: "test ket" } });
    expect(ket).toHaveValue("test ket");
  });

  it("keterangan.trim() truthy path in payload", async () => {
    const onSave = vi.fn();
    render(<PettycashForm onSave={onSave} onClose={vi.fn()} />);
    const ket = document.querySelector('input[type="text"]:not([data-number-field])')!;
    fireEvent.click(screen.getByRole("button", { name: "Operasional" }));
    fireEvent.change(ket, { target: { value: "bayar listrik" } });
    fireEvent.change(document.querySelector("input[data-number-field]")!, {
      target: { value: "50000" },
    });
    fireEvent.submit(document.querySelector("form") as never);
    await waitFor(() =>
      expect(mockSave).toHaveBeenCalledWith(
        expect.objectContaining({ keterangan: "bayar listrik" }),
        null,
      ),
    );
  });
});

describe("PettycashForm — rJumlah=0 branch", () => {
  it("no fmtRp preview shown when rJumlah=0 (empty form, no initial)", () => {
    render(<PettycashForm onSave={vi.fn()} onClose={vi.fn()} />);
    expect(screen.queryByText(/Simpan Rp/)).toBeNull();
  });
});

describe("PettycashForm — tanggal default lokal (WIB)", () => {
  beforeEach(() => setWibClock(JAM_3_PAGI_WIB_SABTU));
  afterEach(() => restoreClock());

  it("jam 03.00 WIB pakai tanggal hari ini, bukan kemarin", () => {
    render(<PettycashForm onSave={vi.fn()} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Ganti tanggal atau jenis" }));
    expect((document.querySelector('input[type="date"]') as HTMLInputElement).value).toBe(
      "2026-12-12",
    );
  });
});

describe("PettycashForm — Aurum buttons", () => {
  it("links the footer Simpan button to the form and shows a busy state", async () => {
    let finish;
    mockSave.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = () => resolve(undefined);
      }),
    );
    const onSave = vi.fn();
    render(<PettycashForm onSave={onSave} onClose={vi.fn()} />);
    fireEvent.change(document.querySelector("input[data-number-field]") as never, {
      target: { value: "50000" },
    });
    fireEvent.click(screen.getByRole("button", { name: "ATK" }));
    expect(screen.getByText("Simpan Rp50000").closest("button")!.getAttribute("form")).toBe(
      "pettycash-form",
    );
    fireEvent.submit(document.querySelector("form#pettycash-form") as never);
    const busy = await screen.findByText("Menyimpan...");
    expect(busy.closest("button")).toBeDisabled();
    expect(screen.getByText("Simpan & lagi").closest("button")).toBeDisabled();
    finish();
    await waitFor(() => expect(onSave).toHaveBeenCalled());
  });
});
