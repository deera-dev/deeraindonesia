import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "../../../../../../test/utils.jsx";

const search = vi.hoisted(() => ({ bagian: "Potong" }));
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => vi.fn(),
  useParams: () => ({ id: "g1" }),
  useSearch: () => search,
  useRouter: () => ({ history: { back: vi.fn() } }),
}));
vi.mock("../../../shared/components/FinanceLayout", () => ({
  default: ({ children }) => <div>{children}</div>,
}));
vi.mock("../../pengaturan", () => ({ FinanceConfigError: () => null }));
vi.mock("../../pengaturan/hooks", () => ({
  useFinanceConfig: () => ({ config: {}, loading: false }),
}));
vi.mock("../../karyawan", () => ({
  useKaryawanAktif: () => ({ karyawan: [{ id: "k1", nama: "ANI", tim: "potong" }] }),
}));
vi.mock("../components/RingkasanTotals", () => ({ RingkasanPanel: () => null }));
vi.mock("../../../shared/confirm/hooks", () => ({ useConfirm: () => async () => true }));
const mockToast = vi.hoisted(() => ({ error: vi.fn(), success: vi.fn(), warn: vi.fn() }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: mockToast }));

const LOCKED = "Gajian ini sudah dikunci, jadi isinya tidak bisa diubah.";
const invoke = vi.hoisted(() => vi.fn());
const rpc = vi.hoisted(() => vi.fn());
vi.mock("../../../shared/lib/edgeFunction", () => ({
  invokeAction: (_fn: string, action: string, input: unknown) => invoke(action, input),
}));
vi.mock("@deera/shared/lib/supabase", () => ({ supabase: { rpc } }));

const screenWide = vi.hoisted(() => ({ current: false }));
vi.mock("@deera/shared/hooks/useWideScreen", () => ({
  TABLE_WIDTH: 1024,
  useWideScreen: () => screenWide.current,
}));

import GajianDetailPage from "./GajianDetailPage";

let status: string;
const entry = { id: "e1", karyawan_id: "k1", karyawan: { nama: "ANI" }, total_upah: 75000 };
const finishing = { ...entry, items: [{ kode_produk: "D-01-OSK", jumlah: 5 }] };

beforeEach(() => {
  vi.clearAllMocks();
  status = "draft";
  screenWide.current = false;
  invoke.mockImplementation(async (action: string) => {
    if (action === "get-periode") return { id: "g1", tanggal_sabtu: "2026-12-26", status };
    if (action === "team-rows") return [{ ...entry, nama_vendor: "ANI" }];
    if (action === "get-finishing") return finishing;
    if (action === "pending-cmt") return { jahitRows: [], fullRows: [] };
    return [];
  });
});

function openTeam(team: string) {
  search.bagian = team;
  return render(<GajianDetailPage />, { wrapper: createWrapper() });
}

const TEAMS = ["Potong", "Jahit", "Finishing", "QC", "Kreatif", "CMT"];
const CHANGE = /^(\+|Ubah|Menu|Hapus|Scan kartu|Ketik)/;

describe("a payroll week that is locked", () => {
  it.each(TEAMS)("%s: a draft week can be changed", async (team) => {
    openTeam(team);
    expect(await screen.findByRole("button", { name: "Ubah ANI" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Menu ANI" })).toBeInTheDocument();
    expect(screen.queryByText(LOCKED)).not.toBeInTheDocument();
  });

  it.each(TEAMS)("%s: a locked week is read only and says so", async (team) => {
    status = "final";
    openTeam(team);
    expect(await screen.findByText("ANI")).toBeInTheDocument();
    expect(screen.getAllByText(/75\.000/).length).toBeGreaterThan(0);
    expect(screen.queryAllByRole("button", { name: CHANGE })).toEqual([]);
    expect(screen.getByText(LOCKED)).toBeInTheDocument();
  });

  it.each(TEAMS)(
    "%s: a locked week is read only in the table of a big screen too",
    async (team) => {
      screenWide.current = true;
      openTeam(team).unmount();
      status = "final";
      openTeam(team);
      expect(await screen.findByText("ANI")).toBeInTheDocument();
      expect(screen.queryAllByRole("button", { name: CHANGE })).toEqual([]);
      expect(screen.queryByText("Ubah")).not.toBeInTheDocument();
    },
  );

  it("finishing results of a locked week can still go into stock", async () => {
    status = "final";
    openTeam("Finishing");
    expect(
      await screen.findByRole("button", { name: "Masukkan ke Stok Gudang" }),
    ).toBeInTheDocument();
  });

  it("a week locked on another device: the delete is refused and the page turns read only", async () => {
    openTeam("Potong");
    fireEvent.click(await screen.findByRole("button", { name: "Menu ANI" }));
    status = "final";
    const answer = invoke.getMockImplementation() as (action: string) => Promise<unknown>;
    invoke.mockImplementation(async (action: string) => {
      if (action !== "remove-team") return answer(action);
      throw new Error(`Coba lagi. Kalau masih gagal, kirim pesan ini ke admin: ${LOCKED}`);
    });
    fireEvent.click(screen.getByText("Hapus"));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(`Entri gaji belum terhapus. ${LOCKED}`),
    );
    expect(await screen.findByText(LOCKED)).toBeInTheDocument();
    expect(screen.queryAllByRole("button", { name: CHANGE })).toEqual([]);
  });

  it("the same for a sewing entry, which goes through the database function", async () => {
    openTeam("Jahit");
    fireEvent.click(await screen.findByRole("button", { name: "Menu ANI" }));
    status = "final";
    rpc.mockResolvedValue({ data: null, error: { code: "P0001", message: LOCKED } });
    fireEvent.click(screen.getByText("Hapus"));
    await waitFor(() =>
      expect(mockToast.error).toHaveBeenCalledWith(`Entri gaji belum terhapus. ${LOCKED}`),
    );
    expect(await screen.findByText(LOCKED)).toBeInTheDocument();
  });
});
