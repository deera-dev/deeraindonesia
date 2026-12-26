import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn(), warn: vi.fn() },
}));

vi.mock("html-to-image", () => ({
  toPng: vi.fn().mockResolvedValue("data:image/png;base64,abc"),
}));
vi.mock("../hooks/useTsplPrinter", () => ({
  useTsplPrinter: vi.fn(() => ({
    printBle: vi.fn().mockResolvedValue(true),
    printImageBle: vi.fn().mockResolvedValue(true),
    busy: false,
    error: null,
    clearError: vi.fn(),
    progress: null,
    timing: "",
  })),
  LABEL_TYPES: {
    continuous: { label: "Continuous" },
    label: { label: "Label" },
  },
  PAPER_WIDTHS: {
    100: { label: "100mm", dots: 800 },
    78: { label: "78mm (Bawaan)", dots: 623 },
  },
  ESCPOS_PAPER_WIDTHS: {
    58: { label: "58mm", dots: 384 },
    80: { label: "80mm (Bawaan)", dots: 576 },
  },
  PRINTER_PROTOCOLS: {
    tspl: { label: "TSPL (printer label)" },
    escpos: { label: "ESC/POS (printer struk)" },
  },
  paperWidthsFor: (protocol) =>
    protocol === "escpos"
      ? { 58: { label: "58mm", dots: 384 }, 80: { label: "80mm (Bawaan)", dots: 576 } }
      : { 100: { label: "100mm", dots: 800 }, 78: { label: "78mm (Bawaan)", dots: 623 } },
  defaultPaperWidthFor: (protocol) => (protocol === "escpos" ? "80" : "78"),
  CROP_COLUMNS_DEFAULT: false,
}));
vi.mock("./StrukContent", () => ({
  default: ({ sale }) => <div data-testid="struk-content">{sale.buyer_name}</div>,
}));

import { toast } from "@deera/shared/features/toast/hooks";
import Struk from "./Struk";

const saleMock = {
  id: "s1",
  type: "sale",
  buyer_name: "BUDI",
  total: 100000,
  date: "2026-07-04",
  items: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  Object.assign(navigator, {
    share: undefined,
    canShare: undefined,
  });
});

async function mockPrinter(extra = {}) {
  const printImageBle = vi.fn().mockResolvedValue(true);
  const { useTsplPrinter } = await import("../hooks/useTsplPrinter");
  vi.mocked(useTsplPrinter).mockReturnValue({
    printImageBle,
    busy: false,
    error: null,
    clearError: vi.fn(),
    progress: null,
    ...extra,
  } as never);
  return { printImageBle };
}

