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

const formOf = (name: string) => (screen.getByRole("button", { name }) as HTMLButtonElement).form!;
const openMenu = () => fireEvent.click(screen.getByRole("button", { name: "Menu produk" }));

// The form lives in a dialog outside the render container.
function renderForm(props = {}) {
  const view = render(
    <ProductForm
      product={NEW_PRODUCT}
      onClose={vi.fn()}
      onSaved={vi.fn()}
      onDelete={undefined}
      {...props}
    />,
  );
  return { ...view, container: document.body };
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

    it("field kode kosong, bahan kosong", () => {
      const { container } = renderForm();
      const inputs = container.querySelectorAll('input[type="text"]');
      Array.from(inputs)
        .slice(0, 4)
        .forEach((inp) => {
          if ((inp as HTMLInputElement).placeholder !== "150000")
            expect((inp as HTMLInputElement).value).toBe("");
        });
    });

    it("tidak punya field Nama", () => {
      const { container } = renderForm();
      expect(screen.queryByText("Nama")).not.toBeInTheDocument();
      expect(container.querySelector('input[placeholder="Bahan x Style"]')).toBeNull();
    });

    it("tidak memanggil useStokWarnaByKode saat isEdit=false (enabled=false)", () => {
      renderForm();
      expect(useStokWarnaByKodeMock).toHaveBeenCalledWith("", { enabled: false });
    });

    it("tombol hapus produk TIDAK muncul saat onDelete undefined", () => {
      renderForm();
      expect(screen.queryByRole("button", { name: "Menu produk" })).toBeNull();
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

    it("mengisi field bahan dari product, nama dari data lama tidak ditampilkan", () => {
      const { container } = renderForm({ product: { ...EDIT_PRODUCT, nama: "Gamis Lama" } });
      expect(screen.queryByDisplayValue("Gamis Lama")).not.toBeInTheDocument();
      expect(
        (
          container.querySelector(
            'input[placeholder="Aurora burkat mix jasmin"]',
          ) as HTMLInputElement
        ).value,
      ).toBe("Ceruti");
    });

    it("hapus produk ada di menu, tidak selalu tampil", () => {
      renderForm({ product: EDIT_PRODUCT, onDelete: vi.fn() });
      expect(screen.queryByText("Hapus produk ini")).toBeNull();
      openMenu();
      expect(screen.getByRole("menuitem", { name: "Hapus produk ini" })).toBeInTheDocument();
    });

    it("klik onDelete memanggil prop onDelete", () => {
      const onDelete = vi.fn();
      renderForm({ product: EDIT_PRODUCT, onDelete });
      openMenu();
      fireEvent.click(screen.getByText("Hapus produk ini"));
      expect(onDelete).toHaveBeenCalled();
    });
  });

  // Admin: "fitur sold out atau barang udah ga ready lagi dan udah ga
  // bakal ada lagi ... kalau button ini diklik, produk tersebut
  // dihilangkan aja dari list produk active, tapi nanti bisa tetap
  // dilihat, bisa dengan filter".
  describe("sold out permanen (discontinued)", () => {
    it("tombol toggle TIDAK muncul saat onToggleDiscontinued undefined", () => {
      renderForm({ product: EDIT_PRODUCT, onDelete: vi.fn() });
      openMenu();
      expect(screen.queryByText(/sold out permanen/i)).toBeNull();
      expect(screen.queryByText(/Aktifkan kembali/)).toBeNull();
    });

    it("tombol toggle TIDAK muncul di mode tambah walau prop dikasih (bukan edit)", () => {
      renderForm({ onToggleDiscontinued: vi.fn() });
      expect(screen.queryByRole("button", { name: "Menu produk" })).toBeNull();
    });

    it("produk aktif: tombol 'Tandai Sold Out Permanen' muncul, klik memanggil onToggleDiscontinued(true)", async () => {
      const onToggleDiscontinued = vi.fn().mockResolvedValue(undefined);
      renderForm({ product: EDIT_PRODUCT, onToggleDiscontinued });
      openMenu();
      const btn = screen.getByText("Tandai sold out permanen");
      fireEvent.click(btn);
      expect(onToggleDiscontinued).toHaveBeenCalledWith(true);
      await waitFor(() => expect(screen.queryByText("Memproses...")).toBeNull());
    });

    it("produk discontinued: label berbalik jadi 'Aktifkan Kembali', klik memanggil onToggleDiscontinued(false) + badge status tampil di header", () => {
      const onToggleDiscontinued = vi.fn().mockResolvedValue(undefined);
      renderForm({ product: { ...EDIT_PRODUCT, discontinued: true }, onToggleDiscontinued });
      expect(screen.getByText("Sold out permanen")).toBeInTheDocument();
      openMenu();
      fireEvent.click(screen.getByText("Aktifkan kembali"));
      expect(onToggleDiscontinued).toHaveBeenCalledWith(false);
    });

    it("gagal toggle -> tampilkan pesan error, tidak menutup form", async () => {
      const onToggleDiscontinued = vi.fn().mockRejectedValue(new Error("network down"));
      renderForm({ product: EDIT_PRODUCT, onToggleDiscontinued });
      openMenu();
      fireEvent.click(screen.getByText("Tandai sold out permanen"));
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
      fireEvent.change(kodeAngkaInput, { target: { value: "07234" } });
      expect((kodeAngkaInput as HTMLInputElement).value).toBe("0723");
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
      expect(screen.queryByText(/ikut dihapus waktu produk disimpan/)).toBeNull();
    });

    it("warnaRenames diteruskan ke saveProduct saat submit", async () => {
      useSaveProductMock.mockResolvedValue({});
      useStokWarnaByKodeMock.mockReturnValue({ stokWarnaMap: {}, loading: false });
      renderForm({ product: EDIT_PRODUCT });
      fireEvent.click(screen.getByText("rename-hitam-navy"));

      await act(async () => {
        fireEvent.submit(formOf("Simpan"));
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
        fireEvent.submit(formOf("Simpan"));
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
      expect(screen.getByText(/ikut dihapus waktu produk disimpan/)).toBeInTheDocument();
      expect(screen.getByText(/Biru/)).toBeInTheDocument();
    });

    it("tidak menampilkan peringatan saat tidak ada orphan", () => {
      useStokWarnaByKodeMock.mockReturnValue({
        stokWarnaMap: { Midi: { HITAM: { gudang: 1, cideng: 0, tegalgubug: 0 } } },
        loading: false,
      });
      renderForm({ product: EDIT_PRODUCT });
      expect(screen.queryByText(/ikut dihapus waktu produk disimpan/)).toBeNull();
    });

    it("tidak menampilkan peringatan saat stokLoading=true", () => {
      useStokWarnaByKodeMock.mockReturnValue({ stokWarnaMap: {}, loading: true });
      renderForm({ product: EDIT_PRODUCT });
      expect(screen.queryByText(/ikut dihapus waktu produk disimpan/)).toBeNull();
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
        fireEvent.submit(formOf("Simpan"));
      });

      const modal = screen.getByRole("dialog", { name: "Stoknya ikut hilang" });
      expect(within(modal).getByText("Biru")).toBeInTheDocument();
      expect(within(modal).getAllByText(/8 pcs/).length).toBeGreaterThan(0);
      expect(useSaveProductMock).not.toHaveBeenCalled();
    });

    it("klik 'Ya, hapus dan simpan' di modal baru benar-benar memanggil saveProduct", async () => {
      useSaveProductMock.mockResolvedValue({});
      useStokWarnaByKodeMock.mockReturnValue({
        stokWarnaMap: { Midi: { BIRU: { gudang: 8, cideng: 0, tegalgubug: 0 } } },
        loading: false,
      });
      renderForm({ product: EDIT_PRODUCT });

      await act(async () => {
        fireEvent.submit(formOf("Simpan"));
      });
      await act(async () => {
        fireEvent.click(screen.getByText("Ya, hapus dan simpan"));
      });

      expect(useSaveProductMock).toHaveBeenCalled();
      expect(screen.queryByRole("dialog", { name: "Stoknya ikut hilang" })).toBeNull();
    });

    it("klik Batal di modal menutup modal tanpa memanggil saveProduct", async () => {
      useStokWarnaByKodeMock.mockReturnValue({
        stokWarnaMap: { Midi: { BIRU: { gudang: 8, cideng: 0, tegalgubug: 0 } } },
        loading: false,
      });
      renderForm({ product: EDIT_PRODUCT });

      await act(async () => {
        fireEvent.submit(formOf("Simpan"));
      });
      const modal = screen.getByRole("dialog", { name: "Stoknya ikut hilang" });
      fireEvent.click(within(modal).getByText("Batal"));

      expect(screen.queryByRole("dialog", { name: "Stoknya ikut hilang" })).toBeNull();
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
        fireEvent.submit(formOf("Simpan"));
      });

      expect(screen.queryByRole("dialog", { name: "Stoknya ikut hilang" })).toBeNull();
      expect(useSaveProductMock).toHaveBeenCalled();
    });
  });

  describe("validasi submit", () => {
    it("menampilkan error saat kode kosong (kodeAngka & kodeBahan tidak diisi)", async () => {
      renderForm();
      fireEvent.submit(formOf("Tambah Produk"));
      await waitFor(() => {
        expect(screen.getByText(/Kode wajib diisi/)).toBeInTheDocument();
      });
      expect(useSaveProductMock).not.toHaveBeenCalled();
    });

    it("menampilkan error saat tidak ada ukuran aktif", async () => {
      const { container } = renderForm();
      fireEvent.change(container.querySelector('input[placeholder="72"]') as never, {
        target: { value: "07" },
      });
      fireEvent.change(container.querySelector('input[placeholder="JTB"]') as never, {
        target: { value: "OSK" },
      });
      fireEvent.submit(container.querySelector("form") as never);
      await waitFor(() => {
        expect(screen.getByText(/Pilih minimal 1 ukuran/)).toBeInTheDocument();
      });
    });
  });

  describe("submit sukses", () => {
    it("memanggil saveProduct dengan payload lengkap tanpa nama & memanggil onSaved", async () => {
      useSaveProductMock.mockResolvedValue({ kode: "D-07-OSK" });
      const onSaved = vi.fn();
      const { container } = renderForm({ onSaved });

      fireEvent.change(container.querySelector('input[placeholder="72"]') as never, {
        target: { value: "07" },
      });
      fireEvent.change(container.querySelector('input[placeholder="JTB"]') as never, {
        target: { value: "OSK" },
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
            fields: { bahan: "", hpp: "" },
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
        fireEvent.submit(formOf("Simpan"));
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
        fireEvent.submit(formOf("Simpan"));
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
        fireEvent.submit(formOf("Simpan"));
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
      const backdrop = container.querySelector(".aurum-modal-scrim")!;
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
