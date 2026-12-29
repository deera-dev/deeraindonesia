import { fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../../../../../test/helpers/renderWithRouter.jsx";

const productState = { product: undefined as unknown, loading: false, error: null as unknown };
const productsListState = { products: [] as unknown[] };
const receivedKode = [];
let lastKode;

vi.mock("../../../shared/products/hooks", () => ({
  useProduct: (kode) => {
    lastKode = kode;
    receivedKode.push(kode as never);
    return productState;
  },
  useProducts: () => productsListState,
}));

const trackEvent = vi.fn();
vi.mock("../../analytics", () => ({ trackEvent: (...a) => trackEvent(...a) }));

const shareProductViaWA = vi.fn().mockResolvedValue({ method: "share-file" });
vi.mock("../utils", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    shareProductViaWA: (...args) => shareProductViaWA(...args),
  };
});

let soldOutSetValue = new Set();
let limitedStokSetValue = new Set();
let baruSetValue = new Set();
let terlarisMapValue = new Map();
vi.mock("../../product-catalog/hooks", () => ({
  useSoldOutSet: () => soldOutSetValue,
  useLimitedStokSet: () => limitedStokSetValue,
  useBaruSet: () => baruSetValue,
  useTerlarisMap: () => terlarisMapValue,
}));

const favToggle = vi.fn();
let favoriteKodesValue = new Set();
vi.mock("../../favorites/hooks", () => ({
  useFavorites: () => ({ favoriteKodes: favoriteKodesValue, toggle: favToggle }),
}));

const { default: ProductDetailPage } = await import("./ProductDetailPage");

let imageInstances;
class FakeImage {
  _src?: string;
  onload?: () => void;
  constructor() {
    imageInstances.push(this);
  }
  set src(value) {
    this._src = value;
    Promise.resolve().then(() => {
      if (this.onload) this.onload();
    });
  }
  get src() {
    return this._src;
  }
}

async function renderAt(kode = "D-07-OSK") {
  return renderWithRouter({
    initialPath: `/code/${kode}`,
    routes: {
      "/code/$kode": ProductDetailPage,
      "/catalog": () => <div>CATALOG-PLACEHOLDER</div>,
    },
  });
}