describe("Struk", () => {
  it("returns null when sale is null", () => {
    const { container } = render(<Struk sale={null} onClose={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });

  it("renders StrukContent with sale data", () => {
    render(<Struk sale={saleMock} onClose={vi.fn()} />);
    expect(screen.getByTestId("struk-content")).toHaveTextContent("BUDI");
  });

  it("names the receipt by type", () => {
    const { rerender } = render(<Struk sale={saleMock} onClose={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Struk" })).toBeInTheDocument();
    rerender(<Struk sale={{ ...saleMock, type: "retur" }} onClose={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Struk Retur" })).toBeInTheDocument();
    rerender(<Struk sale={{ ...saleMock, type: "tukar_tambah" }} onClose={vi.fn()} />);
    expect(screen.getByRole("heading", { name: "Struk Tukar Tambah" })).toBeInTheDocument();
  });

  it("closes with the close button and the backdrop", () => {
    const onClose = vi.fn();
    const { container } = render(<Struk sale={saleMock} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    fireEvent.click(container.querySelector(".absolute.inset-0") as never);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("shows Print, Unduh Gambar and Kirim, and no printer options inside", () => {
    render(<Struk sale={saleMock} onClose={vi.fn()} />);
    for (const name of ["Print", "Unduh Gambar", "Kirim"]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
    expect(screen.queryByText("Halus")).not.toBeInTheDocument();
    expect(screen.queryByText(/TSPL|ESC\/POS/)).not.toBeInTheDocument();
  });

  it("downloads the receipt image", async () => {
    const { toPng } = await import("html-to-image");
    render(<Struk sale={saleMock} onClose={vi.fn()} />);
    const realCreate = document.createElement.bind(document);
    const link = { href: "", download: "", click: vi.fn() };
    const createEl = vi
      .spyOn(document, "createElement")
      .mockImplementation((tag, opts) => (tag === "a" ? (link as any) : realCreate(tag, opts)));
    fireEvent.click(screen.getByRole("button", { name: "Unduh Gambar" }));
    await waitFor(() => expect(link.click).toHaveBeenCalled());
    expect(toPng).toHaveBeenCalled();
    createEl.mockRestore();
  });

  it("shows a toast when download fails", async () => {
    const { toPng } = await import("html-to-image");
    const { act } = await import("@testing-library/react");
    vi.mocked(toPng).mockRejectedValueOnce(new Error("canvas error"));
    render(<Struk sale={saleMock} onClose={vi.fn()} />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Unduh Gambar" }));
    });
    expect(toast.error).toHaveBeenCalledWith(
      expect.stringContaining("Gagal mengunduh gambar struk"),
    );
  });

  it("sends with the phone's share menu when available", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      blob: vi.fn().mockResolvedValue(new Blob(["data"], { type: "image/png" })),
    });
    Object.assign(navigator, {
      share: vi.fn().mockResolvedValue(undefined),
      canShare: vi.fn().mockReturnValue(true),
    });
    render(<Struk sale={saleMock} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Kirim" }));
    await waitFor(() => expect(navigator.share).toHaveBeenCalled());
    (globalThis.fetch as any) = undefined;
  });

  it("falls back to WhatsApp Web without a share menu", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      blob: vi.fn().mockResolvedValue(new Blob(["data"], { type: "image/png" })),
    });
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<Struk sale={saleMock} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Kirim" }));
    await waitFor(
      () => expect(openSpy).toHaveBeenCalledWith("https://web.whatsapp.com", "_blank"),
      { timeout: 2000 },
    );
    openSpy.mockRestore();
    (globalThis.fetch as any) = undefined;
  });

  it("keeps the paper full width on a phone with a black background", () => {
    const { container } = render(<Struk sale={saleMock} onClose={vi.fn()} />);
    const paper = screen.getByTestId("struk-paper");
    expect(paper.style.maxWidth).toBe("100%");
    expect(paper.parentElement).toHaveClass("bg-black");
    expect(container.querySelector("#struk-wrapper")).toHaveClass("w-full", "h-[100dvh]");
  });
});

describe("Struk — printing with the saved printer settings", () => {
  it("prints with the defaults", async () => {
    const { printImageBle } = await mockPrinter();
    const { container } = render(<Struk sale={saleMock} onClose={vi.fn()} />);
    expect(container.querySelector("#struk-paper")).toHaveStyle({ width: "384px" });
    fireEvent.click(screen.getByRole("button", { name: "Print" }));
    await waitFor(() =>
      expect(printImageBle).toHaveBeenCalledWith("data:image/png;base64,abc", {
        labelType: "continuous",
        paperWidthMm: "78",
        algorithm: "dither",
        protocol: "tspl",
      }),
    );
    expect(await screen.findByText("Struk terkirim ke printer.")).toBeInTheDocument();
  });

  it("uses what was saved in Pengaturan Printer", async () => {
    localStorage.setItem("deera-printer-protocol", "escpos");
    localStorage.setItem("deera-paper-width", "58");
    localStorage.setItem("deera-img-algo", "binary");
    localStorage.setItem("deera-printer-crop-columns", "1");
    const { printImageBle } = await mockPrinter();
    render(<Struk sale={saleMock} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Print" }));
    await waitFor(() =>
      expect(printImageBle).toHaveBeenCalledWith("data:image/png;base64,abc", {
        labelType: "continuous",
        paperWidthMm: "58",
        algorithm: "binary",
        protocol: "escpos",
        cropColumns: true,
      }),
    );
  });

  it("makes the preview wider for 100mm paper", async () => {
    localStorage.setItem("deera-paper-width", "100");
    await mockPrinter();
    const { container } = render(<Struk sale={saleMock} onClose={vi.fn()} />);
    expect(container.querySelector("#struk-paper")).toHaveStyle({ width: "493px" });
  });

  it("opens Pengaturan Printer and prints with the new choice", async () => {
    const { printImageBle } = await mockPrinter();
    render(<Struk sale={saleMock} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Pengaturan printer" }));
    fireEvent.click(screen.getByRole("button", { name: "Tajam" }));
    fireEvent.click(screen.getByRole("button", { name: "Simpan Pengaturan" }));
    fireEvent.click(screen.getByRole("button", { name: "Print" }));
    await waitFor(() =>
      expect(printImageBle).toHaveBeenCalledWith(
        "data:image/png;base64,abc",
        expect.objectContaining({ algorithm: "binary" }),
      ),
    );
    expect(localStorage.getItem("deera-img-algo")).toBe("binary");
  });

  it("shows the printer problem in plain words", async () => {
    await mockPrinter({ error: "Struk belum tercetak. Pastikan printer menyala." });
    render(<Struk sale={saleMock} onClose={vi.fn()} />);
    expect(screen.getByText(/Struk belum tercetak/)).toBeInTheDocument();
  });

  it("covers the receipt with progress while sending", async () => {
    await mockPrinter({ busy: true, progress: { stage: "send", pct: 42 } });
    render(<Struk sale={saleMock} onClose={vi.fn()} />);
    const overlay = screen.getByTestId("print-overlay");
    expect(overlay).toHaveTextContent("42%");
    expect(overlay).toHaveTextContent("Mengirim ke printer");
  });

  it("has no overlay when not printing", async () => {
    await mockPrinter();
    render(<Struk sale={saleMock} onClose={vi.fn()} />);
    expect(screen.queryByTestId("print-overlay")).not.toBeInTheDocument();
  });
});

describe("Struk autoPrint", () => {
  it("langsung mencetak lalu menutup sendiri kalau berhasil", async () => {
    const { printImageBle } = await mockPrinter();
    const onClose = vi.fn();
    render(<Struk sale={saleMock as never} onClose={onClose} autoPrint />);
    await waitFor(() => expect(printImageBle).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(toast.success).toHaveBeenCalledWith("Struk dicetak.");
  });

  it("tetap terbuka kalau cetak gagal", async () => {
    const { printImageBle } = await mockPrinter();
    printImageBle.mockResolvedValue(false);
    const onClose = vi.fn();
    render(<Struk sale={saleMock as never} onClose={onClose} autoPrint />);
    await waitFor(() => expect(printImageBle).toHaveBeenCalledTimes(1));
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByTestId("struk-paper")).toBeInTheDocument();
  });

  it("tidak mencetak otomatis tanpa autoPrint", async () => {
    const { printImageBle } = await mockPrinter();
    render(<Struk sale={saleMock as never} onClose={vi.fn()} />);
    await new Promise((r) => setTimeout(r, 20));
    expect(printImageBle).not.toHaveBeenCalled();
  });
});
