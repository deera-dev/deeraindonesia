import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockAddSeri = vi.fn();
const mockConfirm = vi.fn();
const mockNavigate = vi.fn();
const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));

vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mockNavigate }));
vi.mock("../../../shared/components/ui/ConfirmDialog", () => ({
  confirmDialog: (...args) => mockConfirm(...args),
}));
vi.mock("../../../shared/components/ui/ImageUploadField", () => ({
  ImageUploadField: ({ label, onChange }) => (
    <button type="button" onClick={() => onChange(`https://img/${label}.jpg`)}>
      Upload {label}
    </button>
  ),
}));
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return { ...utils, useAddSeri: () => ({ addSeri: mockAddSeri, adding: false }) };
});

import { AddSeriPanel } from "./AddSeriPanel";

const set = { id: "s1", status: "completed" };

function addWarna(name) {
  fireEvent.change(screen.getByLabelText("Nama warna seri baru"), { target: { value: name } });
  fireEvent.click(screen.getByRole("button", { name: /Tambah/ }));
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AddSeriPanel", () => {
  it("keeps the submit button disabled until a photo is uploaded", () => {
    render(<AddSeriPanel set={set as never} onClose={vi.fn()} />);
    addWarna("maroon");
    expect(screen.getByText("Upload maroon")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buat Foto Seri" })).toBeDisabled();
    expect(screen.getByText("Upload foto flat-lay untuk tiap warna dulu.")).toBeInTheDocument();
  });

  it("blocks a duplicate colour", () => {
    render(<AddSeriPanel set={set as never} onClose={vi.fn()} />);
    addWarna("Hitam");
    fireEvent.change(screen.getByLabelText("Nama warna seri baru"), { target: { value: "HITAM" } });
    expect(screen.getByRole("button", { name: /Tambah/ })).toBeDisabled();
  });

  it("removes a colour", () => {
    render(<AddSeriPanel set={set as never} onClose={vi.fn()} />);
    addWarna("Navy");
    fireEvent.click(screen.getByRole("button", { name: "Hapus warna Navy" }));
    expect(screen.queryByText("Upload Navy")).not.toBeInTheDocument();
  });

  it("asks with the cost, then adds and opens the progress page", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockAddSeri.mockResolvedValueOnce({ generationSetId: "s1" });
    render(<AddSeriPanel set={set as never} onClose={vi.fn()} />);
    addWarna("Navy");
    fireEvent.click(screen.getByText("Upload Navy"));
    fireEvent.click(screen.getByRole("button", { name: "Buat Foto Seri" }));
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
    render(
      <AddSeriPanel
        set={{ ...set, product_images: { usePin: true } } as never}
        onClose={vi.fn()}
      />,
    );
    const box = screen.getByRole("checkbox", { name: /Pakai pin DEERA/ });
    expect(box).toBeChecked();
    fireEvent.click(box);
    addWarna("Navy");
    fireEvent.click(screen.getByText("Upload Navy"));
    fireEvent.click(screen.getByRole("button", { name: "Buat Foto Seri" }));
    await waitFor(() => expect(mockAddSeri).toHaveBeenCalled());
    expect(mockAddSeri.mock.calls[0][0].usePin).toBe(false);
  });

  it("does nothing when the confirm is cancelled", async () => {
    mockConfirm.mockResolvedValueOnce(false);
    render(<AddSeriPanel set={set as never} onClose={vi.fn()} />);
    addWarna("Navy");
    fireEvent.click(screen.getByText("Upload Navy"));
    fireEvent.click(screen.getByRole("button", { name: "Buat Foto Seri" }));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockAddSeri).not.toHaveBeenCalled();
  });

  it("shows the server error", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockAddSeri.mockRejectedValueOnce(new Error("Set ini masih diproses."));
    render(<AddSeriPanel set={set as never} onClose={vi.fn()} />);
    addWarna("Navy");
    fireEvent.click(screen.getByText("Upload Navy"));
    fireEvent.click(screen.getByRole("button", { name: "Buat Foto Seri" }));
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Set ini masih diproses."));
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("closes", () => {
    const onClose = vi.fn();
    render(<AddSeriPanel set={set as never} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });
});
