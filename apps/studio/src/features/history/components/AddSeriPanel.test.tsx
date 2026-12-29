import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAddSeri = vi.fn();
const mockConfirm = vi.fn();
const mockNavigate = vi.fn();
const mockColors = vi.fn(() => [] as string[]);
const mockUpload = vi.hoisted(() => vi.fn());
const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("@deera/shared/lib/mediaUpload", () => ({
  uploadMedia: (file: File) => mockUpload(file),
  friendlyMediaErrorMessage: () => "Upload gagal.",
}));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mockNavigate }));
vi.mock("../../../shared/components/ui/ConfirmDialog", () => ({
  confirmDialog: (...args) => mockConfirm(...args),
}));
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return {
    ...utils,
    useAddSeri: () => ({ addSeri: mockAddSeri, adding: false }),
    useProductColors: () => mockColors(),
  };
});

import { AddSeriPanel } from "./AddSeriPanel";

const set = {
  id: "s1",
  status: "completed",
  product_kode: "D-01",
  ai_generations: [{ image_role: "seri", variant_warna: "MAROON" }],
};

function open(over = {}) {
  render(<AddSeriPanel set={{ ...set, ...over } as never} />);
  fireEvent.click(screen.getByRole("button", { name: /Tambah warna seri/ }));
}

function typeWarna(name) {
  fireEvent.click(screen.getByRole("button", { name: "Warna lain" }));
  fireEvent.change(screen.getByLabelText("Nama warna seri baru"), { target: { value: name } });
}

function addWarna(name) {
  typeWarna(name);
  fireEvent.click(screen.getByRole("button", { name: "Tambah" }));
}

async function fill(warna) {
  fireEvent.change(screen.getByLabelText(`Foto ${warna}`), {
    target: { files: [new File(["x"], `${warna}.jpg`, { type: "image/jpeg" })] },
  });
  await screen.findByAltText(warna);
}

const submit = () => fireEvent.click(screen.getByRole("button", { name: "Buat Foto Seri" }));

beforeEach(() => {
  vi.clearAllMocks();
  mockColors.mockReturnValue([]);
  mockUpload.mockImplementation(async (file: File) => ({ url: `https://img/${file.name}` }));
});

