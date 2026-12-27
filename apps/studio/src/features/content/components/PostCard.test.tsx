import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
const mockConfirm = vi.fn();
vi.mock("../../../shared/components/ui/ConfirmDialog", () => ({
  confirmDialog: (...args) => mockConfirm(...args),
}));

const mockSave = vi.fn();
const mockSchedule = vi.fn();
const mockDelete = vi.fn();
const mockGenerate = vi.fn();
const mockIgPublish = vi.fn();
const ig = vi.hoisted(() => ({ connected: false, state: { status: "idle" } }));
vi.mock("../hooks", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    useUpdateContentPost: () => ({ save: mockSave, saving: false }),
    useScheduleContentPost: () => mockSchedule,
    useDeleteContentPost: () => mockDelete,
    useGenerateCaption: () => ({ generate: mockGenerate, generating: false }),
    useInstagramStatus: () => ({ connected: ig.connected }),
    useInstagramPublish: () => ({ state: ig.state, publish: mockIgPublish, publishing: false }),
  };
});

import { PostCard } from "./PostCard";

const post = (over = {}) => ({
  id: "p1",
  product_kode: "D-01-OSK",
  image_urls: ["https://img/1.jpg"],
  content_type: "carousel",
  theme: "promo",
  caption: "Caption lama",
  hashtags: ["#deera"],
  scheduled_at: null,
  status: "draft",
  published_at: null,
  error_message: null,
  created_at: "2026-12-01T00:00:00Z",
  ...over,
});

beforeEach(() => {
  vi.clearAllMocks();
  ig.connected = false;
  ig.state = { status: "idle" };
  mockSave.mockResolvedValue(undefined);
  mockSchedule.mockResolvedValue(undefined);
  mockDelete.mockResolvedValue(undefined);
});

