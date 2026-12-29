import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TagihanShareModal from "./TagihanShareModal";

vi.mock("html-to-image", () => ({
  toPng: vi.fn(),
}));

import { toPng } from "html-to-image";

const groups = [
  {
    bulan: "2024-03",
    total: 50000,
    items: [
      {
        id: 1,
        nama_bahan: "Wolfis",
        motif: null,
        tanggal: "2024-02-01",
        jumlah: 5,
        satuan: "yard",
        jatuh_tempo: "2024-03-15",
        total_harga: 50000,
        harga_satuan: 10000,
      },
    ],
  },
  {
    bulan: "2024-04",
    total: 30000,
    items: [
      {
        id: 2,
        nama_bahan: "Sifon",
        motif: "Bunga",
        tanggal: "2024-02-15",
        jumlah: 3,
        satuan: "yard",
        jatuh_tempo: "2024-04-01",
        total_harga: 30000,
        harga_satuan: 10000,
      },
    ],
  },
];

const mockWriteText = vi.fn().mockResolvedValue(undefined);
const FAKE_BLOB = new Blob(["png-bytes"], { type: "image/png" });

beforeEach(() => {
  vi.clearAllMocks();
  mockWriteText.mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    writable: true,
    value: { writeText: mockWriteText },
  });
  vi.spyOn(window, "open").mockImplementation(() => null);
  vi.mocked(toPng).mockReset().mockResolvedValue("data:image/png;base64,TESTDATA");
  globalThis.fetch = vi.fn().mockResolvedValue({ blob: () => Promise.resolve(FAKE_BLOB) });
});

afterEach(() => {
  vi.restoreAllMocks();
  delete (globalThis.navigator as any).share;
  delete (globalThis.navigator as any).canShare;
});

const pickMenu = async (label: string) => {
  await userEvent.click(screen.getByRole("button", { name: "Cara bagikan lain" }));
  await userEvent.click(await screen.findByRole("menuitem", { name: label }));
};
const month = (name: RegExp) => screen.getByRole("button", { name });

