import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TestRouter } from "../../../shared/testing/TestRouter";

const m = vi.hoisted(() => ({
  products: [] as any[],
  stokMap: {} as Record<string, any>,
  kolaseByKode: {} as Record<string, any>,
  kolaseEnabled: vi.fn(),
  share: vi.fn(),
  fetchKolaseFile: vi.fn(),
  toPng: vi.fn(),
  zipFile: vi.fn(),
  zipGenerate: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("../../../shared/components/ProfileMenu", () => ({ default: () => null }));
vi.mock("./TransferNotice", () => ({ default: () => null }));
vi.mock("./ProductForm", () => ({ default: () => null }));
vi.mock("./ProductDetailModal", () => ({
  default: ({ product }: any) => <div data-testid="detail">{product.kode}</div>,
}));
vi.mock("@deera/shared/features/products/hooks", () => ({
  useProducts: () => ({ products: m.products, loading: false, error: null }),
  useInvalidateProducts: () => vi.fn(),
}));
vi.mock("@deera/shared/features/keep/hooks", () => ({ useKeepQtyByKode: () => ({}) }));
vi.mock("@deera/shared/features/toast/hooks", () => ({ toast: m.toast }));
vi.mock("@deera/shared/lib/cloudinary", () => ({ cldUrl: (url: string) => url }));
vi.mock("@deera/shared/lib/bepUtils", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  localDateStr: () => "2026-08-25",
}));
vi.mock("html-to-image", () => ({ toPng: m.toPng }));
vi.mock("jszip", () => ({
  default: class FakeJSZip {
    file(...args: unknown[]) {
      m.zipFile(...args);
    }
    generateAsync(...args: unknown[]) {
      return m.zipGenerate(...args);
    }
  },
}));
vi.mock("../utils", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  shareProductsViaWA: m.share,
  fetchKolaseFile: m.fetchKolaseFile,
}));
vi.mock("../hooks", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useStokMap: () => ({ stokMap: m.stokMap, reload: vi.fn() }),
  useKodeBelumKePasar: () => ({}),
  useSoldQtyMap: () => ({}),
  useProductBadges: () => ({}),
  useDeleteProductCascade: () => vi.fn(),
  useToggleProductDiscontinued: () => vi.fn(),
  usePushNotification: vi.fn(),
  useKolaseByKode: (enabled: boolean) => {
    m.kolaseEnabled(enabled);
    return { kolaseByKode: enabled ? m.kolaseByKode : {}, loading: false };
  },
}));

const { useProductFilterStore } = await import("../store");
const { default: AdminPage } = await import("./AdminPage");

// In this order in the database; the page itself shows the newest first.
const PRODUCTS = [
  {
    kode: "D-01-OSK",
    bahan: "Ceruti",
    image: "a.jpg",
    created_at: "2026-01-01",
    variants: [{ size: "Midi", harga: 280000 }],
  },
  {
    kode: "D-02-SFN",
    bahan: "Katun Jepang",
    image: null,
    created_at: "2026-02-01",
    variants: [],
  },
  {
    kode: "D-03-KTN",
    bahan: "Ceruti",
    image: "c.jpg",
    created_at: "2026-03-01",
    variants: [
      { size: "Gamis", harga: 0 },
      { size: "Gamis Jumbo", harga: 320000 },
    ],
  },
];

const completeDescriptor = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "complete");

