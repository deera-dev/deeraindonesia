import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
const mockStoryboard = vi.hoisted(() => vi.fn());
const mockStartMarketing = vi.hoisted(() => vi.fn(async () => "m1"));

vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return {
    ...utils,
    useSuggestStoryboard: () => ({
      suggestStoryboard: mockStoryboard,
      suggestingStoryboard: false,
    }),
  };
});
vi.mock("../../freeform", () => ({
  useStartMarketingPhoto: () => ({ startMarketing: mockStartMarketing, startingMarketing: false }),
}));
vi.mock("./SceneSlot", () => ({
  SceneSlot: ({ id, previewUrl, draft, onChange, onStart, onUse }) => {
    const index = id.split("-").pop();
    return (
      <div>
        <p>{`slot ${index} ${previewUrl} ${draft?.label ?? "-"} ${draft?.scene ?? ""}`}</p>
        <button type="button" onClick={() => onChange(`edit ${index}`)}>
          ubah {index}
        </button>
        <button type="button" onClick={() => onStart(`scene ${index}`)}>
          mulai {index}
        </button>
        <button type="button" onClick={() => onUse(`https://img/new-${index}.png`)}>
          pakai {index}
        </button>
      </div>
    );
  },
}));

import { MarketingPhotoPanel } from "./MarketingPhotoPanel";

function renderPanel(photos = ["https://img/a.jpg", "https://img/b.jpg"]) {
  const onUse = vi.fn();
  const onClose = vi.fn();
  render(
    <MarketingPhotoPanel
      photos={photos}
      productKode="D-01"
      theme="promo"
      notes="Lebaran"
      onUse={onUse}
      onClose={onClose}
    />,
  );
  return { onUse, onClose };
}

beforeEach(() => vi.clearAllMocks());

describe("MarketingPhotoPanel", () => {
  it("fills every photo from one storyboard", async () => {
    mockStoryboard.mockResolvedValueOnce({
      scenes: [
        { label: "Bersiap", sceneIdea: "morning" },
        { label: "Berangkat", sceneIdea: "walking" },
      ],
    });
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "Buat Alur Cerita dari AI" }));
    await waitFor(() =>
      expect(screen.getByText("slot 1 https://img/b.jpg Berangkat walking")).toBeInTheDocument(),
    );
    expect(screen.getByText("slot 0 https://img/a.jpg Bersiap morning")).toBeInTheDocument();
    expect(mockStoryboard).toHaveBeenCalledWith({
      productKode: "D-01",
      theme: "promo",
      extraNotes: "Lebaran",
      sceneCount: 2,
    });
  });

  it("keeps the label when the scene is edited and passes the chosen photo up", () => {
    const { onUse } = renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "ubah 0" }));
    expect(screen.getByText("slot 0 https://img/a.jpg - edit 0")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "pakai 1" }));
    expect(onUse).toHaveBeenCalledWith("https://img/b.jpg", "https://img/new-1.png");
  });

  it("starts the marketing photo from that slot's original photo", () => {
    renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "mulai 1" }));
    expect(mockStartMarketing).toHaveBeenCalledWith({
      sourceImageUrl: "https://img/b.jpg",
      sceneDescription: "scene 1",
    });
  });

  it("keeps working from the original photo and replaces the last result on a second use", () => {
    const { onUse } = renderPanel();
    fireEvent.click(screen.getByRole("button", { name: "pakai 0" }));
    fireEvent.click(screen.getByRole("button", { name: "pakai 0" }));
    expect(onUse).toHaveBeenNthCalledWith(1, "https://img/a.jpg", "https://img/new-0.png");
    expect(onUse).toHaveBeenNthCalledWith(2, "https://img/new-0.png", "https://img/new-0.png");
    expect(screen.getByText(/slot 0 https:\/\/img\/a.jpg/)).toBeInTheDocument();
  });

  it("names the button for a single photo and shows AI errors", async () => {
    mockStoryboard.mockRejectedValueOnce(new Error("Alur cerita gagal dibuat. Coba lagi."));
    const { onClose } = renderPanel(["https://img/a.jpg"]);
    fireEvent.click(screen.getByRole("button", { name: "Saran Suasana dari AI" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Alur cerita gagal dibuat. Coba lagi."),
    );
    fireEvent.click(screen.getByRole("button", { name: "Tutup foto marketing" }));
    expect(onClose).toHaveBeenCalled();
  });
});
