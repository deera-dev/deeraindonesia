import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAddSeri = vi.fn();
const mockConfirm = vi.fn();
const mockNavigate = vi.fn();
const mockColors = vi.fn(() => [] as string[]);
const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("@deera/shared/lib/mediaUpload", () => ({
  uploadMedia: async (file: File) => ({ url: `https://img/${file.name}` }),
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
