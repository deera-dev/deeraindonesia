import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ poses: [], models: [] }));

vi.mock("../hooks", async () => vi.importActual<Record<string, unknown>>("../utils"));
vi.mock("../../models", () => ({
  useModels: () => ({ models: state.models, loading: false, error: null }),
}));
vi.mock("../../poses", () => ({
  usePoses: () => ({ poses: state.poses, loading: false, error: null }),
}));
vi.mock("../../presets", () => ({
  useBackgroundPresets: () => ({
    presets: [
      { id: "bg1", name: "Lounge Marmer", is_active: true, reference_image_url: "bg1.jpg" },
      { id: "bg2", name: "Nonaktif", is_active: false, reference_image_url: null },
    ],
  }),
  useAccessoryPresets: () => ({
    presets: [
      { id: "a1", category: "tas", name: "Tas Kulit", is_active: true },
      { id: "a2", category: "kalung", name: "Kalung Emas", is_active: true },
    ],
  }),
}));

import { LookCard } from "./LookCard";
import { fakeApi } from "./testApi";

const front = {
  id: "p1",
  name: "Berdiri",
  reference_image_url: "p1.jpg",
  is_active: true,
  is_back_view: false,
};
const back = { ...front, id: "p3", name: "Belakang", is_back_view: true };

beforeEach(() => {
  state.poses = [];
  state.models = [];
});

function openSheet() {
  fireEvent.click(screen.getByRole("button", { name: /model, pose|model dan pose/i }));
}

describe("LookCard", () => {
  it("asks to add a model when none exist", () => {
    render(<LookCard api={fakeApi() as never} />);
    expect(screen.getByText(/Belum ada model aktif/)).toBeInTheDocument();
  });

  it("picks a model and a pose from photos, and warns without a back pose", () => {
    state.models = [
      { id: "m1", name: "Aisyah" },
      { id: "m2", name: "Nisa" },
    ] as never;
    state.poses = [front, { ...front, id: "p9", name: "Lama", is_active: false }] as never;
    const api = fakeApi({ modelId: "m1", poseId: "p1" });
    render(<LookCard api={api as never} />);
    expect(screen.getByText("Aisyah, Berdiri")).toBeInTheDocument();
    expect(screen.getByText(/Belum ada Pose Belakang/)).toBeInTheDocument();
    openSheet();
    expect(screen.queryByRole("button", { name: "Lama" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Nisa" }));
    expect(api.setModel).toHaveBeenCalledWith("m2");
    fireEvent.click(screen.getByRole("button", { name: "Berdiri" }));
    expect(api.setPose).toHaveBeenCalledWith("p1");
  });

  it("keeps the pose when the chosen model is tapped again", () => {
    state.models = [{ id: "m1", name: "Aisyah" }] as never;
    state.poses = [front, back] as never;
    const api = fakeApi({ modelId: "m1", poseId: "p1" });
    render(<LookCard api={api as never} />);
    openSheet();
    fireEvent.click(screen.getByRole("button", { name: "Aisyah" }));
    expect(api.setModel).not.toHaveBeenCalled();
  });

  it("picks the first front pose when none is chosen", () => {
    state.models = [{ id: "m1", name: "Aisyah" }] as never;
    state.poses = [back, front] as never;
    const api = fakeApi({ modelId: "m1" });
    render(<LookCard api={api as never} />);
    expect(api.setPose).toHaveBeenCalledWith("p1");
  });

  it("keeps the remembered pose when it still exists", () => {
    state.models = [{ id: "m1", name: "Aisyah" }] as never;
    state.poses = [front, back] as never;
    const api = fakeApi({ modelId: "m1", poseId: "p3" });
    render(<LookCard api={api as never} />);
    expect(api.setPose).not.toHaveBeenCalled();
  });

  it("drops a remembered model that is no longer active", () => {
    state.models = [{ id: "m2", name: "Nisa" }] as never;
    const api = fakeApi({ modelId: "m1", poseId: "p1" });
    render(<LookCard api={api as never} />);
    expect(api.setModel).toHaveBeenCalledWith("");
  });
});

describe("LookCard style", () => {
  it("sums up the style and changes it from photos", () => {
    const api = fakeApi({
      backgroundMode: "preset",
      backgroundPresetId: "bg1",
      accessoryPresetIds: ["a1"],
    });
    render(<LookCard api={api as never} />);
    expect(screen.getByText("Lounge Marmer, 1 aksesoris")).toBeInTheDocument();
    openSheet();
    fireEvent.click(screen.getByRole("radio", { name: "Gaya" }));
    expect(screen.queryByText("Nonaktif")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lounge Marmer" }));
    expect(api.setBackgroundPreset).toHaveBeenCalledWith("bg1");
    fireEvent.click(screen.getByRole("button", { name: "Otomatis" }));
    expect(api.setBackgroundMode).toHaveBeenCalledWith("auto");
    expect(screen.getByRole("button", { name: /Tas Kulit/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: /Kalung Emas/ }));
    expect(api.toggleAccessory).toHaveBeenCalledWith("a2");
    fireEvent.click(screen.getByRole("checkbox", { name: /Pakai pin DEERA/ }));
    expect(api.setUsePin).toHaveBeenCalledWith(true);
  });
});