beforeEach(() => {
  productState.product = undefined;
  productState.loading = false;
  productState.error = null;
  productsListState.products = [];
  receivedKode.length = 0;
  lastKode = undefined;
  shareProductViaWA.mockReset().mockResolvedValue({ method: "share-file" });
  soldOutSetValue = new Set();
  limitedStokSetValue = new Set();
  baruSetValue = new Set();
  terlarisMapValue = new Map();
  favoriteKodesValue = new Set();
  favToggle.mockReset();
  imageInstances = [];
  window.Image = FakeImage as never;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("ProductDetailPage", () => {
  it("memanggil useProduct dengan kode dari URL param", async () => {
    productState.product = { kode: "D-07-OSK" };
    await renderAt("D-07-OSK");
    expect(lastKode).toBe("D-07-OSK");
  });

  it("menampilkan LOADING saat loading=true", async () => {
    productState.loading = true;
    await renderAt();
    expect(screen.getByText("Memuat...")).toBeInTheDocument();
  });

  it("menampilkan pesan error saat error tersedia", async () => {
    productState.error = { message: "Network down" };
    await renderAt();
    expect(screen.getByText("Produk gagal dimuat")).toBeInTheDocument();
    expect(screen.getByText("Periksa internet lalu coba lagi.")).toBeInTheDocument();
    expect(screen.queryByText("Network down")).toBeNull();
    expect(screen.getByRole("button", { name: "Coba lagi" })).toBeInTheDocument();
  });

  it("redirect ke /catalog saat product null", async () => {
    productState.product = null;
    await renderAt();
    await waitFor(() => expect(screen.getByText("CATALOG-PLACEHOLDER")).toBeInTheDocument());
  });

  it("redirect ke /catalog saat product undefined", async () => {
    productState.product = undefined;
    await renderAt();
    await waitFor(() => expect(screen.getByText("CATALOG-PLACEHOLDER")).toBeInTheDocument());
  });

  it("render detail produk: kode, bahan, variants, link WhatsApp, tanpa nama produk", async () => {
    productState.product = {
      kode: "D-07-OSK",
      nama: "Gamis Dewi",
      bahan: "Ceruti Babydoll",
      image: "gamis-dewi-main.jpg",
      variants: [
        { size: "Midi", ld: 110, pb: 130 },
        { size: "Gamis Jumbo", ld: 120, pb: 140 },
      ],
    };
    await renderAt();

    expect(screen.getByText("D-07-OSK")).toBeInTheDocument();
    expect(screen.queryByText(/Gamis Dewi/)).toBeNull();
    expect(screen.queryByAltText(/Gamis Dewi/)).toBeNull();
    expect(screen.getByText("Ceruti Babydoll")).toBeInTheDocument();
    expect(screen.getByText("← Katalog")).toHaveAttribute("href", "/catalog");

    expect(screen.getAllByText("Midi").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Gamis Jumbo").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("LD")).toHaveLength(2);
    expect(screen.getAllByText("PB")).toHaveLength(2);

    const waLink = screen.getByText("Tanya via WhatsApp").closest("a")!;
    expect(waLink).toHaveAttribute(
      "href",
      expect.stringContaining("https://wa.me/62811947254?text="),
    );
    expect(decodeURIComponent(waLink.getAttribute("href") ?? "")).toMatch(
      /saya tertarik ambil grosir per seri produk D-07-OSK$/,
    );
  });

  it("tidak menampilkan bahan saat product.bahan kosong/tidak ada", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    await renderAt();
    expect(screen.queryByText("Ceruti Babydoll")).toBeNull();
  });

  it("tidak menampilkan section Ukuran saat variants tidak ada", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    await renderAt();
    expect(screen.queryByText("Ukuran")).toBeNull();
  });

  it("menampilkan pesan foto belum tersedia & tidak render background blur saat tidak ada foto/video sama sekali", async () => {
    productState.product = { kode: "D-07-OSK" };
    const { container } = await renderAt();
    expect(screen.getByText("Foto belum tersedia")).toBeInTheDocument();
    expect(container.querySelector(".blur-md")).toBeNull();
  });

  it("tidak menampilkan video/foto saat product.video null & tidak ada image", async () => {
    productState.product = { kode: "D-07-OSK", video: null };
    const { container } = await renderAt();
    expect(container.querySelector("video")).toBeNull();
    expect(screen.getByText("Foto belum tersedia")).toBeInTheDocument();
  });
});

describe("ProductDetailPage — hero image blur-up", () => {
  it("hero tampil pakai versi blur (width kecil) sebelum full-res selesai dimuat, lalu ganti ke full-res", async () => {
    productState.product = {
      kode: "D-07-OSK",
      image: "https://res.cloudinary.com/demo/image/upload/v1/gamis-dewi.jpg",
    };
    await renderAt();

    const hero = screen.getByAltText("D-07-OSK");
    expect(hero.getAttribute("src")).toContain("w_48");
    expect(hero.className).toContain("blur-md");

    await waitFor(() => expect(hero.className).not.toContain("blur-md"));
    expect(hero.getAttribute("src")).toContain("w_1400");
  });

  it("foto pertama (index 0) dapat fetchpriority high, sisanya auto", async () => {
    productState.product = {
      kode: "D-07-OSK",
      image: "gamis-dewi.jpg",
      detail: ["detail-1.jpg"],
    };
    await renderAt();
    const hero = screen.getByAltText("D-07-OSK");
    expect(hero).toHaveAttribute("fetchpriority", "high");

    fireEvent.click(screen.getByRole("button", { name: "Lihat foto 2" }));
    const hero2 = screen.getByAltText("D-07-OSK 2");
    expect(hero2).toHaveAttribute("fetchpriority", "auto");
  });
});

describe("ProductDetailPage — badge Video & jumlah Foto di atas galeri", () => {
  it("tidak menampilkan badge apa pun saat cuma 1 foto & tanpa video", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    await renderAt();
    expect(screen.queryByText(/Video/)).toBeNull();
    expect(screen.queryByText(/Foto/)).toBeNull();
  });

  it("menampilkan badge jumlah foto saat foto > 1", async () => {
    productState.product = {
      kode: "D-07-OSK",
      image: "gamis-dewi.jpg",
      detail: ["d1.jpg", "d2.jpg"],
    };
    await renderAt();
    expect(screen.getByText("3 Foto")).toBeInTheDocument();
  });

  it("menampilkan badge Video saat product.video ada", async () => {
    productState.product = {
      kode: "D-07-OSK",
      image: "gamis-dewi.jpg",
      video: "https://res.cloudinary.com/demo/video/upload/v1/gamis-dewi.mp4",
    };
    await renderAt();
    expect(screen.getByText(/Video/)).toBeInTheDocument();
  });
});