describe("AddSeriPanel", () => {
  it("offers the product colours that have no photo yet", async () => {
    mockColors.mockReturnValue(["HITAM", "MAROON", "NAVY"]);
    mockConfirm.mockResolvedValueOnce(true);
    mockAddSeri.mockResolvedValueOnce({ generationSetId: "s1" });
    open();
    expect(screen.queryByLabelText("Foto MAROON")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Foto HITAM")).toBeInTheDocument();
    await fill("NAVY");
    submit();
    await waitFor(() =>
      expect(mockAddSeri).toHaveBeenCalledWith({
        setId: "s1",
        seriEntries: [{ warna: "NAVY", image: "https://img/NAVY.jpg" }],
        usePin: false,
      }),
    );
  });

  it("leaves out the main colour, and names the risk when it is typed anyway", async () => {
    mockColors.mockReturnValue(["HITAM", "MAROON", "NAVY"]);
    mockConfirm.mockResolvedValueOnce(false);
    open({ ai_generations: [{ image_role: "utama", variant_warna: null }] });
    expect(screen.queryByLabelText("Foto HITAM")).not.toBeInTheDocument();
    expect(screen.getByText(/HITAM nggak ada di sini/)).toBeInTheDocument();
    addWarna("hitam");
    await fill("hitam");
    submit();
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0]).toMatchObject({
      description: expect.stringMatching(/HITAM kayaknya udah jadi foto utama.*dua kali.*5\.370/),
      confirmLabel: "Udah dicek, buat foto",
    });
    expect(mockAddSeri).not.toHaveBeenCalled();
  });

  it("asks to check the main photo when its colour is not known for sure", async () => {
    mockColors.mockReturnValue(["HITAM", "MAROON", "NAVY"]);
    mockConfirm.mockResolvedValueOnce(false);
    open({
      ai_generations: [
        { image_role: "utama", variant_warna: null },
        { image_role: "seri", variant_warna: "HITAM" },
      ],
    });
    await fill("NAVY");
    submit();
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0].description).toMatch(/Kalau warnanya NAVY, kamu bayar/);
  });

  it("waits for a running upload before paying or removing", async () => {
    mockColors.mockReturnValue(["NAVY"]);
    open();
    addWarna("Khaki");
    await fill("NAVY");
    let finish: (v: { url: string }) => void = () => {};
    mockUpload.mockReturnValueOnce(new Promise((r) => (finish = r)));
    fireEvent.change(screen.getByLabelText("Foto Khaki"), {
      target: { files: [new File(["x"], "k.jpg", { type: "image/jpeg" })] },
    });
    expect(screen.getByRole("button", { name: "Buat Foto Seri" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Hapus warna Khaki" })).toBeDisabled();
    finish({ url: "https://img/k.jpg" });
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Buat Foto Seri" })).toBeEnabled(),
    );
  });

  it("never starts from filling a box alone, and forgets a removed photo", async () => {
    mockColors.mockReturnValue(["NAVY"]);
    open();
    await fill("NAVY");
    expect(mockConfirm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Hapus foto NAVY" }));
    expect(screen.getByRole("button", { name: "Buat Foto Seri" })).toBeDisabled();
    expect(mockAddSeri).not.toHaveBeenCalled();
  });

  it("keeps the submit button disabled until a photo is uploaded", () => {
    open();
    addWarna("maroon");
    expect(screen.getByLabelText("Foto maroon")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buat Foto Seri" })).toBeDisabled();
    expect(screen.getByText("Upload foto flat-lay untuk tiap warna dulu.")).toBeInTheDocument();
  });

  it("blocks a duplicate colour", () => {
    open();
    addWarna("Hitam");
    typeWarna("HITAM");
    expect(screen.getByRole("button", { name: "Tambah" })).toBeDisabled();
  });

  it("removes a colour", () => {
    open();
    addWarna("Navy");
    fireEvent.click(screen.getByRole("button", { name: "Hapus warna Navy" }));
    expect(screen.queryByLabelText("Foto Navy")).not.toBeInTheDocument();
  });

  it("asks with the cost, then adds and opens the progress page", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockAddSeri.mockResolvedValueOnce({ generationSetId: "s1" });
    open();
    addWarna("Navy");
    await fill("Navy");
    submit();
    await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0].title).toBe("Tambah 1 warna seri (2 foto)?");
    expect(mockConfirm.mock.calls[0][0].description).toContain("5.370");
    expect(mockAddSeri).toHaveBeenCalledWith({
      setId: "s1",
      seriEntries: [{ warna: "Navy", image: "https://img/Navy.jpg" }],
      usePin: false,
    });
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/generate", search: { set: "s1" } });
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("starts the pin choice from the set and sends a change", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockAddSeri.mockResolvedValueOnce({ generationSetId: "s1" });
    open({ product_images: { usePin: true } });
    const box = screen.getByRole("checkbox", { name: /Pakai pin DEERA/ });
    expect(box).toBeChecked();
    fireEvent.click(box);
    addWarna("Navy");
    await fill("Navy");
    submit();
    await waitFor(() => expect(mockAddSeri).toHaveBeenCalled());
    expect(mockAddSeri.mock.calls[0][0].usePin).toBe(false);
  });

  it("does nothing when the confirm is cancelled", async () => {
    mockConfirm.mockResolvedValueOnce(false);
    open();
    addWarna("Navy");
    await fill("Navy");
    submit();
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockAddSeri).not.toHaveBeenCalled();
  });

  it("shows the server error", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockAddSeri.mockRejectedValueOnce(new Error("Set ini masih diproses."));
    open();
    addWarna("Navy");
    await fill("Navy");
    submit();
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Set ini masih diproses."));
    expect(mockNavigate).not.toHaveBeenCalled();
  });
});
