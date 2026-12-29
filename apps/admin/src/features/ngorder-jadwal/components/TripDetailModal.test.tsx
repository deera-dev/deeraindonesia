import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const toastMock = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: toastMock }));
vi.mock("./TripTokoSection", () => ({ default: () => <div>IsiToko</div> }));
vi.mock("./TripSampelSection", () => ({ default: () => <div>IsiSampel</div> }));
vi.mock("./TripBiayaSection", () => ({
  default: () => (
    <div>
      IsiBiaya
      <input aria-label="Jumlah" />
    </div>
  ),
}));

const deleteMock = vi.fn();
const createMock = vi.fn();
const updateMock = vi.fn();
const TRIP = {
  id: "t1",
  nama: "Ngorder Pantura",
  tanggal_mulai: "2026-12-28",
  tanggal_selesai: "2026-12-29",
  status: "rencana",
  daerah: ["Tegal"],
  peserta: [],
  modal_awal: 0,
  toko: [],
  sampel: [],
  biaya: [],
};

vi.mock("../hooks", async () => {
  const utils = await vi.importActual<Record<string, unknown>>("../utils");
  return {
    ...utils,
    useTripsQuery: () => ({ data: [TRIP] }),
    useTripOpensQuery: () => ({ data: [] }),
    useUpdateTripMutation: () => ({ mutateAsync: updateMock }),
    useCreateTripMutation: () => ({ mutateAsync: createMock, isPending: false }),
    useDeleteTripMutation: () => ({ mutateAsync: deleteMock, isPending: false }),
    useUpdateTokoMutation: () => ({ mutateAsync: vi.fn() }),
    useToggleTripTokoVisitedMutation: () => ({ mutateAsync: vi.fn() }),
  };
});

const { default: TripDetailModal } = await import("./TripDetailModal");

function renderModal(props = {}) {
  const p = { onClose: vi.fn(), onEdit: vi.fn(), onOpen: vi.fn(), ...props };
  render(<TripDetailModal tripId="t1" tokoList={[]} {...p} />);
  return p;
}

beforeEach(() => vi.clearAllMocks());

function pickMenu(name: string) {
  fireEvent.click(screen.getByRole("button", { name: "Menu jadwal" }));
  fireEvent.click(screen.getByRole("menuitem", { name }));
}

describe("TripDetailModal", () => {
  it("menu jadwal: Ubah, Bagikan ke WA, Salin Jadwal, Hapus", () => {
    const p = renderModal();
    pickMenu("Ubah");
    expect(p.onEdit).toHaveBeenCalledWith(TRIP);
    const openMock = vi.fn();
    vi.stubGlobal("open", openMock);
    pickMenu("Bagikan ke WA");
    expect(openMock.mock.calls[0][0]).toMatch(/^https:\/\/wa\.me\/\?text=.*Ngorder%20Pantura/);
    fireEvent.click(screen.getByRole("button", { name: "Menu jadwal" }));
    expect(screen.getByRole("menuitem", { name: "Salin Jadwal" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Hapus" })).toBeInTheDocument();
  });

  it("hapus memakai dialog konfirmasi Aurum lalu menutup modal", async () => {
    deleteMock.mockResolvedValue(undefined);
    const p = renderModal();
    pickMenu("Hapus");
    const dialog = screen.getByRole("dialog", { name: "Hapus jadwal ini?" });
    expect(dialog).toHaveTextContent("Ngorder Pantura");
    fireEvent.click(within(dialog).getByRole("button", { name: "Hapus Jadwal" }));
    await waitFor(() => expect(deleteMock).toHaveBeenCalledWith("t1"));
    expect(p.onClose).toHaveBeenCalled();
  });

  it("gagal menyalin jadwal memberi pesan ramah, bukan pesan server", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    createMock.mockRejectedValue(new Error("duplicate key value violates unique constraint"));
    renderModal();
    pickMenu("Salin Jadwal");
    await waitFor(() =>
      expect(toastMock.error).toHaveBeenCalledWith(
        "Gagal menyalin jadwal. Data yang sama sudah ada.",
      ),
    );
  });

  it("tampil sebagai Modal Aurum dan Tutup memanggil onClose", () => {
    const p = renderModal();
    expect(screen.getByRole("dialog", { name: "Ngorder Pantura" })).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Tutup" })[0]);
    expect(p.onClose).toHaveBeenCalled();
  });

  it("dibuka di Toko, bagian lain lewat tab tanpa menggulir", () => {
    renderModal();
    expect(screen.getByRole("tab", { name: "Toko 0/0" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("IsiToko")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Biaya" }));
    expect(screen.getByText("IsiBiaya")).toBeInTheDocument();
    expect(screen.queryByText("IsiToko")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Sampel" }));
    expect(screen.getByText("IsiSampel")).toBeInTheDocument();
  });

  it("biaya yang baru diketik separuh masih ada sesudah pindah tab", () => {
    renderModal({ initialTab: "biaya" });
    fireEvent.change(screen.getByLabelText("Jumlah"), { target: { value: "75000" } });
    fireEvent.click(screen.getByRole("tab", { name: "Toko 0/0" }));
    expect(screen.getByText(/IsiBiaya/)).not.toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "Biaya" }));
    expect(screen.getByLabelText("Jumlah")).toBeVisible();
    expect(screen.getByLabelText("Jumlah")).toHaveValue("75000");
  });

  it("status jadwal diganti lewat pilihan di tab Info", async () => {
    updateMock.mockResolvedValue({});
    renderModal({ initialTab: "info" });
    fireEvent.click(screen.getByRole("button", { name: "Rencana" }));
    expect(updateMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Berjalan" }));
    await waitFor(() =>
      expect(updateMock).toHaveBeenCalledWith({ id: "t1", patch: { status: "berjalan" } }),
    );
  });
});
