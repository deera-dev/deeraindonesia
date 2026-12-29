import { act, fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../../../../../test/helpers/renderWithRouter.jsx";

const favState = { favoriteKodes: new Set(), toggle: vi.fn() };
vi.mock("../../favorites/hooks", () => ({
  useFavorites: () => favState,
}));

const { default: CatalogSlide } = await import("./CatalogSlide");

let ioCallback;
let ioInstances;

class FakeIntersectionObserver {
  constructor(cb) {
    ioCallback = cb;
    ioInstances.push(this);
  }
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

beforeEach(() => {
  ioInstances = [];
  window.IntersectionObserver = FakeIntersectionObserver as unknown as typeof IntersectionObserver;
  favState.favoriteKodes = new Set();
  favState.toggle.mockReset();
});

async function renderSlide(props) {
  return renderWithRouter({
    initialPath: "/",
    routes: { "/": () => <CatalogSlide {...props} /> },
  });
}

const baseModel = { kode: "D-07-OSK", nama: "Gamis Dewi", image: "gamis-dewi" };

describe("CatalogSlide", () => {
  it("render kode produk tanpa nama, img loading lazy saat bukan slide pertama", async () => {
    await renderSlide({ model: baseModel, isLast: false });
    expect(screen.getAllByText("D-07-OSK")).toHaveLength(2);
    expect(screen.queryByText(/Gamis Dewi/)).toBeNull();
    const img = screen.getByAltText("D-07-OSK");
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img).toHaveAttribute("fetchpriority", "auto");
  });

  it("ada tombol Tanya WhatsApp untuk produk ini (versi HP dan komputer)", async () => {
    await renderSlide({ model: baseModel, isLast: false });
    const links = screen.getAllByRole("link", { name: "Tanya D-07-OSK via WhatsApp" });
    expect(links.length).toBe(2);
    expect(decodeURIComponent(links[0].getAttribute("href") ?? "")).toMatch(/produk D-07-OSK$/);
  });

  it("img loading eager saat isFirst (slide pertama)", async () => {
    await renderSlide({ model: baseModel, isLast: false, isFirst: true });
    const img = screen.getByAltText("D-07-OSK");
    expect(img).toHaveAttribute("loading", "eager");
    expect(img).toHaveAttribute("fetchpriority", "high");
  });

  it("tidak render badge Habis saat soldOut=false", async () => {
    await renderSlide({ model: baseModel, isLast: false, soldOut: false });
    expect(screen.queryByText("Habis")).toBeNull();
  });

  it("render badge Habis (desktop+mobile) saat soldOut=true", async () => {
    await renderSlide({ model: baseModel, isLast: false, soldOut: true });
    expect(screen.getAllByText("Habis").length).toBe(2);
  });

  it("tidak render badge ukuran saat model.variants kosong/tidak ada", async () => {
    const { container } = await renderSlide({ model: baseModel, isLast: false });
    expect(container.querySelector(".flex-wrap.gap-2")).toBeNull();
  });

  it("render badge ukuran (desktop+mobile) saat model.variants ada", async () => {
    await renderSlide({
      model: { ...baseModel, variants: [{ size: "Midi" }, { size: "Gamis Jumbo" }] },
      isLast: false,
    });
    expect(screen.getAllByText("Midi").length).toBe(2);
    expect(screen.getAllByText("Gamis Jumbo").length).toBe(2);
  });

  it("render dot indicator mobile saat isLast=false, sembunyi saat isLast=true", async () => {
    const { container: c1 } = await renderSlide({ model: baseModel, isLast: false });
    expect(c1.querySelector(".animate-pulse")).toBeTruthy();

    const { container: c2 } = await renderSlide({
      model: { ...baseModel, kode: "D-08-OSK" },
      isLast: true,
    });
    expect(c2.querySelector(".animate-pulse")).toBeNull();
  });

  it("Link mengarah ke /code/:kode dengan aria-label berisi kode produk", async () => {
    await renderSlide({ model: baseModel, isLast: false });
    const link = screen.getByRole("link", { name: "Lihat detail D-07-OSK" });
    expect(link).toHaveAttribute("href", "/code/D-07-OSK");
  });

  it("opacity img berubah dari intersection observer callback (active state)", async () => {
    const { container } = await renderSlide({ model: baseModel, isLast: false });
    const img = screen.getByAltText("D-07-OSK");
    expect(img.style.opacity).toBe("0");

    act(() => {
      ioCallback([{ isIntersecting: true }]);
    });
    expect(img.style.opacity).toBe("1");

    act(() => {
      ioCallback([{ isIntersecting: false }]);
    });
    expect(img.style.opacity).toBe("0");

    expect(ioInstances[0].observe).toHaveBeenCalled();
  });

  it("disconnect observer saat unmount", async () => {
    const { unmount } = await renderSlide({ model: baseModel, isLast: false });
    const instance = ioInstances[0];
    unmount();
    expect(instance.disconnect).toHaveBeenCalledTimes(1);
  });
});

describe("CatalogSlide — badge Terlaris/Baru/Stok Terbatas/Video/Foto", () => {
  it("tidak render badge apa pun saat semua flag false/kosong", async () => {
    const { container } = await renderSlide({ model: baseModel, isLast: false });
    expect(screen.queryByText("Baru")).toBeNull();
    expect(container.querySelector(".top-6.left-6")).toBeNull();
  });

  it("render badge Baru saat prop baru=true (bukan lagi dihitung dari created_at)", async () => {
    await renderSlide({ model: baseModel, isLast: false, baru: true });
    expect(screen.getAllByText("Baru").length).toBe(2);
  });

  it("render badge Terlaris sesuai label periode", async () => {
    await renderSlide({ model: baseModel, isLast: false, terlarisPeriode: "7d" });
    expect(screen.getAllByText(/Terlaris 7 Hari/).length).toBe(2);
  });

  it("render badge Stok Terbatas saat prop limitedStok=true", async () => {
    await renderSlide({ model: baseModel, isLast: false, limitedStok: true });
    expect(screen.getAllByText("Stok Terbatas").length).toBe(2);
  });

  it("render badge VIDEO saat model.video ada", async () => {
    await renderSlide({
      model: { ...baseModel, video: "https://example.com/v.mp4" },
      isLast: false,
    });
    expect(screen.getAllByText(/Video/).length).toBe(2);
  });

  it("render badge +N FOTO saat model.detail ada isinya", async () => {
    await renderSlide({
      model: { ...baseModel, detail: ["a.jpg", "b.jpg", "c.jpg"] },
      isLast: false,
    });
    expect(screen.getAllByText("+3 Foto").length).toBe(2);
  });

  it("tidak render badge FOTO saat model.detail kosong", async () => {
    await renderSlide({ model: { ...baseModel, detail: [] }, isLast: false });
    expect(screen.queryByText(/Foto/)).toBeNull();
  });
});

describe("CatalogSlide — thumbnail seri warna", () => {
  it("TIDAK render thumbnail seri warna saat model.seri_warna kosong/tidak ada", async () => {
    await renderSlide({ model: baseModel, isLast: false });
    expect(screen.queryAllByAltText("Seri warna D-07-OSK").length).toBe(0);
  });

  it("render thumbnail seri warna (mobile & desktop) dengan src & alt yang benar saat model.seri_warna ada", async () => {
    await renderSlide({
      model: { ...baseModel, seri_warna: "seri-warna-d07" },
      isLast: false,
    });
    const thumbs = screen.getAllByAltText("Seri warna D-07-OSK");
    expect(thumbs.length).toBe(2);
    for (const thumb of thumbs) {
      expect(thumb).toHaveAttribute("src", "seri-warna-d07");
      expect(thumb).toHaveAttribute("loading", "lazy");
    }
  });
});

describe("CatalogSlide — onActive & registerNode", () => {
  it("memanggil onActive(kode) saat intersecting true, tidak memanggil saat false", async () => {
    const onActive = vi.fn();
    await renderSlide({ model: baseModel, isLast: false, onActive });

    act(() => {
      ioCallback([{ isIntersecting: false }]);
    });
    expect(onActive).not.toHaveBeenCalled();

    act(() => {
      ioCallback([{ isIntersecting: true }]);
    });
    expect(onActive).toHaveBeenCalledWith("D-07-OSK");
  });

  it("memanggil registerNode(kode, node) saat mount, registerNode(kode, null) saat unmount", async () => {
    const registerNode = vi.fn();
    const { unmount } = await renderSlide({ model: baseModel, isLast: false, registerNode });

    expect(registerNode).toHaveBeenCalledWith("D-07-OSK", expect.any(HTMLElement));

    unmount();
    expect(registerNode).toHaveBeenCalledWith("D-07-OSK", null);
  });
});

describe("CatalogSlide — tombol favorit", () => {
  it("render bintang kosong saat produk belum difavoritkan", async () => {
    await renderSlide({ model: baseModel, isLast: false });
    expect(screen.getAllByRole("button", { name: "Tambah ke favorit" }).length).toBe(2);
  });

  it("render bintang penuh saat kode ada di favoriteKodes", async () => {
    favState.favoriteKodes = new Set(["D-07-OSK"]);
    await renderSlide({ model: baseModel, isLast: false });
    expect(screen.getAllByRole("button", { name: "Hapus dari favorit" }).length).toBe(2);
  });

  it("klik tombol favorit memanggil toggle(kode) TANPA navigasi ke halaman detail", async () => {
    await renderSlide({ model: baseModel, isLast: false });
    const [btn] = screen.getAllByRole("button", { name: "Tambah ke favorit" });
    fireEvent.click(btn);
    expect(favState.toggle).toHaveBeenCalledWith("D-07-OSK");
  });
});

describe("CatalogSlide — label seri grosir", () => {
  it("menampilkan jumlah warna per seri saat produk punya > 1 warna", async () => {
    await renderSlide({
      model: { ...baseModel, warna: ["HITAM", "MERAH", "NAVY"] },
      isLast: false,
    });
    expect(screen.getByText("1 Seri · 3 Warna")).toBeInTheDocument();
    expect(screen.getByText("Grosir · 1 Seri · 3 Warna")).toBeInTheDocument();
  });

  it("TIDAK menampilkan label seri saat produk hanya 1 warna / tanpa warna", async () => {
    await renderSlide({ model: { ...baseModel, warna: ["HITAM"] }, isLast: false });
    expect(screen.queryByText(/Seri ·/)).toBeNull();
  });
});
