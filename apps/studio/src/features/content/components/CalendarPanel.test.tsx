import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockRun = vi.fn();
const mockConfirm = vi.fn();
const mockToast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
let progress = null;
let running = false;

vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));
vi.mock("../../../shared/components/ui/ConfirmDialog", () => ({
  confirmDialog: (...args) => mockConfirm(...args),
}));
vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return {
    ...utils,
    nextMonthValue: () => "2027-02",
    useContentCalendar: () => ({ run: mockRun, running, progress }),
  };
});

import { CalendarPanel } from "./CalendarPanel";

beforeEach(() => {
  vi.clearAllMocks();
  progress = null;
  running = false;
});

describe("CalendarPanel", () => {
  it("shows how many posts will be made", () => {
    render(<CalendarPanel onClose={vi.fn()} />);
    expect(screen.getByText(/Akan dibuat 12 konten/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Konten per minggu"), { target: { value: "1" } });
    expect(screen.getByText(/Akan dibuat 4 konten/)).toBeInTheDocument();
  });

  it("asks first, then builds the schedule", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockRun.mockResolvedValueOnce({ created: 12, failed: [] });
    render(<CalendarPanel onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Buat Jadwal" }));
    await waitFor(() => expect(mockToast.success).toHaveBeenCalled());
    expect(mockConfirm.mock.calls[0][0].title).toBe("Buat 12 konten terjadwal?");
    expect(mockRun).toHaveBeenCalledWith("2027-02", 3);
  });

  it("lists the posts that failed", async () => {
    mockConfirm.mockResolvedValueOnce(true);
    mockRun.mockResolvedValueOnce({
      created: 11,
      failed: [{ productKode: "D-01", scheduledAt: "2027-02-03T09:00:00+07:00", error: "Habis." }],
    });
    render(<CalendarPanel onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Buat Jadwal" }));
    await waitFor(() => expect(screen.getByText("11 konten jadi, 1 gagal:")).toBeInTheDocument());
    expect(screen.getByText("D-01 (2027-02-03): Habis.")).toBeInTheDocument();
    expect(mockToast.success).not.toHaveBeenCalled();
  });

  it("does nothing when cancelled and shows errors", async () => {
    mockConfirm.mockResolvedValueOnce(false);
    render(<CalendarPanel onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Buat Jadwal" }));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(mockRun).not.toHaveBeenCalled();

    mockConfirm.mockResolvedValueOnce(true);
    mockRun.mockRejectedValueOnce(new Error("Belum ada produk."));
    fireEvent.click(screen.getByRole("button", { name: "Buat Jadwal" }));
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith("Belum ada produk."));
  });

  it("shows progress while running", () => {
    running = true;
    progress = { done: 3, total: 12 } as never;
    render(<CalendarPanel onClose={vi.fn()} />);
    expect(screen.getByText("Membuat konten 3 dari 12...")).toBeInTheDocument();
  });
});