describe("ProductDetailPage — galeri foto + video tergabung (thumbnail strip & hero)", () => {
  it("hero menampilkan foto utama dulu (bukan video) walau video ada, video dijangkau via thumbnail", async () => {
    productState.product = {
      kode: "D-07-OSK",
      image: "gamis-main.jpg",
      video: "https://res.cloudinary.com/demo/video/upload/v1/gamis-dewi.mp4",
    };
    const { container } = await renderAt();
    expect(screen.getByAltText("D-07-OSK")).toBeInTheDocument();
    expect(container.querySelector("video")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Lihat video produk" }));
    const video = container.querySelector("video")!;
    expect(video).toBeInTheDocument();
    expect(video).toHaveAttribute(
      "src",
      "https://res.cloudinary.com/demo/video/upload/f_auto,q_auto/v1/gamis-dewi.mp4",
    );
    expect(video).toHaveAttribute("poster");
    expect(video.getAttribute("poster")).toContain(".jpg");
  });

  it("hero langsung menampilkan video kalau produk cuma punya video (tanpa foto)", async () => {
    productState.product = {
      kode: "D-07-OSK",
      video: "https://res.cloudinary.com/demo/video/upload/v1/gamis-dewi.mp4",
    };
    const { container } = await renderAt();
    const video = container.querySelector("video")!;
    expect(video).toBeInTheDocument();
    expect(video).toHaveAttribute(
      "src",
      "https://res.cloudinary.com/demo/video/upload/f_auto,q_auto/v1/gamis-dewi.mp4",
    );
  });

  it("tidak render thumbnail strip saat cuma 1 media (satu foto, tanpa video/detail)", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    await renderAt();
    expect(screen.queryByRole("button", { name: /Lihat foto/ })).toBeNull();
  });

  it("render thumbnail strip sejumlah foto + video, klik thumbnail mengganti hero", async () => {
    productState.product = {
      kode: "D-07-OSK",
      image: "gamis-main.jpg",
      detail: ["d1.jpg"],
      video: "https://res.cloudinary.com/demo/video/upload/v1/gamis-dewi.mp4",
    };
    await renderAt();

    expect(screen.getByRole("button", { name: "Lihat foto 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lihat foto 2" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lihat video produk" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Lihat foto 2" }));
    expect(screen.getByAltText("D-07-OSK 2")).toBeInTheDocument();
  });

  it("thumbnail aktif punya aria-current true, yang lain false", async () => {
    productState.product = {
      kode: "D-07-OSK",
      image: "gamis-main.jpg",
      detail: ["d1.jpg"],
    };
    await renderAt();
    const thumb1 = screen.getByRole("button", { name: "Lihat foto 1" });
    const thumb2 = screen.getByRole("button", { name: "Lihat foto 2" });
    expect(thumb1).toHaveAttribute("aria-current", "true");
    expect(thumb2).toHaveAttribute("aria-current", "false");

    fireEvent.click(thumb2);
    expect(thumb1).toHaveAttribute("aria-current", "false");
    expect(thumb2).toHaveAttribute("aria-current", "true");
  });
});