beforeEach(() => {
  vi.clearAllMocks();
  m.products = PRODUCTS;
  m.stokMap = {};
  m.kolaseByKode = {};
  m.share.mockReset().mockResolvedValue({ method: "share-file" });
  m.fetchKolaseFile.mockReset();
  m.toPng.mockReset().mockResolvedValue("data:image/png;base64,TESTDATA");
  m.zipGenerate.mockReset().mockResolvedValue(new Blob(["zip"]));
  useProductFilterStore.getState().resetAll();
  globalThis.URL.createObjectURL = vi.fn(() => "blob:mock-url");
  globalThis.URL.revokeObjectURL = vi.fn();
  Object.defineProperty(HTMLImageElement.prototype, "complete", {
    configurable: true,
    get: () => true,
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
});

afterEach(() => {
  if (completeDescriptor)
    Object.defineProperty(HTMLImageElement.prototype, "complete", completeDescriptor);
  vi.restoreAllMocks();
});

function openSelect() {
  const view = render(
    <TestRouter>
      <AdminPage />
    </TestRouter>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Pilih" }));
  return view;
}
const pick = (kode: string) =>
  fireEvent.click(screen.getByRole("button", { name: `Pilih ${kode}` }));
const button = (name: string) => screen.getByRole("button", { name });
const kodes = () =>
  screen.getAllByRole("button", { name: /^Pilih D-/ }).map((b) => b.getAttribute("aria-label"));

describe("Produk, mode Pilih", () => {
  it("tap foto menandai produk, tidak membuka detail; tap lagi membatalkan", () => {
    openSelect();
    expect(button("Bagikan")).toBeDisabled();
    expect(button("Unduh")).toBeDisabled();
    pick("D-01-OSK");
    expect(screen.getByRole("status")).toHaveTextContent("1 produk");
    expect(button("Bagikan")).toBeEnabled();
    pick("D-01-OSK");
    expect(button("Bagikan")).toBeDisabled();
    expect(screen.queryByTestId("detail")).toBeNull();
  });

  it("Selesai menutup mode dan mengosongkan pilihan", () => {
    openSelect();
    pick("D-01-OSK");
    fireEvent.click(button("Selesai"));
    expect(screen.queryByRole("button", { name: "Bagikan" })).toBeNull();
    fireEvent.click(button("Buka D-01-OSK"));
    expect(screen.getByTestId("detail")).toHaveTextContent("D-01-OSK");
    fireEvent.click(button("Pilih"));
    expect(button("Bagikan")).toBeDisabled();
    expect(m.share).not.toHaveBeenCalled();
  });

  it("Pilih semua hanya menandai yang sedang tampil, pilihan lama tetap ada", () => {
    openSelect();
    pick("D-02-SFN");
    fireEvent.change(screen.getByPlaceholderText(/Cari kode/), { target: { value: "ceruti" } });
    fireEvent.click(button("Pilih semua"));
    expect(screen.getByRole("status")).toHaveTextContent("3 produk");
    fireEvent.click(button("Batal pilih semua"));
    expect(screen.getByRole("status")).toHaveTextContent("1 produk");
  });

  it("filter foto dan urutan stok dari jendela Bagikan lama tetap ada di Filter", () => {
    m.kolaseByKode = { "D-03-KTN": { image: "k3.png", thumb: "k3.jpg" } };
    m.stokMap = {
      "D-01-OSK": { gudang: 1, cideng: 0, tegalgubug: 0 },
      "D-02-SFN": { gudang: 9, cideng: 0, tegalgubug: 0 },
      "D-03-KTN": { gudang: 4, cideng: 0, tegalgubug: 0 },
    };
    openSelect();
    fireEvent.click(button("Filter"));
    const sheet = within(screen.getByRole("dialog"));
    fireEvent.click(sheet.getByRole("button", { name: "Stok terbanyak" }));
    fireEvent.click(sheet.getByRole("button", { name: "Lihat 3 produk" }));
    expect(kodes()).toEqual(["Pilih D-02-SFN", "Pilih D-03-KTN", "Pilih D-01-OSK"]);
    fireEvent.click(screen.getByRole("button", { name: /^Filter/ }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Ada kolase" }));
    fireEvent.click(screen.getByRole("button", { name: "Lihat 1 produk" }));
    expect(kodes()).toEqual(["Pilih D-03-KTN"]);
  });

  it("foto kolase baru dimuat saat dibutuhkan", () => {
    render(
      <TestRouter>
        <AdminPage />
      </TestRouter>,
    );
    expect(m.kolaseEnabled).not.toHaveBeenCalledWith(true);
    fireEvent.click(button("Pilih"));
    expect(m.kolaseEnabled).toHaveBeenLastCalledWith(true);
  });
});

describe("Bagikan banyak", () => {
  it("mengirim hanya yang ditandai, urut seperti data produk, bersama kolasenya", async () => {
    m.kolaseByKode = { "D-01-OSK": { image: "k1.png", thumb: "k1.jpg" } };
    openSelect();
    pick("D-03-KTN");
    pick("D-01-OSK");
    fireEvent.click(button("Bagikan"));
    await waitFor(() =>
      expect(m.toast.success).toHaveBeenCalledWith("2 produk berhasil dibagikan."),
    );
    expect(m.share).toHaveBeenCalledWith([PRODUCTS[0], PRODUCTS[2]], {
      kolaseByKode: m.kolaseByKode,
    });
    expect(button("Pilih")).toBeInTheDocument();
  });

  it("wa-link (tanpa gambar) tetap dianggap berhasil", async () => {
    m.share.mockResolvedValue({ method: "wa-link" });
    openSelect();
    pick("D-01-OSK");
    fireEvent.click(button("Bagikan"));
    await waitFor(() =>
      expect(m.toast.success).toHaveBeenCalledWith("1 produk berhasil dibagikan."),
    );
  });

  it("dibatalkan di layar bagikan HP: pilihan tidak hilang, tanpa pesan", async () => {
    m.share.mockResolvedValue({ method: "aborted" });
    openSelect();
    pick("D-01-OSK");
    fireEvent.click(button("Bagikan"));
    await waitFor(() => expect(m.share).toHaveBeenCalled());
    await waitFor(() => expect(button("Bagikan")).toBeEnabled());
    expect(screen.getByRole("status")).toHaveTextContent("1 produk");
    expect(m.toast.success).not.toHaveBeenCalled();
  });

  it("proses bagikan lain masih jalan: ada pesan, pilihan tidak hilang", async () => {
    m.share.mockResolvedValue({ method: "busy" });
    openSelect();
    pick("D-01-OSK");
    fireEvent.click(button("Bagikan"));
    await waitFor(() =>
      expect(m.toast.error).toHaveBeenCalledWith(
        expect.stringMatching(/Masih ada proses share yang berjalan/),
      ),
    );
    expect(screen.getByRole("status")).toHaveTextContent("1 produk");
  });

  it("selama mengirim semua tombol terkunci dan tidak terkirim dua kali", async () => {
    let finish: (v: { method: string }) => void = () => {};
    m.share.mockImplementation(() => new Promise((r) => (finish = r)));
    openSelect();
    pick("D-01-OSK");
    fireEvent.click(button("Bagikan"));
    await waitFor(() => expect(button("Bagikan")).toBeDisabled());
    expect(button("Unduh")).toBeDisabled();
    expect(button("Selesai")).toBeDisabled();
    fireEvent.click(button("Bagikan"));
    pick("D-02-SFN");
    expect(screen.getByRole("status")).toHaveTextContent("1 produk");
    expect(m.share).toHaveBeenCalledTimes(1);
    finish({ method: "share-file" });
    await waitFor(() => expect(button("Pilih")).toBeInTheDocument());
  });
});

describe("Unduh banyak", () => {
  it("satu zip, nama file kode dan ukuran berharga pertama", async () => {
    const anchors: HTMLAnchorElement[] = [];
    const create = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation((tag: string, opts?: any) => {
      const el = create(tag, opts);
      if (tag === "a") anchors.push(el as HTMLAnchorElement);
      return el;
    });
    openSelect();
    pick("D-03-KTN");
    pick("D-01-OSK");
    pick("D-02-SFN");
    fireEvent.click(button("Unduh"));
    await waitFor(() => expect(m.toast.success).toHaveBeenCalledWith("3 gambar berhasil diunduh."));
    expect(m.zipFile.mock.calls).toEqual([
      ["D-01-OSK-Midi.png", "TESTDATA", { base64: true }],
      ["D-02-SFN.png", "TESTDATA", { base64: true }],
      ["D-03-KTN-GamisJumbo.png", "TESTDATA", { base64: true }],
    ]);
    expect(m.toPng).toHaveBeenCalledWith(expect.any(HTMLElement), { pixelRatio: 3 });
    expect(anchors.filter((a) => a.download).map((a) => a.download)).toEqual([
      "simpan-gambar-2026-08-25.zip",
    ]);
    expect(globalThis.URL.revokeObjectURL).toHaveBeenCalled();
    expect(button("Pilih")).toBeInTheDocument();
  });

  it("menampilkan kemajuan selama proses", async () => {
    let finish: (v: string) => void = () => {};
    m.toPng.mockImplementation(() => new Promise((r) => (finish = r)));
    openSelect();
    pick("D-01-OSK");
    fireEvent.click(button("Unduh"));
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Memproses 1/1D-01-OSK"),
    );
    expect(button("Bagikan")).toBeDisabled();
    await waitFor(() => expect(m.toPng).toHaveBeenCalled());
    finish("data:image/png;base64,TESTDATA");
    await waitFor(() => expect(button("Pilih")).toBeInTheDocument());
  });

  it("produk berkolase memakai file kolasenya, yang lain gambar kode", async () => {
    m.kolaseByKode = { "D-01-OSK": { image: "k1.png", thumb: "k1.jpg" } };
    const blob = new Blob(["kolase"], { type: "image/png" });
    m.fetchKolaseFile.mockResolvedValue({ blob, fileName: "D-01-OSK-kolase.png" });
    openSelect();
    pick("D-01-OSK");
    pick("D-03-KTN");
    fireEvent.click(button("Unduh"));
    await waitFor(() => expect(m.zipGenerate).toHaveBeenCalled());
    expect(m.zipFile).toHaveBeenCalledWith("D-01-OSK-kolase.png", blob);
    expect(m.zipFile).toHaveBeenCalledWith("D-03-KTN-GamisJumbo.png", "TESTDATA", {
      base64: true,
    });
    expect(m.toPng).toHaveBeenCalledTimes(1);
  });

  it("kolase gagal diambil: pakai gambar kode seperti biasa", async () => {
    m.kolaseByKode = { "D-01-OSK": { image: "k1.png", thumb: "k1.jpg" } };
    m.fetchKolaseFile.mockResolvedValue(null);
    openSelect();
    pick("D-01-OSK");
    fireEvent.click(button("Unduh"));
    await waitFor(() => expect(m.zipGenerate).toHaveBeenCalled());
    expect(m.zipFile).toHaveBeenCalledWith("D-01-OSK-Midi.png", "TESTDATA", { base64: true });
  });

  it("gagal membuat gambar: ada pesan dan pilihan tidak hilang", async () => {
    m.toPng.mockRejectedValue(new Error("x"));
    openSelect();
    pick("D-01-OSK");
    fireEvent.click(button("Unduh"));
    await waitFor(() => expect(m.toast.error).toHaveBeenCalled());
    expect(screen.getByRole("status")).toHaveTextContent("1 produk");
  });
});
