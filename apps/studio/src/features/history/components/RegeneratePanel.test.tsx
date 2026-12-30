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
const mockPresets = vi.fn(() => []);
vi.mock("../../presets", () => ({
  useBackgroundPresets: () => ({ presets: mockPresets(), loading: false, error: null }),
}));
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return {
    ...utils,
    useRegenerate: () => ({ regenerate: mockRegenerate, regenerating: false }),
  };
});

import { RegeneratePanel } from "./RegeneratePanel";

const gen = { id: "g1", image_role: "utama", variant_warna: null as unknown, status: "completed" };

function submit() {
  fireEvent.click(screen.getByRole("button", { name: /^Generate Ulang/ }));
}

function openExtras() {
  fireEvent.click(screen.getByRole("button", { name: /^Opsi lain/ }));
}

beforeEach(() => {
  vi.clearAllMocks();
  mockPresets.mockReturnValue([]);
});

describe("RegeneratePanel", () => {
  it("re-rolls without a note after confirming the cost", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockRegenerate.mockResolvedValueOnce({ generationSetId: "s1" });
    render(<RegeneratePanel gen={gen as never} setId="s1" onClose={vi.fn()} />);
    expect(screen.getByText(/Rp 2.685/)).toBeInTheDocument();
    submit();
    await waitFor(() => expect(mockNavigate).toHaveBeenCalled());
    const { description } = mockConfirm.mock.calls[0][0];
    expect(description).toContain("background-nya tetap sama");
    expect(description).toContain("Foto lain di set ini tidak ikut");
    expect(description).toContain("2.685");
    expect(mockRegenerate).toHaveBeenCalledWith({
      generationId: "g1",
      note: undefined,
      referenceImageUrls: [],
      lockGarment: false,
      background: { mode: "keep" },
      usePin: false,
    });
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/generate", search: { set: "s1" } });
    expect(mockToast.success).toHaveBeenCalled();
  });

  it("sends the note and references", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockRegenerate.mockResolvedValueOnce({ generationSetId: "s1" });
    render(<RegeneratePanel gen={gen as never} setId="s1" onClose={vi.fn()} />);
    fireEvent.change(screen.getByLabelText(/Apa yang mau dibenerin/), {
      target: { value: " kerah terlalu tinggi " },
    });
    openExtras();
    fireEvent.click(screen.getByText("Upload Referensi 2"));
    submit();
    await waitFor(() => expect(mockRegenerate).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0].description).toContain("catatan perbaikanmu");
    expect(mockRegenerate).toHaveBeenCalledWith({
      generationId: "g1",
      note: "kerah terlalu tinggi",
      referenceImageUrls: ["https://img/ref.jpg"],
      lockGarment: false,
      background: { mode: "keep" },
      usePin: false,
    });
  });

  it("starts the pin choice from the set and sends a change", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockRegenerate.mockResolvedValueOnce({ generationSetId: "s1" });
    render(<RegeneratePanel gen={gen as never} setId="s1" initialUsePin onClose={vi.fn()} />);
    expect(screen.getByRole("button", { name: /^Opsi lain/ })).toHaveTextContent("Pakai pin");
    openExtras();
    const box = screen.getByRole("checkbox", { name: /Pakai pin DEERA/ });
    expect(box).toBeChecked();
    fireEvent.click(box);
    submit();
    await waitFor(() => expect(mockRegenerate).toHaveBeenCalled());
    expect(mockRegenerate.mock.calls[0][0].usePin).toBe(false);
  });

  it("locks the product when asked, only with a note and an existing photo", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockRegenerate.mockResolvedValueOnce({ generationSetId: "s1" });
    render(
      <RegeneratePanel
        gen={{ ...gen, output_image_url: "https://img/old.png" } as never}
        setId="s1"
        onClose={vi.fn()}
      />,
    );
    const box = screen.getByRole("checkbox", { name: /Ubah yang ditulis aja/ });
    expect(box).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Apa yang mau dibenerin/), {
      target: { value: "background lebih terang" },
    });
    fireEvent.click(box);
    submit();
    await waitFor(() => expect(mockRegenerate).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0].description).toContain(
      "bagian lain di foto ini tetap sama",
    );
    expect(mockRegenerate.mock.calls[0][0].lockGarment).toBe(true);
    expect(mockRegenerate.mock.calls[0][0].background).toBeUndefined();
  });

  it("starts on the same background and recommends the runway preset", async () => {
    mockPresets.mockReturnValue([
      { id: "p1", name: "Butik", is_active: true } as never,
      { id: "p2", name: "Fashion Show Runway", is_active: true } as never,
      { id: "p3", name: "Lama", is_active: false } as never,
    ]);
    mockConfirm.mockResolvedValueOnce(true);
    mockRegenerate.mockResolvedValueOnce({ generationSetId: "s1" });
    render(<RegeneratePanel gen={gen as never} setId="s1" onClose={vi.fn()} />);
    openExtras();
    expect(screen.getByRole("button", { name: "Tetap sama" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "Pilih Gaya" }));
    const runway = screen.getByRole("button", { name: /Fashion Show Runway/ });
    expect(runway).toHaveAttribute("aria-pressed", "true");
    expect(runway).toHaveTextContent("Disarankan");
    expect(screen.queryByRole("button", { name: "Lama" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Butik" }));
    submit();
    await waitFor(() => expect(mockRegenerate).toHaveBeenCalled());
    expect(mockRegenerate.mock.calls[0][0].background).toEqual({ mode: "preset", presetId: "p1" });
  });

  it("asks for a random background only when that is chosen", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockRegenerate.mockResolvedValueOnce({ generationSetId: "s1" });
    render(<RegeneratePanel gen={gen as never} setId="s1" onClose={vi.fn()} />);
    const extras = screen.getByRole("button", { name: /^Opsi lain/ });
    expect(extras).toHaveTextContent("Background tetap");
    openExtras();
    fireEvent.click(screen.getByRole("button", { name: "Acak" }));
    submit();
    await waitFor(() => expect(mockRegenerate).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0].description).toContain("diganti acak");
    expect(mockRegenerate.mock.calls[0][0].background).toEqual({ mode: "random" });
  });

  it("offers no styles when there are no active presets", () => {
    render(<RegeneratePanel gen={gen as never} setId="s1" onClose={vi.fn()} />);
    openExtras();
    expect(screen.getByRole("button", { name: "Tetap sama" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pilih Gaya" })).not.toBeInTheDocument();
  });

  it("asks for a note when only references are given", () => {
    render(<RegeneratePanel gen={gen as never} setId="s1" onClose={vi.fn()} />);
    openExtras();
    fireEvent.click(screen.getByText("Upload Referensi 1"));
    expect(
      screen.getByText("Tulis catatan perbaikan supaya foto referensinya bisa dipakai."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Generate Ulang/ })).toBeDisabled();
  });

  it("does nothing when the confirm is cancelled", async () => {
    mockConfirm.mockResolvedValueOnce(false);
    render(<RegeneratePanel gen={gen as never} setId="s1" onClose={vi.fn()} />);
    submit();
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockRegenerate).not.toHaveBeenCalled();
  });

  it("shows the server error", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockRegenerate.mockRejectedValueOnce(new Error("Set ini masih diproses."));
    render(<RegeneratePanel gen={gen as never} setId="s1" onClose={vi.fn()} />);
    submit();
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Set ini masih diproses."));
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("goes back to the photo without generating", () => {
    const onClose = vi.fn();
    render(<RegeneratePanel gen={gen as never} setId="s1" onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    expect(onClose).toHaveBeenCalled();
    expect(mockConfirm).not.toHaveBeenCalled();
    expect(mockRegenerate).not.toHaveBeenCalled();
  });
});