describe("ProductDetailPage — counter posisi mengambang", () => {
  it("tidak menampilkan counter saat cuma 1 media", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    await renderAt();
    expect(screen.queryByText("1 / 1")).toBeNull();
  });

  it("menampilkan counter X / Y & update saat pindah thumbnail", async () => {
    productState.product = {
      kode: "D-07-OSK",
      image: "gamis-main.jpg",
      detail: ["d1.jpg"],
    };
    await renderAt();
    expect(screen.getByText("1 / 2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Lihat foto 2" }));
    expect(screen.getByText("2 / 2")).toBeInTheDocument();
  });
});

describe("ProductDetailPage — tombol Share Produk", () => {
  it("render tombol SHARE PRODUK", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    await renderAt();
    expect(screen.getByText("Bagikan")).toBeInTheDocument();
  });

  it("klik SHARE PRODUK memanggil shareProductViaWA(product)", async () => {
    const product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    productState.product = product;
    await renderAt();

    fireEvent.click(screen.getByText("Bagikan"));
    expect(shareProductViaWA).toHaveBeenCalledWith(product);

    await waitFor(() => expect(screen.getByText("Bagikan")).toBeInTheDocument());
  });

  it("menampilkan Membagikan... & menonaktifkan tombol selama proses share", async () => {
    let resolveShare;
    shareProductViaWA.mockReset().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveShare = resolve;
        }),
    );
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    await renderAt();

    fireEvent.click(screen.getByText("Bagikan"));

    expect(await screen.findByText("Membagikan...")).toBeInTheDocument();
    expect(screen.getByText("Membagikan...").closest("button")).toBeDisabled();

    resolveShare({ method: "share-file" });
    await waitFor(() => expect(screen.getByText("Bagikan")).toBeInTheDocument());
  });
});

describe("ProductDetailPage — navigasi sebelumnya/selanjutnya", () => {
  const products = [
    { kode: "A", image: "a.jpg", created_at: "2026-01-01" },
    { kode: "D-07-OSK", image: "gamis-dewi.jpg", created_at: "2026-02-01" },
    { kode: "C", image: "c.jpg", created_at: "2026-03-01" },
  ];

  it("render tombol Sebelumnya & Selanjutnya saat ada tetangga", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    productsListState.products = products;
    await renderAt("D-07-OSK");

    const prevLink = screen.getByText("← Sebelumnya").closest("a");
    const nextLink = screen.getByText("Selanjutnya →").closest("a");
    expect(prevLink).toHaveAttribute("href", "/code/C");
    expect(nextLink).toHaveAttribute("href", "/code/A");
  });

  it("tidak render tombol Sebelumnya saat produk berada di posisi pertama", async () => {
    productState.product = { kode: "C", image: "c.jpg" };
    productsListState.products = products;
    await renderAt("C");
    expect(screen.queryByText("← Sebelumnya")).toBeNull();
    expect(screen.getByText("Selanjutnya →")).toBeInTheDocument();
  });

  it("tidak render blok navigasi sama sekali saat hanya ada satu produk", async () => {
    productState.product = { kode: "A", image: "a.jpg" };
    productsListState.products = [{ kode: "A", image: "a.jpg" }];
    await renderAt("A");
    expect(screen.queryByText("← Sebelumnya")).toBeNull();
    expect(screen.queryByText("Selanjutnya →")).toBeNull();
  });
});

