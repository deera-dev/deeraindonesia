import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./SizeSection", () => ({
  default: ({ activeSet, onToggle, onHarga, saving }) => (
    <div data-testid="size-section">
      <button onClick={() => onToggle("Midi")} disabled={saving}>
        toggle-Midi
      </button>
      <button onClick={() => onToggle("Gamis")} disabled={saving}>
        toggle-Gamis
      </button>
      <input
        data-testid="harga-Midi"
        onChange={(e) => onHarga("Midi", e.target.value)}
        disabled={saving || !activeSet.has("Midi")}
      />
      <span data-testid="active-sizes">{[...activeSet].join(",")}</span>
    </div>
  ),
}));

vi.mock("./ImageSection", () => ({
  default: ({
    mainImage,
    setMainImage,
    seriWarnaImage,
    setSeriWarnaImage,
    detailImages,
    setDetailImages,
    saving,
  }) => (
    <div data-testid="image-section">
      <span data-testid="seri-warna-image">{JSON.stringify(seriWarnaImage)}</span>
      <button onClick={() => setMainImage({ type: "url", url: "new.jpg" })} disabled={saving}>
        set-main
      </button>
      <button
        type="button"
        onClick={() => setSeriWarnaImage({ type: "url", url: "new-seri.jpg" })}
        disabled={saving}
      >
        set-seri-warna
      </button>
      <button onClick={() => setDetailImages([{ type: "url", url: "d1.jpg" }])} disabled={saving}>
        set-detail
      </button>
    </div>
  ),
}));

vi.mock("./WarnaSection", () => ({
  default: ({ warna, onAdd, onRemove, onRename, warnaHasStok, saving }) => (
    <div data-testid="warna-section">
      <button type="button" onClick={() => onAdd("BIRU")} disabled={saving}>
        add-warna
      </button>
      <button type="button" onClick={() => onRemove("HITAM")} disabled={saving}>
        remove-warna
      </button>
      <button type="button" onClick={() => onRename("HITAM", "NAVY")} disabled={saving}>
        rename-hitam-navy
      </button>
      <button type="button" onClick={() => onRename("NAVY", "BIRU_TUA")} disabled={saving}>
        rename-navy-birutua
      </button>
      <span data-testid="warna-list">{warna.join(",")}</span>
      <span data-testid="has-stok-hitam">{String(warnaHasStok("HITAM"))}</span>
      <span data-testid="has-stok-navy">{String(warnaHasStok("NAVY"))}</span>
    </div>
  ),
}));

vi.mock("./HppSection", () => ({
  default: ({ hpp, onHpp, saving }) => (
    <div data-testid="hpp-section">
      <input
        data-testid="hpp-input"
        value={hpp}
        onChange={(e) => onHpp(e.target.value)}
        disabled={saving}
      />
    </div>
  ),
}));

const useStokWarnaByKodeMock = vi.fn();
const useSaveProductMock = vi.fn();
vi.mock("../hooks", () => ({
  useStokWarnaByKode: (...args: any[]) => (useStokWarnaByKodeMock as any)(...args),
  useSaveProduct: () => useSaveProductMock,
}));

const { default: ProductForm } = await import("./ProductForm");

const NEW_PRODUCT = null;
const EDIT_PRODUCT = {
  kode: "D-07-OSK",
  nama: "Gamis Lama",
  bahan: "Ceruti",
  hpp: 100000,
  variants: [
    { size: "Midi", harga: 200000 },
    { size: "Gamis", harga: 250000 },
  ],
  warna: ["HITAM", "MERAH"],
  image: "old.jpg",
  seri_warna: "old-seri.jpg",
  detail: ["d1.jpg"],
};

function renderForm(props = {}) {
  return render(
    <ProductForm
      product={NEW_PRODUCT}
      onClose={vi.fn()}
      onSaved={vi.fn()}
      onDelete={undefined}
      {...props}
    />,
  );
}

beforeEach(() => {
  useStokWarnaByKodeMock.mockReset();
  useSaveProductMock.mockReset();
  useStokWarnaByKodeMock.mockReturnValue({ stokWarnaMap: {}, loading: false });
});

