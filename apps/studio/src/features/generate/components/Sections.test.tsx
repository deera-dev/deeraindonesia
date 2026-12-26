import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ products: [], poses: [], models: [] }));

vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return {
    ...utils,
    useProductSearch: () => ({ products: state.products, searching: false, error: null }),
  };
});
vi.mock("../../models", () => ({
  useModels: () => ({ models: state.models, loading: false, error: null }),
}));
vi.mock("../../poses", () => ({
  usePoses: () => ({ poses: state.poses, loading: false, error: null }),
}));
vi.mock("../../presets", () => ({
  useBackgroundPresets: () => ({
    presets: [
      { id: "bg1", name: "Lounge Marmer", is_active: true },
      { id: "bg2", name: "Nonaktif", is_active: false },
    ],
  }),
  useAccessoryPresets: () => ({
    presets: [
      { id: "a1", category: "tas", name: "Tas Kulit", is_active: true },
      { id: "a2", category: "kalung", name: "Kalung Emas", is_active: true },
    ],
  }),
}));
vi.mock("../../../shared/components/ui/ImageUploadField", () => ({
  ImageUploadField: ({ label, onChange }) => (
    <button type="button" onClick={() => onChange(`url-${label}`)}>
      upload {label}
    </button>
  ),
}));

import { FlatLaySection } from "./FlatLaySection";
import { ModelPoseSection } from "./ModelPoseSection";
import { ProductSection } from "./ProductSection";
import { SeriSection } from "./SeriSection";
import { StyleSection } from "./StyleSection";
import { fakeApi } from "./testApi";

beforeEach(() => {
  state.products = [];
  state.poses = [];
  state.models = [];
});

describe("ModelPoseSection", () => {
  it("asks to add a model when none exist", () => {
    render(<ModelPoseSection api={fakeApi() as never} />);
    expect(screen.getByText(/Belum ada model aktif/)).toBeInTheDocument();
  });

  it("picks a model and a pose, and warns without a back pose", () => {
    state.models = [{ id: "m1", name: "Aisyah" } as never];
    state.poses = [
      {
        id: "p1",
        name: "Berdiri",
        reference_image_url: "p1.jpg",
        is_active: true,
        is_back_view: false,
      } as never,
      {
        id: "p9",
        name: "Lama",
        reference_image_url: "p9.jpg",
        is_active: false,
        is_back_view: false,
      } as never,
    ];
    const api = fakeApi({ modelId: "m1" });
    render(<ModelPoseSection api={api as never} />);
    fireEvent.change(screen.getByLabelText("Model"), { target: { value: "m1" } });
    expect(api.setModel).toHaveBeenCalledWith("m1");
    expect(screen.getByText(/belum punya Pose Belakang/)).toBeInTheDocument();
    expect(screen.queryByAltText("Lama")).not.toBeInTheDocument();
    fireEvent.click(screen.getByAltText("Berdiri"));
    expect(api.setPose).toHaveBeenCalledWith("p1");
  });
});

describe("ProductSection", () => {
  it("selects a product and then shows its warna choices", () => {
    state.products = [
      { kode: "D-07-OSK", nama: "Gamis Osaka", warna: ["HITAM", "MERAH"], image: null } as never,
    ];
    const api = fakeApi();
    const { rerender } = render(<ProductSection api={api as never} />);
    fireEvent.click(screen.getByText("D-07-OSK"));
    expect(api.selectProduct).toHaveBeenCalledWith(state.products[0]);
    rerender(
      <ProductSection
        api={
          { ...api, form: { ...api.form, productKode: "D-07-OSK", productWarna: "HITAM" } } as never
        }
      />,
    );
    expect(screen.getByText(/Terpilih/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Warna foto utama"), { target: { value: "MERAH" } });
    expect(api.setProductWarna).toHaveBeenCalledWith("MERAH");
  });

  it("switches to sampel mode and hides the product list", () => {
    const api = fakeApi({ pickerMode: "sampel" });
    render(<ProductSection api={api as never} />);
    expect(screen.queryByLabelText("Cari produk")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Produk Jadi"));
    expect(api.setPickerMode).toHaveBeenCalledWith("produk");
  });

  it("says when no product matches", () => {
    render(<ProductSection api={fakeApi() as never} />);
    expect(screen.getByText("Produk tidak ditemukan.")).toBeInTheDocument();
  });
});

describe("FlatLaySection", () => {
  it("uploads into the matching slot", () => {
    const api = fakeApi();
    render(<FlatLaySection api={api as never} />);
    fireEvent.click(screen.getByText("upload Detail Leher"));
    expect(api.setImage).toHaveBeenCalledWith("detailNeck", "url-Detail Leher");
  });
});

describe("SeriSection", () => {
  it("adds, uploads and removes a warna", () => {
    const api = fakeApi({ seriEntries: [{ warna: "MAROON", image: null }] });
    render(<SeriSection api={api as never} />);
    fireEvent.change(screen.getByLabelText("Nama warna seri"), { target: { value: "Navy" } });
    fireEvent.click(screen.getByText("Tambah"));
    expect(api.addSeri).toHaveBeenCalledWith("Navy");
    fireEvent.click(screen.getByText("upload MAROON"));
    expect(api.setSeriImage).toHaveBeenCalledWith("MAROON", "url-MAROON");
    fireEvent.click(screen.getByLabelText("Hapus warna MAROON"));
    expect(api.removeSeri).toHaveBeenCalledWith("MAROON");
    expect(screen.getByText(/warna ini dilewati/)).toBeInTheDocument();
  });

  it("blocks duplicates", () => {
    render(
      <SeriSection api={fakeApi({ seriEntries: [{ warna: "MAROON", image: null }] }) as never} />,
    );
    fireEvent.change(screen.getByLabelText("Nama warna seri"), { target: { value: "maroon" } });
    expect(screen.getByText("Tambah").closest("button")).toBeDisabled();
  });
});

describe("StyleSection", () => {
  it("chooses a preset and toggles accessories", () => {
    const api = fakeApi({ backgroundMode: "preset" });
    render(<StyleSection api={api as never} />);
    expect(screen.queryByText("Nonaktif")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Gaya"), { target: { value: "bg1" } });
    expect(api.setBackgroundPreset).toHaveBeenCalledWith("bg1");
    fireEvent.change(screen.getByLabelText("Background"), { target: { value: "auto" } });
    expect(api.setBackgroundMode).toHaveBeenCalledWith("auto");
    expect(screen.getByText("Tas")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Kalung Emas"));
    expect(api.toggleAccessory).toHaveBeenCalledWith("a2");
  });
});
