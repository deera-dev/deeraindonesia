import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
const mockGroup = vi.hoisted(() => vi.fn());
const mockStartCombo = vi.hoisted(() => vi.fn(async () => "c1"));
const products = vi.hoisted(() => [
  { kode: "D-01", nama: "Gamis Osaka", image: "https://img/1.jpg", detail: [], warna_images: null },
  {
    kode: "D-02",
    nama: "Mukena Kyoto",
    image: "https://img/2.jpg",
    detail: [],
    warna_images: null,
  },
  { kode: "D-03", nama: "Gamis Nara", image: null, detail: [], warna_images: null },
]);

vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../freeform", () => ({
  useStartComboPhoto: () => ({ startCombo: mockStartCombo, startingCombo: false }),
}));
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return {
    ...utils,
    useProductSearch: () => ({ products, loading: false, error: null }),
    useSuggestGroupStoryboard: () => ({ suggestGroup: mockGroup, suggestingGroup: false }),
  };
});
vi.mock("./SceneSlot", () => ({
  SceneSlot: ({ id, label, draft, disabled, onStart, onUse }) => (
    <div>
      <p>{`${label} ${draft?.label ?? "-"} ${draft?.scene ?? ""} ${disabled ? "off" : "on"}`}</p>
      <button type="button" onClick={() => onStart(`scene ${id}`)}>
        mulai {id}
      </button>
      <button type="button" onClick={() => onUse(`https://img/${id}.png`)}>
        pakai {id}
      </button>
    </div>
  ),
}));

import { GroupComboPanel } from "./GroupComboPanel";

function renderPanel() {
  const onUse = vi.fn();
  const onClose = vi.fn();
  render(
    <GroupComboPanel
      mainProduct={products[0]}
      theme="brand_story"
      notes="Lebaran"
      onUse={onUse}
      onClose={onClose}
    />,
  );
  return { onUse, onClose };
}

beforeEach(() => vi.clearAllMocks());

describe("GroupComboPanel", () => {
  it("needs a second product with a photo before generating", () => {
    renderPanel();
    expect(screen.getByText("Pilih minimal 2 produk yang punya foto utama.")).toBeInTheDocument();
    expect(screen.getByText("Foto gabungan 1 - off")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Buat Alur Cerita dari AI" })).toBeDisabled();
  });

  it("adds products, warns about a product without a photo, and removes it again", () => {
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /D-03/ }));
    expect(
      screen.getByText("D-03 belum punya foto utama, jadi tidak ikut digabung."),
    ).toBeInTheDocument();
    expect(screen.getByText("Foto gabungan 1 - off")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hapus D-03" }));
    expect(screen.queryByText(/belum punya foto utama/)).toBeNull();
  });

  it("combines the main photos of the chosen products", () => {
    const { onUse } = renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /D-02/ }));
    expect(screen.getByText("Foto gabungan 1 - on")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "mulai group-scene-0" }));
    expect(mockStartCombo).toHaveBeenCalledWith({
      sourceImageUrls: ["https://img/1.jpg", "https://img/2.jpg"],
      sceneDescription: "scene group-scene-0",
    });
    fireEvent.click(screen.getByRole("button", { name: "pakai group-scene-0" }));
    expect(onUse).toHaveBeenCalledWith("https://img/group-scene-0.png");
  });

  it("fills the scenes from the group storyboard", async () => {
    mockGroup.mockResolvedValueOnce({
      scenes: [
        { label: "Berkumpul", sceneIdea: "gathering" },
        { label: "Tertawa", sceneIdea: "laughing" },
      ],
    });
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /D-02/ }));
    fireEvent.change(screen.getByLabelText("Jumlah foto"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "Buat Alur Cerita dari AI" }));
    await waitFor(() =>
      expect(screen.getByText("Foto gabungan 2 Tertawa laughing on")).toBeInTheDocument(),
    );
    expect(mockGroup).toHaveBeenCalledWith({
      productKodes: ["D-01", "D-02"],
      theme: "brand_story",
      extraNotes: "Lebaran",
      sceneCount: 2,
    });
    expect(screen.queryByText(/Foto gabungan 3/)).toBeNull();
  });

  it("shows the AI error and closes", async () => {
    mockGroup.mockRejectedValueOnce(new Error("Alur cerita gagal dibuat. Coba lagi."));
    const { onClose } = renderPanel();
    fireEvent.click(screen.getByRole("button", { name: /D-02/ }));
    fireEvent.click(screen.getByRole("button", { name: "Buat Alur Cerita dari AI" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Alur cerita gagal dibuat. Coba lagi."),
    );
    fireEvent.click(screen.getByRole("button", { name: "Tutup foto gabungan" }));
    expect(onClose).toHaveBeenCalled();
  });
});