describe("ProductForm", () => {
  describe("mode tambah (product=null)", () => {
    it("menampilkan heading 'Tambah Produk'", () => {
      renderForm();
      const headings = screen.getAllByText("Tambah Produk");
      expect(headings.length).toBeGreaterThanOrEqual(1);
    });

    it("tombol submit menampilkan 'Tambah Produk'", () => {
      renderForm();
      expect(screen.getByRole("button", { name: "Tambah Produk" })).toBeInTheDocument();
    });

    it("field kode kosong, nama kosong, bahan kosong", () => {
      const { container } = renderForm();
      const inputs = container.querySelectorAll('input[type="text"]');
      Array.from(inputs)
        .slice(0, 4)
        .forEach((inp) => {
          if ((inp as HTMLInputElement).placeholder !== "150000")
            expect((inp as HTMLInputElement).value).toBe("");
        });
    });

    it("tidak memanggil useStokWarnaByKode saat isEdit=false (enabled=false)", () => {
      renderForm();
      expect(useStokWarnaByKodeMock).toHaveBeenCalledWith("", { enabled: false });
    });

    it("tombol hapus produk TIDAK muncul saat onDelete undefined", () => {
      renderForm();
      expect(screen.queryByText(/Hapus Produk/)).toBeNull();
    });
  });

  describe("mode edit (product tersedia)", () => {
    it("menampilkan heading 'Edit Produk'", () => {
      renderForm({ product: EDIT_PRODUCT });
      const editHeadings = screen.getAllByText("Edit Produk");
      expect(editHeadings.length).toBeGreaterThanOrEqual(1);
    });

    it("tombol submit menampilkan 'Simpan'", () => {
      renderForm({ product: EDIT_PRODUCT });
      expect(screen.getByRole("button", { name: "Simpan" })).toBeInTheDocument();
    });

    it("memanggil useStokWarnaByKode dengan originalKode saat isEdit=true", () => {
      renderForm({ product: EDIT_PRODUCT });
      expect(useStokWarnaByKodeMock).toHaveBeenCalledWith("D-07-OSK", { enabled: true });
    });

    it("mengisi field nama & bahan dari product", () => {
      const { container } = renderForm({ product: EDIT_PRODUCT });
      expect(
        (container.querySelector('input[placeholder="Bahan x Style"]') as HTMLInputElement).value,
      ).toBe("Gamis Lama");
      expect(
        (
          container.querySelector(
            'input[placeholder="Aurora burkat mix jasmin"]',
          ) as HTMLInputElement
        ).value,
      ).toBe("Ceruti");
    });

    it("tombol hapus produk MUNCUL saat onDelete tersedia", () => {
      renderForm({ product: EDIT_PRODUCT, onDelete: vi.fn() });
      expect(screen.getByText(/Hapus Produk Ini/)).toBeInTheDocument();
    });

    it("klik onDelete memanggil prop onDelete", () => {
      const onDelete = vi.fn();
      renderForm({ product: EDIT_PRODUCT, onDelete });
      fireEvent.click(screen.getByText(/Hapus Produk Ini/));
      expect(onDelete).toHaveBeenCalled();
    });
  });

  // Admin: "fitur sold out atau barang udah ga ready lagi dan udah ga
  // bakal ada lagi ... kalau button ini diklik, produk tersebut
  // dihilangkan aja dari list produk active, tapi nanti bisa tetap
  // dilihat, bisa dengan filter".
  describe("sold out permanen (discontinued)", () => {
    it("tombol toggle TIDAK muncul saat onToggleDiscontinued undefined", () => {
      renderForm({ product: EDIT_PRODUCT });
      expect(screen.queryByText(/Sold Out Permanen/)).toBeNull();
      expect(screen.queryByText(/Aktifkan Kembali/)).toBeNull();
    });

    it("tombol toggle TIDAK muncul di mode tambah walau prop dikasih (bukan edit)", () => {
      renderForm({ onToggleDiscontinued: vi.fn() });
      expect(screen.queryByText(/Tandai Sold Out Permanen/)).toBeNull();
    });

    it("produk aktif: tombol 'Tandai Sold Out Permanen' muncul, klik memanggil onToggleDiscontinued(true)", async () => {
      const onToggleDiscontinued = vi.fn().mockResolvedValue(undefined);
      renderForm({ product: EDIT_PRODUCT, onToggleDiscontinued });
      const btn = screen.getByText(/Tandai Sold Out Permanen/);
      fireEvent.click(btn);
      expect(onToggleDiscontinued).toHaveBeenCalledWith(true);
      await waitFor(() => expect(screen.queryByText("Memproses...")).toBeNull());
    });

    it("produk discontinued: label berbalik jadi 'Aktifkan Kembali', klik memanggil onToggleDiscontinued(false) + badge status tampil di header", () => {
      const onToggleDiscontinued = vi.fn().mockResolvedValue(undefined);
      renderForm({ product: { ...EDIT_PRODUCT, discontinued: true }, onToggleDiscontinued });
      expect(screen.getByText("Sold Out Permanen")).toBeInTheDocument();
      fireEvent.click(screen.getByText(/Aktifkan Kembali/));
      expect(onToggleDiscontinued).toHaveBeenCalledWith(false);
    });

    it("gagal toggle -> tampilkan pesan error, tidak menutup form", async () => {
      const onToggleDiscontinued = vi.fn().mockRejectedValue(new Error("network down"));
      renderForm({ product: EDIT_PRODUCT, onToggleDiscontinued });
      fireEvent.click(screen.getByText(/Tandai Sold Out Permanen/));
      await waitFor(() =>
        expect(screen.getByText(/Gagal ubah status: network down/)).toBeInTheDocument(),
      );
    });
  });

  describe("kode produk", () => {
    it("input kodeAngka strips non-digit", () => {
      const { container } = renderForm();
      const kodeAngkaInput = container.querySelector('input[placeholder="72"]')!;
      fireEvent.change(kodeAngkaInput, { target: { value: "abc72" } });
      expect((kodeAngkaInput as HTMLInputElement).value).toBe("72");
    });

    it("input kodeBahan strips non-letter & uppercase", () => {
      const { container } = renderForm();
      const kodeBahanInput = container.querySelector('input[placeholder="JTB"]')!;
      fireEvent.change(kodeBahanInput, { target: { value: "abc123" } });
      expect((kodeBahanInput as HTMLInputElement).value).toBe("ABC");
    });

    it("menampilkan generatedKode saat kodeAngka & kodeBahan diisi", () => {
      const { container } = renderForm();
      fireEvent.change(container.querySelector('input[placeholder="72"]') as never, {
        target: { value: "07" },
      });
      fireEvent.change(container.querySelector('input[placeholder="JTB"]') as never, {
        target: { value: "OSK" },
      });
      expect(screen.getByText(/D-07-OSK/)).toBeInTheDocument();
    });

    it("menampilkan peringatan perubahan kode saat isEdit & kode berbeda dari original", () => {
      const { container } = renderForm({ product: EDIT_PRODUCT });
      fireEvent.change(container.querySelector('input[placeholder="72"]') as never, {
        target: { value: "09" },
      });
      expect(screen.getByText(/Berubah dari D-07-OSK/)).toBeInTheDocument();
    });
  });

  describe("warna section integration", () => {
    it("onAdd warna memperbarui list warna", () => {
      renderForm();
      fireEvent.click(screen.getByText("add-warna"));
      expect(screen.getByTestId("warna-list").textContent).toContain("BIRU");
    });

    it("onRemove warna memperbarui list warna", () => {
      renderForm({ product: EDIT_PRODUCT });
      fireEvent.click(screen.getByText("remove-warna"));
      expect(screen.getByTestId("warna-list").textContent).not.toContain("HITAM");
      expect(screen.getByTestId("warna-list").textContent).toContain("MERAH");
    });
  });

  describe("warnaHasStok", () => {
    it("warnaHasStok(w) = false saat stokWarnaMap kosong", () => {
      useStokWarnaByKodeMock.mockReturnValue({ stokWarnaMap: {}, loading: false });
      renderForm({ product: EDIT_PRODUCT });
      expect(screen.getByTestId("has-stok-hitam").textContent).toBe("false");
    });

    it("warnaHasStok(w) = true saat ada stok untuk warna itu", () => {
      useStokWarnaByKodeMock.mockReturnValue({
        stokWarnaMap: { Midi: { HITAM: { gudang: 1, cideng: 0, tegalgubug: 0 } } },
        loading: false,
      });
      renderForm({ product: EDIT_PRODUCT });
      expect(screen.getByTestId("has-stok-hitam").textContent).toBe("true");
    });

    it("warnaHasStok(w) = false saat stok semua lokasi = 0", () => {
      useStokWarnaByKodeMock.mockReturnValue({
        stokWarnaMap: { Midi: { HITAM: { gudang: 0, cideng: 0, tegalgubug: 0 } } },
        loading: false,
      });
      renderForm({ product: EDIT_PRODUCT });
      expect(screen.getByTestId("has-stok-hitam").textContent).toBe("false");
    });
  });

  describe("rename warna (ditunda sampai Simpan)", () => {
    it("onRename memperbarui array warna (nama lama -> nama baru)", () => {
      renderForm({ product: EDIT_PRODUCT });
      fireEvent.click(screen.getByText("rename-hitam-navy"));
      expect(screen.getByTestId("warna-list").textContent).toContain("NAVY");
      expect(screen.getByTestId("warna-list").textContent).not.toContain("HITAM");
      expect(screen.getByTestId("warna-list").textContent).toContain("MERAH");
    });

    it("warnaHasStok menelusuri balik ke nama asli setelah rename", () => {
      useStokWarnaByKodeMock.mockReturnValue({
        stokWarnaMap: { Midi: { HITAM: { gudang: 2, cideng: 0, tegalgubug: 0 } } },
        loading: false,
      });
      renderForm({ product: EDIT_PRODUCT });
      fireEvent.click(screen.getByText("rename-hitam-navy"));
      expect(screen.getByTestId("has-stok-navy").textContent).toBe("true");
    });

    it("rename berantai (HITAM->NAVY lalu NAVY->BIRU_TUA) tetap reverse-lookup ke nama asli HITAM", () => {
      useStokWarnaByKodeMock.mockReturnValue({
        stokWarnaMap: { Midi: { HITAM: { gudang: 3, cideng: 0, tegalgubug: 0 } } },
        loading: false,
      });
      renderForm({ product: EDIT_PRODUCT });
      fireEvent.click(screen.getByText("rename-hitam-navy"));
      fireEvent.click(screen.getByText("rename-navy-birutua"));
      expect(screen.getByTestId("warna-list").textContent).toContain("BIRU_TUA");
      expect(screen.getByTestId("warna-list").textContent).not.toContain("NAVY");
    });

    it("orphanWarnas TIDAK menandai warna yang punya rename pending sebagai orphan", () => {
      useStokWarnaByKodeMock.mockReturnValue({
        stokWarnaMap: { Midi: { HITAM: { gudang: 1, cideng: 0, tegalgubug: 0 } } },
        loading: false,
      });
      renderForm({ product: EDIT_PRODUCT });
      fireEvent.click(screen.getByText("rename-hitam-navy"));
      expect(screen.queryByText(/data stok untuk/i)).toBeNull();
    });

    it("warnaRenames diteruskan ke saveProduct saat submit", async () => {
      useSaveProductMock.mockResolvedValue({});
      useStokWarnaByKodeMock.mockReturnValue({ stokWarnaMap: {}, loading: false });
      renderForm({ product: EDIT_PRODUCT });
      fireEvent.click(screen.getByText("rename-hitam-navy"));

      await act(async () => {
        fireEvent.submit(screen.getByRole("button", { name: "Simpan" }).closest("form")!);
      });

      await waitFor(() => {
        expect(useSaveProductMock).toHaveBeenCalledWith(
          expect.objectContaining({
            warnaRenames: [{ from: "HITAM", to: "NAVY" }],
          }),
        );
      });
    });

    it("warnaRenames = [] saat tidak ada rename yang dilakukan", async () => {
      useSaveProductMock.mockResolvedValue({});
      useStokWarnaByKodeMock.mockReturnValue({ stokWarnaMap: {}, loading: false });
      renderForm({ product: EDIT_PRODUCT });

      await act(async () => {
        fireEvent.submit(screen.getByRole("button", { name: "Simpan" }).closest("form")!);
      });

      await waitFor(() => {
        expect(useSaveProductMock).toHaveBeenCalledWith(
          expect.objectContaining({ warnaRenames: [] }),
        );
      });
    });
  });

  describe("orphan warna warning", () => {
    it("menampilkan peringatan orphan warna saat isEdit & ada warna di stok yang tidak ada lagi di warna array", () => {
      useStokWarnaByKodeMock.mockReturnValue({
        stokWarnaMap: { Midi: { BIRU: { gudang: 1, cideng: 0, tegalgubug: 0 } } },
        loading: false,
      });
      renderForm({ product: EDIT_PRODUCT });
      expect(screen.getByText(/data stok untuk/i)).toBeInTheDocument();
      expect(screen.getByText(/BIRU/)).toBeInTheDocument();
    });

    it("tidak menampilkan peringatan saat tidak ada orphan", () => {
      useStokWarnaByKodeMock.mockReturnValue({
        stokWarnaMap: { Midi: { HITAM: { gudang: 1, cideng: 0, tegalgubug: 0 } } },
        loading: false,
      });
      renderForm({ product: EDIT_PRODUCT });
      expect(screen.queryByText(/data stok untuk/i)).toBeNull();
    });

    it("tidak menampilkan peringatan saat stokLoading=true", () => {
      useStokWarnaByKodeMock.mockReturnValue({ stokWarnaMap: {}, loading: true });
      renderForm({ product: EDIT_PRODUCT });
      expect(screen.queryByText(/data stok untuk/i)).toBeNull();
    });
  });

  // BUG FIX (November 2026) — laporan "stok+terjual melebihi produksi" di
  // BAGHDAD: saveProduct() menghapus stok_warna warna yang dihapus dari
  // daftar TANPA PEDULI masih ada stok atau tidak. Submit sekarang wajib
  // ditahan dulu lewat modal konfirmasi eksplisit kalau ada warna begitu.
  describe("konfirmasi hapus stok orphan sebelum simpan", () => {
    it("submit ditahan (saveProduct belum dipanggil) & modal konfirmasi muncul saat ada orphan warna yang masih punya stok", async () => {
      useStokWarnaByKodeMock.mockReturnValue({
        stokWarnaMap: { Midi: { BIRU: { gudang: 8, cideng: 0, tegalgubug: 0 } } },
        loading: false,
      });
      renderForm({ product: EDIT_PRODUCT });

      await act(async () => {
        fireEvent.submit(screen.getByRole("button", { name: "Simpan" }).closest("form")!);
      });

      const modal = screen.getByText("Stok Akan Hilang").closest(".relative");
      expect(within(modal as never).getByText("BIRU")).toBeInTheDocument();
      expect(within(modal as never).getAllByText(/8 pcs/).length).toBeGreaterThan(0);
      expect(useSaveProductMock).not.toHaveBeenCalled();
    });

    it("klik 'Ya, Hapus & Simpan' di modal baru benar-benar memanggil saveProduct", async () => {
      useSaveProductMock.mockResolvedValue({});
      useStokWarnaByKodeMock.mockReturnValue({
        stokWarnaMap: { Midi: { BIRU: { gudang: 8, cideng: 0, tegalgubug: 0 } } },
        loading: false,
      });
      renderForm({ product: EDIT_PRODUCT });

      await act(async () => {
        fireEvent.submit(screen.getByRole("button", { name: "Simpan" }).closest("form")!);
      });
      await act(async () => {
        fireEvent.click(screen.getByText("Ya, Hapus & Simpan"));
      });

      expect(useSaveProductMock).toHaveBeenCalled();
      expect(screen.queryByText("Stok Akan Hilang")).toBeNull();
    });

    it("klik Batal di modal menutup modal tanpa memanggil saveProduct", async () => {
      useStokWarnaByKodeMock.mockReturnValue({
        stokWarnaMap: { Midi: { BIRU: { gudang: 8, cideng: 0, tegalgubug: 0 } } },
        loading: false,
      });
      renderForm({ product: EDIT_PRODUCT });

      await act(async () => {
        fireEvent.submit(screen.getByRole("button", { name: "Simpan" }).closest("form")!);
      });
      const modal = screen.getByText("Stok Akan Hilang").closest(".relative");
      fireEvent.click(within(modal as never).getByText("Batal"));

      expect(screen.queryByText("Stok Akan Hilang")).toBeNull();
      expect(useSaveProductMock).not.toHaveBeenCalled();
    });

    it("orphan warna dgn stok 0 TIDAK memunculkan modal — submit langsung jalan (pembersihan diam2 tetap aman)", async () => {
      useSaveProductMock.mockResolvedValue({});
      useStokWarnaByKodeMock.mockReturnValue({
        stokWarnaMap: { Midi: { BIRU: { gudang: 0, cideng: 0, tegalgubug: 0 } } },
        loading: false,
      });
      renderForm({ product: EDIT_PRODUCT });

      await act(async () => {
        fireEvent.submit(screen.getByRole("button", { name: "Simpan" }).closest("form")!);
      });

      expect(screen.queryByText("Stok Akan Hilang")).toBeNull();
      expect(useSaveProductMock).toHaveBeenCalled();
    });
  });

  describe("validasi submit", () => {
    it("menampilkan error saat kode kosong (kodeAngka & kodeBahan tidak diisi)", async () => {
      renderForm();
      fireEvent.submit(screen.getByRole("button", { name: "Tambah Produk" }).closest("form")!);
      await waitFor(() => {
        expect(screen.getByText(/Kode wajib diisi/)).toBeInTheDocument();
      });
      expect(useSaveProductMock).not.toHaveBeenCalled();
    });

    it("menampilkan error saat nama kosong", async () => {
      const { container } = renderForm();
      fireEvent.change(container.querySelector('input[placeholder="72"]') as never, {
        target: { value: "07" },
      });
      fireEvent.change(container.querySelector('input[placeholder="JTB"]') as never, {
        target: { value: "OSK" },
      });
      fireEvent.submit(container.querySelector("form") as never);
      await waitFor(() => {
        expect(screen.getByText(/Nama wajib diisi/)).toBeInTheDocument();
      });
    });

    it("menampilkan error saat tidak ada ukuran aktif", async () => {
      const { container } = renderForm();
      fireEvent.change(container.querySelector('input[placeholder="72"]') as never, {
        target: { value: "07" },
      });
      fireEvent.change(container.querySelector('input[placeholder="JTB"]') as never, {
        target: { value: "OSK" },
      });
      fireEvent.change(container.querySelector('input[placeholder="Bahan x Style"]') as never, {
        target: { value: "Produk A" },
      });
      fireEvent.submit(container.querySelector("form") as never);
      await waitFor(() => {
        expect(screen.getByText(/Pilih minimal 1 ukuran/)).toBeInTheDocument();
      });
    });
  });

  describe("submit sukses", () => {
    it("memanggil saveProduct dengan payload lengkap & memanggil onSaved", async () => {
      useSaveProductMock.mockResolvedValue({ kode: "D-07-OSK" });
      const onSaved = vi.fn();
      const { container } = renderForm({ onSaved });

      fireEvent.change(container.querySelector('input[placeholder="72"]') as never, {
        target: { value: "07" },
      });
      fireEvent.change(container.querySelector('input[placeholder="JTB"]') as never, {
        target: { value: "OSK" },
      });
      fireEvent.change(container.querySelector('input[placeholder="Bahan x Style"]') as never, {
        target: { value: "Gamis X" },
      });
      fireEvent.click(screen.getByText("toggle-Midi"));

      await act(async () => {
        fireEvent.submit(container.querySelector("form") as never);
      });

      await waitFor(() => {
        expect(useSaveProductMock).toHaveBeenCalledWith(
          expect.objectContaining({
            isEdit: false,
            finalKode: "D-07-OSK",
            fields: expect.objectContaining({ nama: "Gamis X" }),
          }),
        );
      });
      expect(onSaved).toHaveBeenCalledWith("D-07-OSK berhasil ditambahkan.");
    });

    it("pesan onSaved edit mode: 'berhasil diperbarui'", async () => {
      useSaveProductMock.mockResolvedValue({});
      const onSaved = vi.fn();
      renderForm({ product: EDIT_PRODUCT, onSaved });

      await act(async () => {
        fireEvent.submit(screen.getByRole("button", { name: "Simpan" }).closest("form")!);
      });

      await waitFor(() => {
        expect(onSaved).toHaveBeenCalledWith("D-07-OSK berhasil diperbarui.");
      });
    });

    it("seriWarnaImage: state initial null saat tambah produk baru, diteruskan sebagai null ke saveProduct", async () => {
      useSaveProductMock.mockResolvedValue({ kode: "D-08-OSK" });
      const { container } = renderForm();

      expect(screen.getByTestId("seri-warna-image").textContent).toBe("null");

      fireEvent.change(container.querySelector('input[placeholder="72"]') as never, {
        target: { value: "08" },
      });
      fireEvent.change(container.querySelector('input[placeholder="JTB"]') as never, {
        target: { value: "OSK" },
      });
      fireEvent.change(container.querySelector('input[placeholder="Bahan x Style"]') as never, {
        target: { value: "Gamis Y" },
      });
      fireEvent.click(screen.getByText("toggle-Midi"));

      await act(async () => {
        fireEvent.submit(container.querySelector("form") as never);
      });

      await waitFor(() => {
        expect(useSaveProductMock).toHaveBeenCalledWith(
          expect.objectContaining({ seriWarnaImage: null }),
        );
      });
    });

    it("seriWarnaImage: state initial dari product.seri_warna saat edit produk, diteruskan ke saveProduct", async () => {
      useSaveProductMock.mockResolvedValue({});
      renderForm({ product: EDIT_PRODUCT });

      expect(screen.getByTestId("seri-warna-image").textContent).toBe(
        JSON.stringify({ type: "url", url: "old-seri.jpg" }),
      );

      await act(async () => {
        fireEvent.submit(screen.getByRole("button", { name: "Simpan" }).closest("form")!);
      });

      await waitFor(() => {
        expect(useSaveProductMock).toHaveBeenCalledWith(
          expect.objectContaining({
            seriWarnaImage: { type: "url", url: "old-seri.jpg" },
          }),
        );
      });
    });

    it("seriWarnaImage: hasil setSeriWarnaImage dari ImageSection diteruskan ke saveProduct", async () => {
      useSaveProductMock.mockResolvedValue({});
      renderForm({ product: EDIT_PRODUCT });

      fireEvent.click(screen.getByText("set-seri-warna"));
      expect(screen.getByTestId("seri-warna-image").textContent).toBe(
        JSON.stringify({ type: "url", url: "new-seri.jpg" }),
      );

      await act(async () => {
        fireEvent.submit(screen.getByRole("button", { name: "Simpan" }).closest("form")!);
      });

      await waitFor(() => {
        expect(useSaveProductMock).toHaveBeenCalledWith(
          expect.objectContaining({
            seriWarnaImage: { type: "url", url: "new-seri.jpg" },
          }),
        );
      });
    });
  });

  describe("submit gagal", () => {
    it("menampilkan pesan error & tidak memanggil onSaved", async () => {
      useSaveProductMock.mockRejectedValue(new Error("koneksi gagal"));
      const onSaved = vi.fn();
      const { container } = renderForm({ onSaved });

      fireEvent.change(container.querySelector('input[placeholder="72"]') as never, {
        target: { value: "07" },
      });
      fireEvent.change(container.querySelector('input[placeholder="JTB"]') as never, {
        target: { value: "OSK" },
      });
      fireEvent.change(container.querySelector('input[placeholder="Bahan x Style"]') as never, {
        target: { value: "Gamis X" },
      });
      fireEvent.click(screen.getByText("toggle-Midi"));

      await act(async () => {
        fireEvent.submit(container.querySelector("form") as never);
      });

      await waitFor(() => {
        expect(screen.getByText(/Gagal simpan: koneksi gagal/)).toBeInTheDocument();
      });
      expect(onSaved).not.toHaveBeenCalled();
      expect(screen.getByRole("button", { name: "Tambah Produk" })).not.toBeDisabled();
    });
  });

  describe("UI state", () => {
    it("klik Batal (footer) memanggil onClose", () => {
      const onClose = vi.fn();
      renderForm({ onClose });
      fireEvent.click(screen.getByRole("button", { name: "Batal" }));
      expect(onClose).toHaveBeenCalled();
    });

    it("klik × (header close) memanggil onClose", () => {
      const onClose = vi.fn();
      renderForm({ onClose });
      fireEvent.click(screen.getByRole("button", { name: "Tutup" }));
      expect(onClose).toHaveBeenCalled();
    });

    it("backdrop click memanggil onClose saat tidak saving", () => {
      const onClose = vi.fn();
      const { container } = renderForm({ onClose });
      const backdrop = container.querySelector(".absolute.inset-0")!;
      fireEvent.click(backdrop);
      expect(onClose).toHaveBeenCalled();
    });

    it("saat saving=true: tombol submit menampilkan 'Menyimpan...' & disabled", async () => {
      let resolvePromise;
      useSaveProductMock.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolvePromise = resolve;
          }),
      );
      const { container } = renderForm();

      fireEvent.change(container.querySelector('input[placeholder="72"]') as never, {
        target: { value: "07" },
      });
      fireEvent.change(container.querySelector('input[placeholder="JTB"]') as never, {
        target: { value: "OSK" },
      });
      fireEvent.change(container.querySelector('input[placeholder="Bahan x Style"]') as never, {
        target: { value: "X" },
      });
      fireEvent.click(screen.getByText("toggle-Midi"));

      fireEvent.submit(container.querySelector("form") as never);

      await waitFor(() => {
        expect(screen.getByRole("button", { name: "Menyimpan..." })).toBeDisabled();
      });

      expect(typeof resolvePromise).toBe("function");
      await act(async () => {
        resolvePromise({});
      });
    });
  });

  describe("upload video: validasi ukuran (MAX_VIDEO_MB)", () => {
    it("menolak video > 100MB, menampilkan pesan error, tidak menyimpan videoFile", () => {
      const { container } = renderForm();
      const videoInput = container.querySelector('input[type="file"][accept="video/*"]')!;
      const bigFile = new File(["x"], "besar.mp4", { type: "video/mp4" });
      Object.defineProperty(bigFile, "size", { value: 150 * 1024 * 1024 });
      fireEvent.change(videoInput, { target: { files: [bigFile] } });

      expect(screen.getByText(/Ukuran video melebihi batas maksimum 100 MB/)).toBeInTheDocument();
      expect(screen.getByText("Upload Video")).toBeInTheDocument();
    });

    it("menerima video <= 100MB, menyimpan videoFile & menampilkan ukurannya", () => {
      const { container } = renderForm();
      const videoInput = container.querySelector('input[type="file"][accept="video/*"]')!;
      const okFile = new File(["x"], "ok.mp4", { type: "video/mp4" });
      Object.defineProperty(okFile, "size", { value: 5 * 1024 * 1024 });
      fireEvent.change(videoInput, { target: { files: [okFile] } });

      expect(screen.queryByText(/Ukuran video melebihi batas/)).toBeNull();
      expect(screen.getByText("ok.mp4")).toBeInTheDocument();
      expect(screen.getByText("(5.0 MB)")).toBeInTheDocument();
    });
  });
});