describe("PostCard", () => {
  it("shows the post details", () => {
    render(<PostCard post={post() as never} />);
    expect(screen.getByText("D-01-OSK")).toBeInTheDocument();
    expect(screen.getByText("Draft")).toBeInTheDocument();
    expect(screen.getByText("Promo / CTA · Feed — Carousel")).toBeInTheDocument();
    expect(screen.getByText("#deera")).toBeInTheDocument();
  });

  it("edits caption and hashtags", async () => {
    render(<PostCard post={post() as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Aksi lain D-01-OSK" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Ubah" }));
    fireEvent.change(screen.getByLabelText("Caption"), { target: { value: "Caption baru" } });
    fireEvent.change(screen.getByLabelText(/Hashtag/), { target: { value: "#a b #c" } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan Perubahan" }));
    await waitFor(() =>
      expect(mockSave).toHaveBeenCalledWith({
        id: "p1",
        caption: "Caption baru",
        hashtags: ["#a", "#c"],
      }),
    );
    expect(mockToast.success).toHaveBeenCalledWith("Perubahan tersimpan");
    await waitFor(() => expect(screen.queryByLabelText("Caption")).toBeNull());
  });

  it("fills caption and hashtags from AI without saving", async () => {
    mockGenerate.mockResolvedValueOnce({ caption: "Caption AI", hashtags: ["#gamis", "#deera"] });
    render(<PostCard post={post() as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Aksi lain D-01-OSK" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Ubah" }));
    fireEvent.click(screen.getByRole("button", { name: "Buat dengan AI" }));
    await waitFor(() => expect(screen.getByLabelText("Caption")).toHaveValue("Caption AI"));
    expect(mockGenerate).toHaveBeenCalledWith({
      productKode: "D-01-OSK",
      theme: "promo",
      contentType: "carousel",
    });
    expect(screen.getByLabelText(/Hashtag/)).toHaveValue("#gamis #deera");
    expect(mockSave).not.toHaveBeenCalled();
    expect(mockToast.success).toHaveBeenCalledWith(
      "Caption baru sudah diisi. Cek dulu, lalu simpan.",
    );
  });

  it("keeps the old caption when AI fails", async () => {
    mockGenerate.mockRejectedValueOnce(new Error("Produk tidak ditemukan."));
    render(<PostCard post={post() as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Aksi lain D-01-OSK" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Ubah" }));
    fireEvent.click(screen.getByRole("button", { name: "Buat dengan AI" }));
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Produk tidak ditemukan."));
    expect(screen.getByLabelText("Caption")).toHaveValue("Caption lama");
  });

  it("shows the error when saving fails and keeps the editor open", async () => {
    mockSave.mockRejectedValueOnce(new Error("Caption tidak boleh kosong."));
    render(<PostCard post={post() as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Aksi lain D-01-OSK" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Ubah" }));
    fireEvent.click(screen.getByRole("button", { name: "Simpan Perubahan" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Caption tidak boleh kosong."),
    );
    expect(screen.getByLabelText("Caption")).toBeInTheDocument();
  });

  it("saves and clears the schedule", async () => {
    render(<PostCard post={post() as never} />);
    const input = screen.getByLabelText("Jadwal posting D-01-OSK");
    fireEvent.change(input, { target: { value: "2026-12-20T09:30" } });
    await waitFor(() =>
      expect(mockSchedule).toHaveBeenCalledWith({
        id: "p1",
        scheduledAt: new Date("2026-12-20T09:30").toISOString(),
      }),
    );
  });

  it("clears an existing schedule", async () => {
    render(
      <PostCard
        post={post({ status: "scheduled", scheduled_at: "2026-12-20T02:30:00Z" }) as never}
      />,
    );
    fireEvent.change(screen.getByLabelText("Jadwal posting D-01-OSK"), { target: { value: "" } });
    await waitFor(() => expect(mockSchedule).toHaveBeenCalledWith({ id: "p1", scheduledAt: null }));
    expect(mockToast.success).toHaveBeenCalledWith("Jadwal dihapus, kembali ke draft");
  });

  it("deletes only after confirmation", async () => {
    mockConfirm.mockResolvedValueOnce(false);
    render(<PostCard post={post() as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Aksi lain D-01-OSK" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Hapus" }));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockDelete).not.toHaveBeenCalled();
    mockConfirm.mockResolvedValueOnce(true);
    fireEvent.click(screen.getByRole("button", { name: "Aksi lain D-01-OSK" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Hapus" }));
    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith("p1"));
    expect(mockToast.success).toHaveBeenCalledWith("Konten dihapus");
  });

  it("copies caption with hashtags", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<PostCard post={post() as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Salin" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("Caption lama\n\n#deera"));
  });

  it("hides edit, schedule and delete on posted posts", () => {
    render(
      <PostCard
        post={post({ status: "published", published_at: "2026-12-02T03:00:00Z" }) as never}
      />,
    );
    expect(screen.queryByRole("button", { name: "Aksi lain D-01-OSK" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Aksi lain/ })).toBeNull();
    expect(screen.queryByLabelText(/Jadwal posting/)).toBeNull();
    expect(screen.getByRole("button", { name: "Salin" })).toBeInTheDocument();
    expect(screen.getByText(/^Diposting /)).toBeInTheDocument();
  });
});

describe("PostCard Instagram", () => {
  it("hides the publish button while Instagram is not connected", () => {
    render(<PostCard post={post() as never} />);
    expect(screen.queryByRole("button", { name: "Posting" })).toBeNull();
  });

  it("asks first, then publishes", async () => {
    ig.connected = true;
    mockConfirm.mockResolvedValueOnce(true);
    render(<PostCard post={post() as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Posting" }));
    await waitFor(() => expect(mockIgPublish).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0].title).toBe("Posting ke Instagram sekarang?");
  });

  it("does not publish when cancelled or already published", async () => {
    ig.connected = true;
    mockConfirm.mockResolvedValueOnce(false);
    const { unmount } = render(<PostCard post={post() as never} />);
    fireEvent.click(screen.getByRole("button", { name: "Posting" }));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockIgPublish).not.toHaveBeenCalled();
    unmount();
    render(<PostCard post={post({ status: "published" }) as never} />);
    expect(screen.queryByRole("button", { name: "Posting" })).toBeNull();
  });

  it("shows reel progress and Instagram errors", () => {
    ig.connected = true;
    ig.state = { status: "processing", containerId: "c1" } as never;
    const { unmount } = render(<PostCard post={post() as never} />);
    expect(screen.getByText(/Instagram memproses video/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Posting" })).toBeDisabled();
    unmount();
    ig.state = { status: "failed", error: "Instagram menolak: Invalid image" } as never;
    render(<PostCard post={post({ error_message: "lama" }) as never} />);
    expect(screen.getByText("Instagram menolak: Invalid image")).toBeInTheDocument();
    expect(screen.queryByText("lama")).toBeNull();
  });
});