describe("TagihanShareModal", () => {
  it("offers the WhatsApp text folded under the picture", () => {
    render(<TagihanShareModal groups={groups as never} onClose={() => {}} />);
    expect(screen.getByText("Isi teks WhatsApp")).toBeInTheDocument();
  });

  it("shows the picture that gets shared", () => {
    render(<TagihanShareModal groups={groups as never} onClose={() => {}} />);
    expect(screen.getByText("Wolfis")).toBeInTheDocument();
  });

  it("shows waText content in pre (mengandung teks unik dari generateTagihanWA)", async () => {
    render(<TagihanShareModal groups={groups as never} onClose={() => {}} />);
    await userEvent.click(screen.getByText("Isi teks WhatsApp"));
    expect(screen.getByText(/TAGIHAN BAHAN BAKU/)).toBeInTheDocument();
  });

  it("calls onClose when x is clicked", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<TagihanShareModal groups={groups as never} onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("calls onClose when backdrop is clicked", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<TagihanShareModal groups={groups as never} onClose={onClose} />);
    await user.click(screen.getByRole("dialog").parentElement!.firstElementChild!);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("copies the text and says so", async () => {
    userEvent.setup();
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: mockWriteText },
    });
    render(<TagihanShareModal groups={groups as never} onClose={() => {}} />);
    await pickMenu("Salin teks");
    expect(mockWriteText).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("Teksnya udah disalin.")).toBeInTheDocument();
  });

  it("opens WA link when Bagikan teks is chosen", async () => {
    render(<TagihanShareModal groups={groups as never} onClose={() => {}} />);
    await pickMenu("Bagikan teks ke WhatsApp");
    expect(window.open).toHaveBeenCalledWith(expect.stringContaining("wa.me"), "_blank");
  });

  it("'Unduh gambar' memanggil toPng & trigger anchor.click() dgn filename tagihan-bahan.png", async () => {
    let capturedAnchor = null;
    const origCreate = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation((tag) => {
      const el = origCreate(tag);
      if (tag === "a") (capturedAnchor as any) = el;
      return el;
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    render(<TagihanShareModal groups={groups as never} onClose={() => {}} />);
    await pickMenu("Unduh gambar");

    await waitFor(() => expect(toPng).toHaveBeenCalledTimes(1));
    await waitFor(() => expect((capturedAnchor as any)?.download).toBe("tagihan-bahan.png"));
  });

  it("'Bagikan Gambar' pakai navigator.share kalau tersedia & bisa file", async () => {
    const shareMock = vi.fn().mockResolvedValue(undefined);
    globalThis.navigator.canShare = vi.fn().mockReturnValue(true);
    globalThis.navigator.share = shareMock;

    const user = userEvent.setup();
    render(<TagihanShareModal groups={groups as never} onClose={() => {}} />);
    await user.click(screen.getByText("Bagikan Gambar"));

    await waitFor(() => expect(shareMock).toHaveBeenCalledTimes(1));
    expect(shareMock.mock.calls[0][0].files[0].name).toBe("tagihan-bahan.png");
  });

  it("'Bagikan Gambar' fallback ke unduh langsung kalau navigator.share tidak tersedia", async () => {
    let capturedAnchor = null;
    const origCreate = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation((tag) => {
      const el = origCreate(tag);
      if (tag === "a") (capturedAnchor as any) = el;
      return el;
    });
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    delete (globalThis.navigator as any).share;
    delete (globalThis.navigator as any).canShare;

    const user = userEvent.setup();
    render(<TagihanShareModal groups={groups as never} onClose={() => {}} />);
    await user.click(screen.getByText("Bagikan Gambar"));

    await waitFor(() => expect((capturedAnchor as any)?.download).toBe("tagihan-bahan.png"));
  });

  it("AbortError dari navigator.share (user batal) tidak melempar error", async () => {
    const abortErr = new Error("aborted");
    abortErr.name = "AbortError";
    globalThis.navigator.canShare = vi.fn().mockReturnValue(true);
    globalThis.navigator.share = vi.fn().mockRejectedValue(abortErr);

    const user = userEvent.setup();
    render(<TagihanShareModal groups={groups as never} onClose={() => {}} />);
    await user.click(screen.getByText("Bagikan Gambar"));

    await waitFor(() => expect(screen.getByText("Bagikan Gambar")).not.toBeDisabled());
  });

  it("starts with every month chosen, with its total", () => {
    render(<TagihanShareModal groups={groups as never} onClose={() => {}} />);
    expect(month(/^Mar 2024, Rp 50\.000/)).toHaveAttribute("aria-pressed", "true");
    expect(month(/^Apr 2024, Rp 30\.000/)).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Wolfis")).toBeInTheDocument();
    expect(screen.getAllByText(/Sifon/).length).toBeGreaterThan(0);
  });

  it("leaves a month out and puts it back", async () => {
    const user = userEvent.setup();
    render(<TagihanShareModal groups={groups as never} onClose={() => {}} />);
    await user.click(month(/^Mar 2024/));
    expect(screen.queryByText("Wolfis")).not.toBeInTheDocument();
    expect(screen.getAllByText(/Sifon/).length).toBeGreaterThan(0);
    await user.click(month(/^Mar 2024/));
    expect(screen.getByText("Wolfis")).toBeInTheDocument();
  });

  it("can't share when no month is chosen", async () => {
    const user = userEvent.setup();
    render(<TagihanShareModal groups={groups as never} onClose={() => {}} />);
    await user.click(month(/^Mar 2024/));
    await user.click(month(/^Apr 2024/));
    expect(screen.getByText("Pilih minimal satu bulan.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Bagikan Gambar" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Cara bagikan lain" })).not.toBeInTheDocument();
  });

  it("bagikan teks HANYA menyertakan bulan yang dipilih", async () => {
    const user = userEvent.setup();
    render(<TagihanShareModal groups={groups as never} onClose={() => {}} />);
    await user.click(month(/^Apr 2024/));
    await pickMenu("Bagikan teks ke WhatsApp");
    const waUrl = vi.mocked(window.open).mock.calls[0][0];
    expect(decodeURIComponent(waUrl as never)).toContain("Wolfis");
    expect(decodeURIComponent(waUrl as never)).not.toContain("Sifon");
  });
});
