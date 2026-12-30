import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
const mockConfirm = vi.fn();
vi.mock("../../../shared/components/ui/ConfirmDialog", () => ({
  confirmDialog: (...args) => mockConfirm(...args),
}));

const device = vi.hoisted(() => ({ touch: false }));
const mockShare = vi.fn();
const mockDownload = vi.fn();
vi.mock("@deera/shared/hooks/useTouchDevice", () => ({ useTouchDevice: () => device.touch }));
vi.mock("../../../shared/lib/share", () => ({
  canSharePhotos: () => true,
  sharePhotos: (...args) => mockShare(...args),
}));
vi.mock("../../../shared/lib/download", () => ({
  downloadImage: (...args) => mockDownload(...args),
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

import { PostRow } from "./PostRow";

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
  device.touch = false;
  ig.connected = false;
  ig.state = { status: "idle" };
  mockSave.mockResolvedValue(undefined);
  mockSchedule.mockResolvedValue(undefined);
  mockDelete.mockResolvedValue(undefined);
});

const openSheet = () =>
  fireEvent.click(screen.getByRole("button", { name: "Buka konten D-01-OSK" }));

describe("PostRow", () => {
  it("shows a short row, and the full post after a tap", () => {
    render(
      <PostRow
        post={
          post({
            status: "scheduled",
            scheduled_at: new Date(2027, 0, 4, 9).toISOString(),
          }) as never
        }
        group="upcoming"
      />,
    );
    expect(screen.getByText("Sen 4 Jan, 09.00")).toBeInTheDocument();
    openSheet();
    expect(screen.getByText("Dijadwalkan, Feed carousel")).toBeInTheDocument();
    expect(screen.getByText("Tema Promo / CTA")).toBeInTheDocument();
    expect(screen.getByAltText("Foto D-01-OSK")).toHaveAttribute("src", "https://img/1.jpg");
    expect(screen.getByLabelText(/Hashtag/)).toHaveValue("#deera");
  });

  it("keeps editing, copying and saving the photo in sight", async () => {
    ig.connected = true;
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<PostRow post={post() as never} group="draft" />);
    fireEvent.click(screen.getByRole("button", { name: "Unduh" }));
    expect(mockDownload).toHaveBeenCalledWith("https://img/1.jpg", "d-01-osk-1.jpg");
    fireEvent.click(screen.getByRole("button", { name: "Salin" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("Caption lama\n\n#deera"));
    fireEvent.click(screen.getByRole("button", { name: "Ubah" }));
    expect(screen.getByLabelText("Caption")).toHaveValue("Caption lama");
  });

  it("offers Lihat for a posted post, and copying only once", () => {
    render(
      <PostRow
        post={post({ status: "published", published_at: "2026-12-02T03:00:00Z" }) as never}
        group="published"
      />,
    );
    expect(screen.queryByRole("button", { name: "Ubah" })).toBeNull();
    expect(screen.getAllByRole("button", { name: "Salin" })).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Lihat" })).toBeInTheDocument();
  });

  it("edits caption and hashtags", async () => {
    render(<PostRow post={post() as never} group="draft" />);
    openSheet();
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
  });

  it("never posts or drops a caption that is not saved yet", async () => {
    ig.connected = true;
    mockConfirm.mockResolvedValueOnce(false);
    render(<PostRow post={post() as never} group="draft" />);
    openSheet();
    fireEvent.change(screen.getByLabelText("Caption"), { target: { value: "Caption baru" } });
    expect(screen.getByRole("button", { name: "Simpan caption dulu" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(screen.getByLabelText("Caption")).toHaveValue("Caption baru");
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
    await waitFor(() => expect(screen.queryByLabelText("Caption")).toBeNull());
    expect(mockConfirm).toHaveBeenCalledTimes(1);
  });

  it("asks again on every back press while the caption is not saved", async () => {
    mockConfirm.mockResolvedValue(false);
    window.history.pushState({ page: "beranda" }, "");
    window.history.pushState({ page: "konten" }, "");
    render(<PostRow post={post() as never} group="draft" />);
    openSheet();
    fireEvent.change(screen.getByLabelText("Caption"), { target: { value: "Caption baru" } });
    for (const times of [1, 2, 3]) {
      window.history.back();
      await waitFor(() => expect(mockConfirm).toHaveBeenCalledTimes(times));
      expect(window.history.state.page).toBeUndefined();
      expect(screen.getByLabelText("Caption")).toHaveValue("Caption baru");
    }
    mockConfirm.mockReset();
    fireEvent.click(screen.getByRole("button", { name: "Batal" }));
    window.history.back();
    await waitFor(() => expect(screen.queryByLabelText("Caption")).toBeNull());
    expect(mockConfirm).not.toHaveBeenCalled();
    expect(window.history.state.page).toBe("konten");
  });

  it("saves the shown photo to the device", () => {
    render(
      <PostRow
        post={post({ image_urls: ["https://img/1.jpg", "https://img/2.jpg"] }) as never}
        group="draft"
      />,
    );
    openSheet();
    fireEvent.click(screen.getByRole("button", { name: "Lihat foto 2" }));
    fireEvent.click(screen.getByRole("button", { name: "Unduh foto" }));
    expect(mockDownload).toHaveBeenCalledWith("https://img/2.jpg", "d-01-osk-2.jpg");
  });

  it("fills caption and hashtags from AI without saving", async () => {
    mockGenerate.mockResolvedValueOnce({ caption: "Caption AI", hashtags: ["#gamis", "#deera"] });
    render(<PostRow post={post() as never} group="draft" />);
    openSheet();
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
    render(<PostRow post={post() as never} group="draft" />);
    openSheet();
    fireEvent.click(screen.getByRole("button", { name: "Buat dengan AI" }));
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Produk tidak ditemukan."));
    expect(screen.getByLabelText("Caption")).toHaveValue("Caption lama");
  });

  it("shows the error when saving fails and keeps the editor open", async () => {
    mockSave.mockRejectedValueOnce(new Error("Caption tidak boleh kosong."));
    render(<PostRow post={post() as never} group="draft" />);
    openSheet();
    fireEvent.change(screen.getByLabelText("Caption"), { target: { value: " " } });
    fireEvent.click(screen.getByRole("button", { name: "Simpan Perubahan" }));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Caption tidak boleh kosong."),
    );
    expect(screen.getByLabelText("Caption")).toBeInTheDocument();
  });

  it("saves and clears the schedule", async () => {
    render(<PostRow post={post() as never} group="draft" />);
    openSheet();
    const input = screen.getByLabelText("Jadwal posting");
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
      <PostRow
        post={post({ status: "scheduled", scheduled_at: "2026-12-20T02:30:00Z" }) as never}
        group="late"
      />,
    );
    openSheet();
    fireEvent.change(screen.getByLabelText("Jadwal posting"), { target: { value: "" } });
    await waitFor(() => expect(mockSchedule).toHaveBeenCalledWith({ id: "p1", scheduledAt: null }));
    expect(mockToast.success).toHaveBeenCalledWith("Jadwal dihapus, kembali ke draft");
  });

  it("deletes only after confirmation", async () => {
    mockConfirm.mockResolvedValueOnce(false);
    render(<PostRow post={post() as never} group="draft" />);
    openSheet();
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
    render(<PostRow post={post() as never} group="draft" />);
    fireEvent.click(screen.getByRole("button", { name: "Salin" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith("Caption lama\n\n#deera"));
  });

  it("hides edit, schedule and delete on posted posts", () => {
    render(
      <PostRow
        post={post({ status: "published", published_at: "2026-12-02T03:00:00Z" }) as never}
        group="published"
      />,
    );
    openSheet();
    expect(screen.queryByRole("button", { name: /Aksi lain/ })).toBeNull();
    expect(screen.queryByLabelText("Caption")).toBeNull();
    expect(screen.queryByLabelText(/Jadwal posting/)).toBeNull();
    expect(screen.getAllByRole("button", { name: "Salin" }).length).toBeGreaterThan(0);
    expect(screen.getByText(/^Diposting \d/)).toBeInTheDocument();
  });
});

describe("PostRow share", () => {
  it("shares photo and caption from a phone when Instagram is not connected", async () => {
    device.touch = true;
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    mockShare.mockResolvedValueOnce("failed");
    render(<PostRow post={post() as never} group="today" />);
    fireEvent.click(screen.getByRole("button", { name: "Bagikan" }));
    await waitFor(() =>
      expect(mockShare).toHaveBeenCalledWith(
        ["https://img/1.jpg"],
        "Caption lama\n\n#deera",
        "D-01-OSK",
      ),
    );
    expect(writeText).toHaveBeenCalledWith("Caption lama\n\n#deera");
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith("Menu bagikan gagal dibuka. Coba sekali lagi."),
    );
  });
});

describe("PostRow Instagram", () => {
  it("hides the publish button while Instagram is not connected", () => {
    render(<PostRow post={post() as never} group="draft" />);
    expect(screen.queryByRole("button", { name: "Posting" })).toBeNull();
  });

  it("asks first, then publishes", async () => {
    ig.connected = true;
    mockConfirm.mockResolvedValueOnce(true);
    render(<PostRow post={post() as never} group="draft" />);
    fireEvent.click(screen.getByRole("button", { name: "Posting" }));
    await waitFor(() => expect(mockIgPublish).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0].title).toBe("Posting ke Instagram sekarang?");
  });

  it("does not publish when cancelled or already published", async () => {
    ig.connected = true;
    mockConfirm.mockResolvedValueOnce(false);
    const { unmount } = render(<PostRow post={post() as never} group="draft" />);
    fireEvent.click(screen.getByRole("button", { name: "Posting" }));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockIgPublish).not.toHaveBeenCalled();
    unmount();
    render(<PostRow post={post({ status: "published" }) as never} group="draft" />);
    expect(screen.queryByRole("button", { name: "Posting" })).toBeNull();
  });

  it("shows reel progress and Instagram errors", () => {
    ig.connected = true;
    ig.state = { status: "processing", containerId: "c1" } as never;
    const { unmount } = render(<PostRow post={post() as never} group="draft" />);
    expect(screen.getByText(/Instagram memproses video/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Posting" })).toBeDisabled();
    unmount();
    ig.state = { status: "failed", error: "Instagram menolak: Invalid image" } as never;
    render(<PostRow post={post({ error_message: "lama" }) as never} group="draft" />);
    expect(screen.getByText("Instagram menolak: Invalid image")).toBeInTheDocument();
    expect(screen.queryByText("lama")).toBeNull();
  });
});
