import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

const mockTogglePinned = vi.fn();
vi.mock("../hooks", () => ({
  useTogglePinned: () => mockTogglePinned,
}));

vi.mock("./Timeline", () => ({
  default: ({ sampel }) => <div data-testid="timeline">Timeline:{sampel.nama}</div>,
}));

import { toast } from "@deera/shared/features/toast/hooks";
import RiwayatModal from "./RiwayatModal";

const sampel = { id: "s1", nama: "Gamis Arkana", nomor: "SPL-001", pinned: false };

beforeEach(() => {
  vi.clearAllMocks();
  mockTogglePinned.mockResolvedValue(undefined);
});

describe("RiwayatModal", () => {
  it("menampilkan nama dan nomor sampel di header", () => {
    render(<RiwayatModal sampel={sampel as never} onClose={vi.fn()} />);
    expect(screen.getByText("Gamis Arkana")).toBeInTheDocument();
    expect(screen.getByText("SPL-001")).toBeInTheDocument();
  });

  it("menampilkan Timeline langsung tanpa tab", () => {
    render(<RiwayatModal sampel={sampel as never} onClose={vi.fn()} />);
    expect(screen.getByTestId("timeline")).toBeInTheDocument();
  });

  it("klik × memanggil onClose", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<RiwayatModal sampel={sampel as never} onClose={onClose} />);
    await user.click(screen.getByText("×"));
    expect(onClose).toHaveBeenCalled();
  });

  it("klik backdrop memanggil onClose", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { container } = render(<RiwayatModal sampel={sampel as never} onClose={onClose} />);
    await user.click(container.querySelector(".fixed.inset-0 > .absolute.inset-0") as never);
    expect(onClose).toHaveBeenCalled();
  });

  it("klik 📌 memanggil togglePinned dengan id & !pinned, lalu toast sukses", async () => {
    const user = userEvent.setup();
    render(<RiwayatModal sampel={sampel as never} onClose={vi.fn()} />);
    await user.click(screen.getByTitle("Tandai penting"));
    await waitFor(() => expect(mockTogglePinned).toHaveBeenCalledWith("s1", true));
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
  });

  it("tombol pin menampilkan teks visible, bukan cuma ikon 📌 (Denny: 'jangan icon aja, ngebingungin user')", () => {
    render(<RiwayatModal sampel={sampel as never} onClose={vi.fn()} />);
    expect(screen.getByTitle("Tandai penting")).toHaveTextContent("Tandai Penting");
  });

  it("kalau sampel sudah pinned, tombol jadi 'Lepas pin' dan toggle ke false", async () => {
    const user = userEvent.setup();
    render(<RiwayatModal sampel={{ ...sampel, pinned: true } as never} onClose={vi.fn()} />);
    await user.click(screen.getByTitle("Lepas pin"));
    await waitFor(() => expect(mockTogglePinned).toHaveBeenCalledWith("s1", false));
  });

  it("toast.error kalau togglePinned gagal", async () => {
    const user = userEvent.setup();
    mockTogglePinned.mockRejectedValueOnce(new Error("network fail"));
    render(<RiwayatModal sampel={sampel as never} onClose={vi.fn()} />);
    await user.click(screen.getByTitle("Tandai penting"));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining("Gagal mengubah tanda penting"),
      ),
    );
  });
});
