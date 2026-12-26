import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ProductCard from "./ProductCard";

vi.mock("@deera/shared/lib/cloudinary", () => ({
  cldUrl: (url) => `cld:${url}`,
}));

const PRODUCT = {
  kode: "D-01-OSK",
  nama: "Gamis Aisyah",
  image: "gamis.jpg",
};

function renderCard(overrides = {}) {
  return render(
    <ProductCard
      product={PRODUCT as never}
      stok={{ gudang: 5, cideng: 3, tegalgubug: 2 }}
      onTap={vi.fn()}
      onCopyWA={vi.fn()}
      isCopied={false}
      {...overrides}
    />,
  );
}

describe("ProductCard", () => {
  it("merender kode produk", () => {
    renderCard();
    expect(screen.getByText("D-01-OSK")).toBeInTheDocument();
  });

  it("menampilkan gambar via cldUrl saat product.image ada", () => {
    renderCard();
    const img = screen.getByAltText("D-01-OSK");
    expect(img).toHaveAttribute("src", "cld:gamis.jpg");
  });

  it("menampilkan placeholder '—' saat product.image null/falsy", () => {
    renderCard({ product: { ...PRODUCT, image: null } });
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("menghitung total stok (gudang + cideng + tegalgubug)", () => {
    renderCard({ stok: { gudang: 5, cideng: 3, tegalgubug: 2 } });
    expect(screen.getByText("10")).toBeInTheDocument();
  });

  it("badge merah 'HABIS' saat total stok = 0", () => {
    renderCard({ stok: { gudang: 0, cideng: 0, tegalgubug: 0 } });
    expect(screen.getByText("HABIS")).toBeInTheDocument();
  });

  // Total ikut menghitung ngorder (stok dibawa keliling toko) supaya badge
  // tidak salah tampil "HABIS" kalau produk sedang full dibawa ngorder.
  it("menghitung total stok termasuk ngorder, TIDAK HABIS walau gudang/cideng/tegalgubug 0", () => {
    renderCard({ stok: { gudang: 0, cideng: 0, tegalgubug: 0, ngorder: 4 } });
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.queryByText("HABIS")).not.toBeInTheDocument();
  });

  it("badge amber saat total stok 1-4", () => {
    renderCard({ stok: { gudang: 2, cideng: 0, tegalgubug: 1 } });
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("stok fallback ke 0 saat key tidak ada di stok object", () => {
    renderCard({ stok: {} });
    expect(screen.getByText("HABIS")).toBeInTheDocument();
  });

  it("merender nilai stok per lokasi (GD, CD, TG)", () => {
    renderCard({ stok: { gudang: 4, cideng: 2, tegalgubug: 0 } });
    expect(screen.getByText("GD")).toBeInTheDocument();
    expect(screen.getByText("CD")).toBeInTheDocument();
    expect(screen.getByText("TG")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("klik article memanggil onTap", () => {
    const onTap = vi.fn();
    renderCard({ onTap });
    fireEvent.click(screen.getByRole("article"));
    expect(onTap).toHaveBeenCalled();
  });

  it("klik WA button memanggil onCopyWA tanpa memicu onTap (stopPropagation)", () => {
    const onTap = vi.fn();
    const onCopyWA = vi.fn();
    renderCard({ onTap, onCopyWA });
    const waButton = screen.getByTitle("Kirim via WhatsApp");
    fireEvent.click(waButton);
    expect(onCopyWA).toHaveBeenCalled();
    expect(onTap).not.toHaveBeenCalled();
  });

  it("menampilkan SVG ikon WA saat isCopied=false", () => {
    const { container } = renderCard({ isCopied: false });
    expect(container.querySelector("svg")).toBeInTheDocument();
    expect(screen.queryByText(/Terkirim/)).toBeNull();
  });

  it("menampilkan '✓ Terkirim' saat isCopied=true", () => {
    renderCard({ isCopied: true });
    expect(screen.getByText("✓ Terkirim")).toBeInTheDocument();
    expect(document.querySelector("svg")).toBeNull();
  });

  it("stok per lokasi nil val=0 dibaca dari stok[key]??0", () => {
    renderCard({ stok: { gudang: 0, cideng: 0, tegalgubug: 0 } });
    const zeros = screen.getAllByText("0");
    expect(zeros.length).toBeGreaterThanOrEqual(3);
  });

  it("stok val < 3 & val === 0 menggunakan warna berbeda (class check)", () => {
    const { container } = renderCard({ stok: { gudang: 0, cideng: 2, tegalgubug: 5 } });
    const spans = container.querySelectorAll(".grid.grid-cols-3 span.text-2xl");
    expect(spans[0]).toHaveClass("text-aurum-danger");
    expect(spans[1]).toHaveClass("text-aurum-warning");
    expect(spans[2]).toHaveClass("text-aurum-success");
  });
});

describe("ProductCard — belumKePasar (info kode belum pernah dibawa ke lokasi)", () => {
  it("label CD jadi amber + title saat stok cideng=0 & belumKePasar berisi 'cideng'", () => {
    renderCard({ stok: { gudang: 4, cideng: 0, tegalgubug: 2 }, belumKePasar: ["cideng"] });
    expect(screen.getByText("CD")).toHaveClass("text-aurum-warning");
    expect(screen.getByTitle("D-01-OSK belum pernah dibawa ke Cideng")).toBeInTheDocument();
  });

  it("tidak amber kalau stok lokasi itu > 0 walau ada di belumKePasar (data stale)", () => {
    renderCard({ stok: { gudang: 4, cideng: 1, tegalgubug: 2 }, belumKePasar: ["cideng"] });
    expect(screen.getByText("CD")).not.toHaveClass("text-aurum-warning");
    expect(screen.queryByTitle(/belum pernah dibawa/)).toBeNull();
  });

  it("tidak amber kalau stok=0 tapi lokasi tidak ada di belumKePasar", () => {
    renderCard({ stok: { gudang: 4, cideng: 0, tegalgubug: 2 }, belumKePasar: [] });
    expect(screen.getByText("CD")).not.toHaveClass("text-aurum-warning");
  });

  it("default belumKePasar=[] tidak menampilkan tooltip apapun", () => {
    renderCard({ stok: { gudang: 0, cideng: 0, tegalgubug: 0 } });
    expect(screen.queryByTitle(/belum pernah dibawa/)).toBeNull();
  });
});

describe("ProductCard — hasStok (permintaan Denny 2026-09: jangan HABIS kalau stok belum pernah diisi)", () => {
  it("hasStok=false + ada foto + total=0 -> BUKAN HABIS, tampil '–' netral", () => {
    renderCard({ stok: { gudang: 0, cideng: 0, tegalgubug: 0 }, hasStok: false });
    expect(screen.queryByText("HABIS")).not.toBeInTheDocument();
    expect(screen.getByText("–")).toBeInTheDocument();
  });

  it("hasStok=false + TIDAK ada foto + total=0 -> tetap HABIS (kemungkinan besar belum selesai produksi)", () => {
    renderCard({
      product: { ...PRODUCT, image: null },
      stok: { gudang: 0, cideng: 0, tegalgubug: 0 },
      hasStok: false,
    });
    expect(screen.getByText("HABIS")).toBeInTheDocument();
  });

  it("hasStok=true + ada foto + total=0 -> tetap HABIS (stok beneran pernah diisi lalu terjual habis)", () => {
    renderCard({ stok: { gudang: 0, cideng: 0, tegalgubug: 0 }, hasStok: true });
    expect(screen.getByText("HABIS")).toBeInTheDocument();
  });

  it("hasStok=false tapi total > 0 -> tampil angka seperti biasa, bukan '–' atau HABIS", () => {
    const { container } = renderCard({
      stok: { gudang: 3, cideng: 0, tegalgubug: 0 },
      hasStok: false,
    });
    const badge = container.querySelector('[class*="right-1.5"] [class*="rounded-full"]')!;
    expect(badge).toHaveTextContent("3");
    expect(badge).not.toHaveTextContent("HABIS");
    expect(badge).not.toHaveTextContent("–");
  });

  it("default hasStok (tidak di-pass) berperilaku sama seperti hasStok=true (backward compatible)", () => {
    renderCard({ stok: { gudang: 0, cideng: 0, tegalgubug: 0 } });
    expect(screen.getByText("HABIS")).toBeInTheDocument();
  });

  it("lencana istimewa: border khusus + ikon kiri atas dengan label", () => {
    const { container } = renderCard({ badge: "terlaris" });
    expect(screen.getByLabelText("Terlaris")).toBeInTheDocument();
    expect(container.querySelector("article")).toHaveAttribute("data-badge", "terlaris");
    expect(container.querySelector("article")!.className).toContain("rar-mythic");
  });

  it("tanpa lencana: tidak ada ikon lencana", () => {
    const { container } = renderCard();
    expect(container.querySelector("[data-badge]")).toBeNull();
  });

  // BUG FIX (November 2026, laporan admin: stok yang terlihat di gudang
  // tidak mencerminkan barang yang sudah dipesan via Keep, bikin tim
  // gudang & tim pasar bingung) — badge "N Keep" cuma info tambahan,
  // tidak mengubah angka stok yang sudah ada.
  describe("badge keepQty", () => {
    it("menampilkan badge 'N Keep' saat keepQty > 0, tanpa mengubah angka stok utama", () => {
      renderCard({ keepQty: 3 });
      expect(screen.getByText("3 Keep")).toBeInTheDocument();
      expect(screen.getByText("10")).toBeInTheDocument(); // total stok (5+3+2) tetap apa adanya
    });

    it("tidak menampilkan badge keep saat keepQty 0 atau tidak di-pass (default)", () => {
      renderCard();
      expect(screen.queryByText(/Keep/)).toBeNull();
    });
  });

  // Admin: "saya mau ukurannya juga terlihat ya. sekarang agak sulit
  // kalau pingin cari ukuran tertentu, harus dibuka satu2"
  describe("label ukuran (dari product.variants)", () => {
    it("menampilkan daftar ukuran unik dipisah ' · '", () => {
      renderCard({
        product: { ...PRODUCT, variants: [{ size: "Midi" }, { size: "Gamis" }] },
      });
      expect(screen.getByText("Midi · Gamis")).toBeInTheDocument();
    });

    it("ukuran yang sama di beberapa variant (warna berbeda) tidak diduplikasi", () => {
      renderCard({
        product: {
          ...PRODUCT,
          variants: [{ size: "Midi" }, { size: "Midi" }, { size: "Gamis" }],
        },
      });
      expect(screen.getByText("Midi · Gamis")).toBeInTheDocument();
    });

    it("tidak menampilkan apa-apa saat product.variants kosong/tidak ada", () => {
      const { container } = renderCard({ product: { ...PRODUCT, variants: [] } });
      expect(container.querySelector(".uppercase.tracking-wide")).toBeNull();
    });
  });

  // Admin: "fitur sold out atau barang udah ga ready lagi dan udah ga
  // bakal ada lagi" — beda dari "HABIS" (badge stok, otomatis).
  describe("sold out permanen (discontinued)", () => {
    it("menampilkan overlay 'Sold Out Permanen' & foto digrayscale saat product.discontinued", () => {
      renderCard({ product: { ...PRODUCT, discontinued: true } });
      expect(screen.getByText("Sold Out Permanen")).toBeInTheDocument();
      expect(screen.getByAltText("D-01-OSK")).toHaveClass("grayscale");
    });

    it("tidak ada overlay saat product.discontinued falsy", () => {
      renderCard();
      expect(screen.queryByText("Sold Out Permanen")).toBeNull();
    });
  });
});
