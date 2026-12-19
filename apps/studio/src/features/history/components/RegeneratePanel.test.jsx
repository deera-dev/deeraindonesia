import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRegenerate = vi.fn();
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
    <button type="button" onClick={() => onChange("https://img/ref.jpg")}>
      Upload {label}
    </button>
  ),
}));
vi.mock("../hooks", async () => {
  const utils = await vi.importActual("../utils");
  return {
    ...utils,
    useRegenerate: () => ({ regenerate: mockRegenerate, regenerating: false }),
  };
});

import { RegeneratePanel } from "./RegeneratePanel";

const gen = { id: "g1", image_role: "utama", variant_warna: null, status: "completed" };

function submit() {
  fireEvent.click(screen.getByRole("button", { name: "Generate Ulang" }));
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("RegeneratePanel", () => {
  it("re-rolls without a note after confirming the cost", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockRegenerate.mockResolvedValueOnce({ generationSetId: "s1" });
    render(<RegeneratePanel gen={gen} setId="s1" onClose={vi.fn()} />);
    submit();
    await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
    const { description } = mockConfirm.mock.calls[0][0];
    expect(description).toContain("hasil acak");
    expect(description).toContain("Foto lain di set ini tidak ikut");
    expect(description).toContain("2.685");
    expect(mockRegenerate).toHaveBeenCalledWith({
      generationId: "g1",
      note: undefined,
      referenceImageUrls: [],
      lockGarment: false,
    });
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/generate", search: { set: "s1" } });
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("sends the note and references", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockRegenerate.mockResolvedValueOnce({ generationSetId: "s1" });
    render(<RegeneratePanel gen={gen} setId="s1" onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Catatan perbaikan (boleh kosong)"), {
      target: { value: " kerah terlalu tinggi " },
    });
    fireEvent.click(screen.getByText("Upload Referensi 2"));
    submit();
    await waitFor(() => expect(mockRegenerate).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0].description).toContain("catatan perbaikanmu");
    expect(mockRegenerate).toHaveBeenCalledWith({
      generationId: "g1",
      note: "kerah terlalu tinggi",
      referenceImageUrls: ["https://img/ref.jpg"],
      lockGarment: false,
    });
  });

  it("locks the product when asked, only with a note and an existing photo", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockRegenerate.mockResolvedValueOnce({ generationSetId: "s1" });
    render(
      <RegeneratePanel
        gen={{ ...gen, output_image_url: "https://img/old.png" }}
        setId="s1"
        onClose={vi.fn()}
      />,
    );
    const box = screen.getByRole("checkbox", { name: /Kunci produk/ });
    expect(box).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Catatan perbaikan (boleh kosong)"), {
      target: { value: "background lebih terang" },
    });
    fireEvent.click(box);
    submit();
    await waitFor(() => expect(mockRegenerate).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0].description).toContain("produknya tidak diubah");
    expect(mockRegenerate.mock.calls[0][0].lockGarment).toBe(true);
  });

  it("asks for a note when only references are given", () => {
    render(<RegeneratePanel gen={gen} setId="s1" onClose={vi.fn()} />);
    fireEvent.click(screen.getByText("Upload Referensi 1"));
    expect(
      screen.getByText("Tulis catatan perbaikan supaya foto referensinya bisa dipakai."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generate Ulang" })).toBeDisabled();
  });

  it("does nothing when the confirm is cancelled", async () => {
    mockConfirm.mockResolvedValueOnce(false);
    render(<RegeneratePanel gen={gen} setId="s1" onClose={vi.fn()} />);
    submit();
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockRegenerate).not.toHaveBeenCalled();
  });

  it("shows the server error", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockRegenerate.mockRejectedValueOnce(new Error("Set ini masih diproses."));
    render(<RegeneratePanel gen={gen} setId="s1" onClose={vi.fn()} />);
    submit();
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Set ini masih diproses."));
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("closes", () => {
    const onClose = vi.fn();
    render(<RegeneratePanel gen={gen} setId="s1" onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    expect(onClose).toHaveBeenCalled();
  });
});
