import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../hooks", () => ({
  usePerKaryawanRincian: vi.fn(() => ({ perKaryawan: [], loading: false })),
}));
vi.mock("../utils", () => ({
  generateWAText: vi.fn(() => "WA_TEXT"),
  attachGasAtkToPerKaryawan: vi.fn((perKaryawan) => perKaryawan),
  findTambahanByLabel: vi.fn(() => null),
  BELI_GAS_LABEL: "Beli Gas",
  PERSIAPAN_ATK_LABEL: "Persiapan ATK",
}));
vi.mock("./GajianShareCard", () => ({
  default: React.forwardRef(function GajianShareCard(props, ref) {
    return (
      <div ref={ref as never} data-testid="share-card">
        ShareCard
      </div>
    );
  }),
}));

Object.assign(navigator, {
  clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
});

import ShareModal from "./ShareModal";

const gajian = { tanggal_sabtu: "2026-07-04", status: "draft" };
const totals = { gaji: 5000000 };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(navigator.clipboard.writeText).mockResolvedValue(undefined);
});

describe("ShareModal", () => {
  it("renders Bagikan Ringkasan title", () => {
    render(
      <ShareModal
        gajian={gajian as never}
        totals={totals as never}
        gajianId="g1"
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={0}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText("Bagikan")).toBeInTheDocument();
  });

  it("renders wa text in default teks tab", () => {
    render(
      <ShareModal
        gajian={gajian as never}
        totals={totals as never}
        gajianId="g1"
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={0}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText("WA_TEXT")).toBeInTheDocument();
  });

  it("calls onClose when Tutup clicked", () => {
    const onClose = vi.fn();
    render(
      <ShareModal
        gajian={gajian as never}
        totals={totals as never}
        gajianId="g1"
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={0}
        onClose={onClose}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("calls onClose when backdrop clicked", () => {
    const onClose = vi.fn();
    render(
      <ShareModal
        gajian={gajian as never}
        totals={totals as never}
        gajianId="g1"
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={0}
        onClose={onClose}
      />,
    );
    fireEvent.click(document.querySelector(".aurum-modal-scrim") as never);
    expect(onClose).toHaveBeenCalled();
  });

  it("copies wa text when Salin Teks clicked", async () => {
    render(
      <ShareModal
        gajian={gajian as never}
        totals={totals as never}
        gajianId="g1"
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={0}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText("Salin Teks"));
    await waitFor(() => expect(navigator.clipboard.writeText).toHaveBeenCalled());
    expect(screen.getByText("Tersalin")).toBeInTheDocument();
  });

  it("opens WA link when Buka di WA clicked", () => {
    const openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
    render(
      <ShareModal
        gajian={gajian as never}
        totals={totals as never}
        gajianId="g1"
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={0}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByText("Buka di WA"));
    expect(openSpy).toHaveBeenCalledWith(expect.stringContaining("wa.me"), "_blank");
    openSpy.mockRestore();
  });

  it("switches to gambar tab", () => {
    render(
      <ShareModal
        gajian={gajian as never}
        totals={totals as never}
        gajianId="g1"
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={0}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Gambar" }));
    expect(screen.getByTestId("share-card")).toBeInTheDocument();
  });

  it("shows Unduh PNG button in gambar tab", () => {
    render(
      <ShareModal
        gajian={gajian as never}
        totals={totals as never}
        gajianId="g1"
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={0}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Gambar" }));
    expect(screen.getByText("Unduh Gambar")).toBeInTheDocument();
  });

  it("attaches Beli Gas/Persiapan ATK to perKaryawan via attachGasAtkToPerKaryawan", async () => {
    const { attachGasAtkToPerKaryawan, findTambahanByLabel, BELI_GAS_LABEL, PERSIAPAN_ATK_LABEL } =
      await import("../utils");
    vi.mocked(findTambahanByLabel).mockImplementation((tambahan, label) =>
      label === BELI_GAS_LABEL
        ? { label, jumlah: 100000 }
        : label === PERSIAPAN_ATK_LABEL
          ? { label, jumlah: 600000 }
          : null,
    );
    render(
      <ShareModal
        gajian={gajian as never}
        totals={totals as never}
        gajianId="g1"
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={0}
        onClose={vi.fn()}
      />,
    );
    expect(attachGasAtkToPerKaryawan).toHaveBeenCalledWith([], { beliGas: 100000, atk: 600000 });
  });
});

vi.mock("html-to-image", () => ({
  toPng: vi.fn().mockResolvedValue("data:image/png;base64,ABC"),
}));

describe("ShareModal — tab switching back to teks", () => {
  it("clicking Teks WA tab while on gambar switches back", async () => {
    render(
      <ShareModal
        gajian={gajian as never}
        totals={totals as never}
        gajianId="g1"
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={0}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Gambar" }));
    expect(screen.getByTestId("share-card")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Teks WA" }));
    expect(screen.getByText("WA_TEXT")).toBeInTheDocument();
    expect(screen.queryByTestId("share-card")).not.toBeInTheDocument();
  });
});

describe("ShareModal — downloadImage", () => {
  it("calls toPng and triggers download on Unduh PNG click", async () => {
    const { toPng } = await import("html-to-image");
    render(
      <ShareModal
        gajian={gajian as never}
        totals={totals as never}
        gajianId="g1"
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={0}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Gambar" }));
    const fakeLink = { href: "", download: "", click: vi.fn() };
    const createSpy = vi.spyOn(document, "createElement").mockReturnValueOnce(fakeLink as never);
    fireEvent.click(screen.getByText("Unduh Gambar"));
    await waitFor(() => expect(toPng).toHaveBeenCalled());
    expect(toPng).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ backgroundColor: "#ffffff" }),
    );
    createSpy.mockRestore();
  });

  it("shows Memproses while generating", async () => {
    const { toPng } = await import("html-to-image");
    let resolveCapture;
    vi.mocked(toPng).mockReturnValueOnce(
      new Promise((res) => {
        resolveCapture = res;
      }),
    );
    render(
      <ShareModal
        gajian={gajian as never}
        totals={totals as never}
        gajianId="g1"
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={0}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Gambar" }));
    fireEvent.click(screen.getByText("Unduh Gambar"));
    await waitFor(() => expect(screen.getByText("Memproses...")).toBeInTheDocument());
    resolveCapture("data:image/png;base64,ABC");
  });
});

describe("ShareModal — shareImage", () => {
  beforeEach(() => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      blob: vi.fn().mockResolvedValue(new Blob(["img"], { type: "image/png" })),
    });
  });
  afterEach(() => {
    (globalThis.fetch as any) = undefined;
  });

  it("calls navigator.share when canShare returns true", async () => {
    const { toPng } = await import("html-to-image");
    Object.assign(navigator, {
      canShare: vi.fn().mockReturnValue(true),
      share: vi.fn().mockResolvedValue(undefined),
    });
    render(
      <ShareModal
        gajian={gajian as never}
        totals={totals as never}
        gajianId="g1"
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={0}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Gambar" }));
    fireEvent.click(screen.getByText("Bagikan Gambar"));
    await waitFor(() => expect(toPng).toHaveBeenCalled());
    await waitFor(() => expect(navigator.share).toHaveBeenCalled());
    Object.assign(navigator, { canShare: undefined, share: undefined });
  });

  it("falls back to download when canShare is false", async () => {
    const { toPng } = await import("html-to-image");
    Object.assign(navigator, { canShare: vi.fn().mockReturnValue(false), share: undefined });
    render(
      <ShareModal
        gajian={gajian as never}
        totals={totals as never}
        gajianId="g1"
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={0}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Gambar" }));
    const fakeLink = { href: "", download: "", click: vi.fn() };
    const createSpy = vi.spyOn(document, "createElement").mockReturnValueOnce(fakeLink as never);
    fireEvent.click(screen.getByText("Bagikan Gambar"));
    await waitFor(() => expect(toPng).toHaveBeenCalled());
    createSpy.mockRestore();
    Object.assign(navigator, { canShare: undefined });
  });

  it("does not throw on AbortError during share", async () => {
    const { toPng } = await import("html-to-image");
    const abortErr = new DOMException("User cancelled", "AbortError");
    Object.assign(navigator, {
      canShare: vi.fn().mockReturnValue(true),
      share: vi.fn().mockRejectedValue(abortErr),
    });
    render(
      <ShareModal
        gajian={gajian as never}
        totals={totals as never}
        gajianId="g1"
        tambahan={[]}
        pettycash="0"
        kasbonDeds={[]}
        totalRequest={0}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Gambar" }));
    expect(() => fireEvent.click(screen.getByText("Bagikan Gambar"))).not.toThrow();
    await waitFor(() => expect(toPng).toHaveBeenCalled());
    Object.assign(navigator, { canShare: undefined, share: undefined });
  });
});
