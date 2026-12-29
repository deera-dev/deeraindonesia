import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/components/ui/ImageUploadField", () => ({
  ImageUploadField: ({ label }) => <div>{label}</div>,
}));
const mockConfirmDialog = vi.fn().mockResolvedValue(true);
vi.mock("../../../shared/components/ui/ConfirmDialog", () => ({
  confirmDialog: (...args) => mockConfirmDialog(...args),
}));

const mockUpdatePose = vi.fn().mockResolvedValue(undefined);
const mockDeletePose = vi.fn().mockResolvedValue(undefined);
const mockSetBackView = vi.fn().mockResolvedValue(undefined);
vi.mock("../hooks", () => ({
  useUpdatePose: () => mockUpdatePose,
  useDeletePose: () => mockDeletePose,
  useSetBackView: () => mockSetBackView,
  useCreatePose: () => vi.fn(),
}));

import { PoseCard } from "./PoseCard";

function pick(item) {
  fireEvent.click(screen.getByRole("button", { name: "Aksi Berdiri Depan" }));
  fireEvent.click(screen.getByRole("menuitem", { name: item }));
}

const pose = {
  id: "p1",
  model_id: "m1",
  name: "Berdiri Depan",
  reference_image_url: "http://cdn.test/p.jpg",
  description: "cocok gamis longgar",
  source: "vendor_archive",
  is_active: true,
  is_back_view: false,
  created_at: "2026-01-01",
};

beforeEach(() => {
  vi.clearAllMocks();
  mockUpdatePose.mockResolvedValue(undefined);
  mockDeletePose.mockResolvedValue(undefined);
  mockSetBackView.mockResolvedValue(undefined);
  mockConfirmDialog.mockResolvedValue(true);
});

describe("PoseCard", () => {
  it("shows the photo and name, and the details after a tap", () => {
    render(<PoseCard pose={pose as never} />);
    expect(screen.getByText("Berdiri Depan")).toBeInTheDocument();
    expect(screen.queryByText("cocok gamis longgar")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Aksi Berdiri Depan" }));
    expect(screen.getByText("Arsip vendor lama, Aktif")).toBeInTheDocument();
    expect(screen.getByText("cocok gamis longgar")).toBeInTheDocument();
    expect(screen.getByAltText("Berdiri Depan")).toBeInTheDocument();
  });

  it("does not show Pose Belakang badge when is_back_view is false", () => {
    render(<PoseCard pose={pose as never} />);
    expect(screen.queryByText("Belakang")).not.toBeInTheDocument();
  });

  it("shows Pose Belakang badge when is_back_view is true", () => {
    render(<PoseCard pose={{ ...pose, is_back_view: true } as never} />);
    expect(screen.getByText("Belakang")).toBeInTheDocument();
  });

  it("toggles active status", async () => {
    render(<PoseCard pose={pose as never} />);
    pick("Nonaktifkan");
    await waitFor(() =>
      expect(mockUpdatePose).toHaveBeenCalledWith({ id: "p1", patch: { is_active: false } }),
    );
  });

  it("marks as back view via setBackView with model_id", async () => {
    render(<PoseCard pose={pose as never} />);
    pick("Tandai Belakang");
    await waitFor(() =>
      expect(mockSetBackView).toHaveBeenCalledWith({ id: "p1", model_id: "m1", value: true }),
    );
    expect(mockToast.success).toHaveBeenCalledWith(
      '"Berdiri Depan" ditandai sebagai Pose Belakang',
    );
  });

  it("unmarks back view", async () => {
    render(<PoseCard pose={{ ...pose, is_back_view: true } as never} />);
    pick("Batal Tandai Belakang");
    await waitFor(() =>
      expect(mockSetBackView).toHaveBeenCalledWith({ id: "p1", model_id: "m1", value: false }),
    );
  });

  it("deletes after confirm", async () => {
    render(<PoseCard pose={pose as never} />);
    pick("Hapus");
    await waitFor(() => expect(mockDeletePose).toHaveBeenCalledWith("p1"));
    expect(mockToast.success).toHaveBeenCalledWith("Pose dihapus");
  });

  it("enters edit mode and saves", async () => {
    render(<PoseCard pose={pose as never} />);
    pick("Ubah");
    fireEvent.change(screen.getByLabelText("Nama Pose"), { target: { value: "Berdiri Baru" } });
    fireEvent.click(screen.getByText("Simpan"));
    await waitFor(() =>
      expect(mockUpdatePose).toHaveBeenCalledWith({
        id: "p1",
        patch: {
          name: "Berdiri Baru",
          description: "cocok gamis longgar",
          source: "vendor_archive",
          reference_image_url: "http://cdn.test/p.jpg",
        },
      }),
    );
  });
});