describe("ProductDetailPage — lightbox galeri foto & video", () => {
  it("klik foto membuka lightbox, tombol tutup menutupnya", async () => {
    productState.product = {
      kode: "D-07-OSK",
      image: "gamis-dewi-main.jpg",
      detail: ["gamis-dewi-detail-1.jpg"],
    };
    await renderAt();

    expect(screen.queryByRole("button", { name: "Tutup galeri" })).toBeNull();

    const mainImg = screen.getByAltText("D-07-OSK");
    fireEvent.click(mainImg);

    expect(screen.getByRole("button", { name: "Tutup galeri" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Tutup galeri" }));
    expect(screen.queryByRole("button", { name: "Tutup galeri" })).toBeNull();
  });

  it("dari lightbox foto bisa navigasi Berikutnya sampai mencapai slide video", async () => {
    productState.product = {
      kode: "D-07-OSK",
      image: "gamis-main.jpg",
      video: "https://res.cloudinary.com/demo/video/upload/v1/gamis-dewi.mp4",
    };
    const { container } = await renderAt();

    fireEvent.click(screen.getByAltText("D-07-OSK"));
    expect(screen.getByRole("button", { name: "Tutup galeri" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Berikutnya" }));

    const lightboxVideo = container.querySelector("video")!;
    expect(lightboxVideo).toBeInTheDocument();
    expect(lightboxVideo).toHaveAttribute(
      "src",
      "https://res.cloudinary.com/demo/video/upload/f_auto,q_auto/v1/gamis-dewi.mp4",
    );
  });
});

describe("ProductDetailPage — status ketersediaan", () => {
  it("tidak menampilkan badge apa pun saat produk tersedia normal", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    await renderAt();
    expect(screen.queryByText("Habis")).toBeNull();
    expect(screen.queryByText("Stok Terbatas")).toBeNull();
  });

  it("menampilkan badge Habis saat kode ada di soldOutSet", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    soldOutSetValue = new Set(["D-07-OSK"]);
    await renderAt();
    expect(screen.getByText("Habis")).toBeInTheDocument();
  });

  it("menampilkan badge Stok Terbatas saat kode ada di limitedStokSet", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    limitedStokSetValue = new Set(["D-07-OSK"]);
    await renderAt();
    expect(screen.getByText("Stok Terbatas")).toBeInTheDocument();
  });

  it("badge Habis diprioritaskan, Stok Terbatas disembunyikan kalau keduanya true", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    soldOutSetValue = new Set(["D-07-OSK"]);
    limitedStokSetValue = new Set(["D-07-OSK"]);
    await renderAt();
    expect(screen.getByText("Habis")).toBeInTheDocument();
    expect(screen.queryByText("Stok Terbatas")).toBeNull();
  });

  it("menampilkan badge Baru saat kode ada di baruSet", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    baruSetValue = new Set(["D-07-OSK"]);
    await renderAt();
    expect(screen.getByText("Baru")).toBeInTheDocument();
  });

  it("menampilkan badge Terlaris sesuai periode terbaik di terlarisMap", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    terlarisMapValue = new Map([["D-07-OSK", "30d"]]);
    await renderAt();
    expect(screen.getByText(/Terlaris 30 Hari/)).toBeInTheDocument();
  });
});

describe("ProductDetailPage — tombol favorit", () => {
  it("render bintang kosong saat produk belum difavoritkan", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    await renderAt();
    expect(screen.getByRole("button", { name: "Tambah ke favorit" })).toBeInTheDocument();
  });

  it("render bintang penuh saat produk sudah difavoritkan", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    favoriteKodesValue = new Set(["D-07-OSK"]);
    await renderAt();
    expect(screen.getByRole("button", { name: "Hapus dari favorit" })).toBeInTheDocument();
  });

  it("klik tombol favorit memanggil toggle(kode)", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    await renderAt();
    fireEvent.click(screen.getByRole("button", { name: "Tambah ke favorit" }));
    expect(favToggle).toHaveBeenCalledWith("D-07-OSK");
  });
});

describe("ProductDetailPage — ukuran", () => {
  it("tiap ukuran satu baris dengan LD dan PB", async () => {
    productState.product = {
      kode: "D-07-OSK",
      image: "gamis-dewi.jpg",
      variants: [
        { size: "Midi", ld: 110, pb: 130 },
        { size: "Gamis", ld: 110 },
      ],
    };
    await renderAt();
    expect(screen.getByRole("row", { name: /^Midi/ }).textContent).toBe("MidiLD110 cmPB130 cm");
    expect(screen.getByRole("row", { name: /^Gamis/ }).textContent).toBe("GamisLD110 cm");
  });
});

describe("ProductDetailPage — Foto Seri Warna ikut galeri & section sidebar desktop (redesign putaran 2)", () => {
  it("seri_warna ikut masuk media: menambah jumlah badge foto & muncul di thumbnail strip", async () => {
    productState.product = {
      kode: "D-07-OSK",
      image: "gamis-main.jpg",
      seri_warna: "gamis-seriwarna.jpg",
      detail: ["d1.jpg"],
    };
    await renderAt();
    expect(screen.getByText("3 Foto")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lihat foto 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lihat foto 2" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lihat foto 3" })).toBeInTheDocument();
  });

  it("menampilkan section 'Seri Warna' di sidebar saat product.seri_warna ada", async () => {
    productState.product = {
      kode: "D-07-OSK",
      image: "gamis-main.jpg",
      seri_warna: "gamis-seriwarna.jpg",
    };
    await renderAt();
    expect(screen.getByText("Seri Warna")).toBeInTheDocument();
  });

  it("tidak menampilkan section 'Seri Warna' saat product.seri_warna kosong", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-main.jpg" };
    await renderAt();
    expect(screen.queryByText("Seri Warna")).toBeNull();
  });

  it("klik section 'Seri Warna' di sidebar membuka lightbox pada slide seri warna yang benar", async () => {
    productState.product = {
      kode: "D-07-OSK",
      image: "gamis-main.jpg",
      seri_warna: "gamis-seriwarna.jpg",
      detail: ["d1.jpg"],
    };
    await renderAt();

    fireEvent.click(screen.getByRole("button", { name: "Lihat seri warna D-07-OSK" }));

    expect(screen.getByRole("button", { name: "Tutup galeri" })).toBeInTheDocument();
    expect(screen.getAllByText("2 / 3").length).toBeGreaterThanOrEqual(1);
  });

  it("foto seri_warna ditampilkan object-contain (tidak kepotong) saat jadi hero aktif via thumbnail strip; foto lain tetap object-cover", async () => {
    productState.product = {
      kode: "D-07-OSK",
      image: "gamis-main.jpg",
      seri_warna: "gamis-seriwarna.jpg",
    };
    await renderAt();

    const heroMain = screen.getByAltText("D-07-OSK");
    expect(heroMain.className).toContain("object-cover");
    expect(heroMain.className).not.toContain("object-contain");

    fireEvent.click(screen.getByRole("button", { name: "Lihat foto 2" }));

    const heroSeriWarna = screen.getByAltText("D-07-OSK 2");
    expect(heroSeriWarna.className).toContain("object-contain");
    expect(heroSeriWarna.className).not.toContain("object-cover");
    expect(screen.queryByRole("button", { name: "Tutup galeri" })).toBeNull();
  });
});

describe("ProductDetailPage — satu tombol Tanya dan satu tombol Bagikan", () => {
  it("hanya ada satu tombol Tanya via WhatsApp dan satu tombol Bagikan", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    await renderAt();
    expect(screen.getAllByRole("link", { name: /Tanya via WhatsApp/ })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Bagikan Produk" })).toHaveLength(1);
  });

  it("tombol di samping favorit hanya favorit (ikon dobel di atas sudah dihapus)", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    await renderAt();
    const favoriteBtn = screen.getByRole("button", { name: "Tambah ke favorit" });
    expect(favoriteBtn.parentElement!.children).toHaveLength(1);
  });
});

describe("ProductDetailPage — color-swatch picker (warna_images, 2026-08)", () => {
  it("tidak menampilkan swatch warna apa pun saat product.warna_images kosong/tidak ada", async () => {
    productState.product = {
      kode: "D-07-OSK",
      image: "gamis-main.jpg",
      warna: ["HITAM", "MERAH"],
    };
    await renderAt();
    expect(screen.queryByRole("button", { name: /Pilih warna/ })).toBeNull();
  });

  it("render satu swatch per warna yang punya foto (default + warna_images), warna default aktif duluan", async () => {
    productState.product = {
      kode: "D-012-ZUR",
      image: "gamis-hitam.jpg",
      detail: ["hitam-detail1.jpg"],
      warna: ["HITAM", "MERAH", "BIRU", "HIJAU"],
      warna_images: {
        MERAH: { image: "gamis-merah.jpg" },
        BIRU: { image: "gamis-biru.jpg", detail: ["biru-detail1.jpg"] },
      },
    };
    await renderAt();

    const hitam = screen.getByRole("button", { name: "Pilih warna HITAM" });
    const merah = screen.getByRole("button", { name: "Pilih warna MERAH" });
    const biru = screen.getByRole("button", { name: "Pilih warna BIRU" });
    expect(hitam).toBeInTheDocument();
    expect(merah).toBeInTheDocument();
    expect(biru).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pilih warna HIJAU" })).toBeNull();

    expect(hitam).toHaveAttribute("aria-current", "true");
    expect(merah).toHaveAttribute("aria-current", "false");
    expect(biru).toHaveAttribute("aria-current", "false");

    expect(screen.getByText("2 Foto")).toBeInTheDocument();
  });

  it("klik swatch warna lain mengganti hero & jumlah foto sesuai warna_images warna itu", async () => {
    productState.product = {
      kode: "D-012-ZUR",
      image: "gamis-hitam.jpg",
      detail: ["hitam-detail1.jpg"],
      warna: ["HITAM", "MERAH", "BIRU"],
      warna_images: {
        MERAH: { image: "gamis-merah.jpg" },
        BIRU: { image: "gamis-biru.jpg", detail: ["biru-detail1.jpg"] },
      },
    };
    await renderAt();

    fireEvent.click(screen.getByRole("button", { name: "Pilih warna MERAH" }));
    expect(screen.getByRole("button", { name: "Pilih warna MERAH" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(screen.getByRole("button", { name: "Pilih warna HITAM" })).toHaveAttribute(
      "aria-current",
      "false",
    );
    expect(screen.queryByText(/Foto/)).toBeNull();
    const heroMerah = screen.getByAltText("D-012-ZUR");
    expect(heroMerah.getAttribute("src")).toContain("gamis-merah");

    fireEvent.click(screen.getByRole("button", { name: "Pilih warna BIRU" }));
    expect(screen.getByText("2 Foto")).toBeInTheDocument();
    const heroBiru = screen.getByAltText("D-012-ZUR");
    expect(heroBiru.getAttribute("src")).toContain("gamis-biru");
  });

  it("section 'Seri Warna' lama TIDAK muncul saat produk sudah punya warna_images (meski seri_warna lama masih terisi)", async () => {
    productState.product = {
      kode: "D-012-ZUR",
      image: "gamis-hitam.jpg",
      seri_warna: "old-seri-warna.jpg",
      warna: ["HITAM", "MERAH"],
      warna_images: { MERAH: { image: "gamis-merah.jpg" } },
    };
    await renderAt();
    expect(screen.queryByText("Seri Warna")).toBeNull();
  });
});

describe("ProductDetailPage — event analytics", () => {
  beforeEach(() => {
    trackEvent.mockReset();
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    productState.loading = false;
  });
  it("kirim view_product saat produk tampil", async () => {
    await renderAt();
    expect(trackEvent).toHaveBeenCalledWith("view_product", { kode: "D-07-OSK" });
  });
  it("klik Tanya via WhatsApp kirim click_wa", async () => {
    await renderAt();
    fireEvent.click(screen.getByText("Tanya via WhatsApp").closest("a")!);
    expect(trackEvent).toHaveBeenCalledWith("click_wa", { kode: "D-07-OSK", place: "detail" });
  });
  it("klik Share Produk kirim share_product", async () => {
    await renderAt();
    fireEvent.click(screen.getAllByLabelText("Bagikan Produk")[0]);
    expect(trackEvent).toHaveBeenCalledWith("share_product", { kode: "D-07-OSK" });
  });
});

describe("ProductDetailPage — info grosir", () => {
  it("menampilkan catatan grosir per seri dengan jumlah warna", async () => {
    productState.product = {
      kode: "D-07-OSK",
      image: "gamis-dewi.jpg",
      warna: ["HITAM", "MERAH"],
    };
    await renderAt();
    expect(screen.getByText("Khusus Grosir · Per Seri")).toBeInTheDocument();
    expect(screen.getByText(/1 seri berisi semua 2 warna/)).toBeInTheDocument();
    expect(screen.getByText(/belum melayani pembelian satuan/)).toBeInTheDocument();
  });

  it("tanpa warna tetap menampilkan ketentuan per seri", async () => {
    productState.product = { kode: "D-07-OSK", image: "gamis-dewi.jpg" };
    await renderAt();
    expect(screen.getByText(/Pembelian per seri/)).toBeInTheDocument();
  });
});

describe("ProductDetailPage — foto dulu", () => {
  const products = [
    { kode: "D-07-OSK", image: "a.jpg", created_at: "2026-02-01" },
    { kode: "B", image: "b.jpg", created_at: "2026-01-01" },
  ];

  beforeEach(() => {
    trackEvent.mockReset();
    productState.product = {
      kode: "D-07-OSK",
      image: "a.jpg",
      detail: ["d1.jpg"],
      warna: ["HITAM", "NAVY"],
      variants: [{ size: "Midi", ld: 110, pb: 130 }],
    };
    productsListState.products = products;
  });

  it("foto datang sebelum kode, warna, dan ukuran", async () => {
    await renderAt();
    const photo = screen.getByAltText("D-07-OSK");
    for (const el of [
      screen.getByRole("heading", { level: 1, name: "D-07-OSK" }),
      screen.getByText("Warna"),
      screen.getByText("Ukuran"),
    ]) {
      expect(photo.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });

  it("menulis nama warna dan jumlah isi seri", async () => {
    await renderAt();
    expect(screen.getByText("1 seri isi 2 warna")).toBeInTheDocument();
    expect(screen.getByText("hitam")).toBeInTheDocument();
    expect(screen.getByText("navy")).toBeInTheDocument();
  });

  it("geser foto ke kiri pindah ke foto berikutnya, tanpa membuka galeri", async () => {
    await renderAt();
    const photo = screen.getByAltText("D-07-OSK");
    fireEvent.touchStart(photo, { touches: [{ clientX: 300, clientY: 200 }] });
    fireEvent.touchEnd(photo, { changedTouches: [{ clientX: 100, clientY: 210 }] });
    expect(screen.getByText("2 / 2")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("menampilkan model lain dan balik ke katalog dari foto", async () => {
    await renderAt();
    expect(screen.getByText("Model lain")).toBeInTheDocument();
    expect(screen.getByText("B").closest("a")).toHaveAttribute("href", "/code/B");
    expect(screen.getByRole("link", { name: "Kembali ke katalog" })).toHaveAttribute(
      "href",
      "/catalog",
    );
  });

  it("tombol utama tetap menanyakan model ini, semua bintang jadi tombol kedua", async () => {
    favoriteKodesValue = new Set(["D-07-OSK", "B"]);
    await renderAt();
    const main = screen.getByRole("link", { name: "Tanya model ini" });
    expect(decodeURIComponent(main.getAttribute("href") ?? "")).toMatch(/produk D-07-OSK$/);
    expect(main).toHaveClass("aurum-btn--highlight");
    fireEvent.click(main);
    expect(trackEvent).toHaveBeenCalledWith("click_wa", { kode: "D-07-OSK", place: "detail" });
    const link = screen.getByRole("link", { name: "Tanya 2 favorit" });
    expect(link).toHaveClass("aurum-btn--outline");
    expect(decodeURIComponent(link.getAttribute("href") ?? "")).toMatch(/• D-07-OSK\n• B$/);
    fireEvent.click(link);
    expect(trackEvent).toHaveBeenCalledWith("click_wa", {
      kode: "D-07-OSK",
      place: "detail_favorites",
      count: 2,
    });
    expect(screen.getByRole("button", { name: "Bagikan Produk" })).toBeInTheDocument();
  });

  it("tetap menanyakan produk ini saja kalau yang dibintangi cuma produk lain", async () => {
    favoriteKodesValue = new Set(["B", "C"]);
    await renderAt();
    expect(screen.getByRole("link", { name: "Tanya via WhatsApp" })).toBeInTheDocument();
  });

  it("tidak pernah menampilkan harga", async () => {
    await renderAt();
    expect(document.body.textContent).not.toMatch(/Rp|harga/i);
  });
});
