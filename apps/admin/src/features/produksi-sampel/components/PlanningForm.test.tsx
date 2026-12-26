import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@deera/shared/lib/mediaUpload", () => ({
  uploadMedia: vi.fn().mockResolvedValue({ url: "https://cld/uploaded.jpg" }),
  friendlyMediaErrorMessage: vi.fn((err) => err?.message ?? "Upload gagal."),
}));

const mockUseBahanOptions = vi.fn(() => []);
vi.mock("../../produksi-hpp", () => ({
  useBahanOptions: (...args: any[]) => (mockUseBahanOptions as any)(...args),
  BahanPickerModal: ({ options, onSelect, onClose }) => (
    <div data-testid="bahan-picker-modal">
      {options.map((o) => (
        <button key={`${o._type}-${o.id}`} onClick={() => onSelect(o)}>
          {o._label}
        </button>
      ))}
      <button onClick={onClose}>Batal Pilih</button>
    </div>
  ),
}));

import { uploadMedia } from "@deera/shared/lib/mediaUpload";
import PlanningForm from "./PlanningForm";

const bahanWolfis = {
  id: "b1",
  nama_bahan: "Wolfis",
  kode_bahan: "B-01",
  satuan: "yard",
  _type: "beli",
  _label: "[Beli] Wolfis (B-01)",
};
const bahanKatun = {
  id: "b2",
  nama_bahan: "Katun Rayon",
  kode_bahan: "B-02",
  satuan: "meter",
  _type: "pinjam",
  _label: "[Pinjam] Katun Rayon (B-02)",
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(uploadMedia).mockResolvedValue({ url: "https://cld/uploaded.jpg" } as never);
  mockUseBahanOptions.mockReturnValue([]);
});

function fileList() {
  return [new File(["x"], "foto.jpg", { type: "image/jpeg" })];
}

async function pickBahanForRow(user, rowIndex, bahan) {
  const triggers = screen.getAllByText("Pilih bahan...");
  await user.click(triggers[rowIndex]);
  await user.click(screen.getByText(bahan._label));
}

async function fillNamaDanBahan(user, nama, bahan = bahanWolfis) {
  await user.type(screen.getByPlaceholderText(/Gamis OSK Motif Bunga/), nama);
  await pickBahanForRow(user, 0, bahan);
}

describe("PlanningForm", () => {
  it("submit dinonaktifkan tanpa nama", () => {
    render(<PlanningForm saving={undefined as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByText("Simpan Planning")).toBeDisabled();
  });

  it("submit tetap dinonaktifkan kalau nama diisi tapi belum ada bahan dipilih (bahan wajib)", async () => {
    const user = userEvent.setup();
    mockUseBahanOptions.mockReturnValue([bahanWolfis as never]);
    render(<PlanningForm saving={undefined as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    await user.type(screen.getByPlaceholderText(/Gamis OSK Motif Bunga/), "Rencana A");
    expect(screen.getByText("Simpan Planning")).toBeDisabled();
  });

  it("submit aktif setelah nama & minimal 1 bahan dipilih", async () => {
    const user = userEvent.setup();
    mockUseBahanOptions.mockReturnValue([bahanWolfis as never]);
    render(<PlanningForm saving={undefined as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    await fillNamaDanBahan(user, "Rencana A");
    expect(screen.getByText("Simpan Planning")).not.toBeDisabled();
  });

  it("calls onCancel saat Batal diklik", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<PlanningForm saving={undefined as never} onSave={vi.fn()} onCancel={onCancel} />);
    await user.click(screen.getByText("Batal"));
    expect(onCancel).toHaveBeenCalled();
  });

  it("submit tanpa foto: onSave dipanggil dgn bahanFotoUrl(legacy)=null, modelUrls [], bahanItems 1 item foto=null", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    mockUseBahanOptions.mockReturnValue([bahanWolfis as never]);
    render(<PlanningForm saving={undefined as never} onSave={onSave} onCancel={vi.fn()} />);
    await fillNamaDanBahan(user, "Rencana B");
    await user.click(screen.getByText("Simpan Planning"));
    expect(onSave).toHaveBeenCalledWith(
      { nama: "Rencana B", tanggal: expect.any(String) },
      null,
      [],
      [{ nama_bahan: "Wolfis", kode_bahan: "B-01", satuan: "yard", foto: null }],
    );
  });

  it("upload foto pada baris bahan lalu submit membawa foto di bahanItems[0].foto", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    mockUseBahanOptions.mockReturnValue([bahanWolfis as never]);
    render(<PlanningForm saving={undefined as never} onSave={onSave} onCancel={vi.fn()} />);
    await fillNamaDanBahan(user, "Rencana C");

    const fotoInput = screen.getByText("Foto").closest("label")!.querySelector("input[type=file]");
    await user.upload(fotoInput as never, fileList());

    await waitFor(() => expect(uploadMedia).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByText("Simpan Planning")).not.toBeDisabled());
    await user.click(screen.getByText("Simpan Planning"));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ nama: "Rencana C" }),
      null,
      [],
      [
        {
          nama_bahan: "Wolfis",
          kode_bahan: "B-01",
          satuan: "yard",
          foto: "https://cld/uploaded.jpg",
        },
      ],
    );
  });

  it("tidak membatasi jumlah foto model (Denny 2026-11-02: 'upload foto semua disana')", async () => {
    const user = userEvent.setup();
    render(<PlanningForm saving={undefined as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    for (let i = 0; i < 5; i++) {
      const modelInput = screen
        .getByText("Model")
        .closest("label")!
        .querySelector("input[type=file]");
      await user.upload(modelInput as never, fileList());
      await waitFor(() => expect(uploadMedia).toHaveBeenCalledTimes(i + 1));
    }
    expect(screen.getByText("Model")).toBeInTheDocument();
  });

  describe("multi-bahan dgn foto masing-masing (permintaan Denny 2026-09)", () => {
    it("+ Tambah Bahan menambah baris baru dgn trigger 'Pilih bahan...' tambahan", async () => {
      const user = userEvent.setup();
      mockUseBahanOptions.mockReturnValue([bahanWolfis as never, bahanKatun as never]);
      render(<PlanningForm saving={undefined as never} onSave={vi.fn()} onCancel={vi.fn()} />);
      expect(screen.getAllByText("Pilih bahan...")).toHaveLength(1);
      await user.click(screen.getByText("+ Tambah Bahan"));
      expect(screen.getAllByText("Pilih bahan...")).toHaveLength(2);
    });

    it("2 baris bahan terisi -> onSave menerima bahanItems 2 item sesuai urutan baris", async () => {
      const user = userEvent.setup();
      const onSave = vi.fn();
      mockUseBahanOptions.mockReturnValue([bahanWolfis as never, bahanKatun as never]);
      render(<PlanningForm saving={undefined as never} onSave={onSave} onCancel={vi.fn()} />);
      await user.type(screen.getByPlaceholderText(/Gamis OSK Motif Bunga/), "Rencana Multi");
      await pickBahanForRow(user, 0, bahanWolfis);
      await user.click(screen.getByText("+ Tambah Bahan"));
      await pickBahanForRow(user, 0, bahanKatun);

      await user.click(screen.getByText("Simpan Planning"));
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({ nama: "Rencana Multi" }),
        null,
        [],
        [
          { nama_bahan: "Wolfis", kode_bahan: "B-01", satuan: "yard", foto: null },
          { nama_bahan: "Katun Rayon", kode_bahan: "B-02", satuan: "meter", foto: null },
        ],
      );
    });

    it("tombol × menghapus baris bahan (kalau lebih dari 1 baris)", async () => {
      const user = userEvent.setup();
      mockUseBahanOptions.mockReturnValue([bahanWolfis as never, bahanKatun as never]);
      render(<PlanningForm saving={undefined as never} onSave={vi.fn()} onCancel={vi.fn()} />);
      await user.click(screen.getByText("+ Tambah Bahan"));
      expect(screen.getAllByText("Pilih bahan...")).toHaveLength(2);
      const removeBtns = screen.getAllByText("×");
      await user.click(removeBtns[0]);
      expect(screen.getAllByText("Pilih bahan...")).toHaveLength(1);
    });

    it("tombol × TIDAK muncul kalau cuma 1 baris tersisa", () => {
      mockUseBahanOptions.mockReturnValue([bahanWolfis as never]);
      render(<PlanningForm saving={undefined as never} onSave={vi.fn()} onCancel={vi.fn()} />);
      expect(screen.queryByText("×")).not.toBeInTheDocument();
    });

    it("mengganti pilihan bahan sebelum submit memakai pilihan terakhir", async () => {
      const user = userEvent.setup();
      const onSave = vi.fn();
      mockUseBahanOptions.mockReturnValue([bahanWolfis as never, bahanKatun as never]);
      render(<PlanningForm saving={undefined as never} onSave={onSave} onCancel={vi.fn()} />);
      await fillNamaDanBahan(user, "Rencana E", bahanWolfis);
      await user.click(screen.getByText(bahanWolfis._label));
      await user.click(screen.getByText(bahanKatun._label));
      await user.click(screen.getByText("Simpan Planning"));
      expect(onSave).toHaveBeenCalledWith(
        expect.objectContaining({ nama: "Rencana E" }),
        null,
        [],
        [{ nama_bahan: "Katun Rayon", kode_bahan: "B-02", satuan: "meter", foto: null }],
      );
    });
  });

  describe("foto preview bisa diklik untuk lihat full size (permintaan Denny 2026-08)", () => {
    it("klik foto bahan yang sudah diupload membuka PhotoLightbox", async () => {
      const user = userEvent.setup();
      const { container } = render(
        <PlanningForm saving={undefined as never} onSave={vi.fn()} onCancel={vi.fn()} />,
      );
      const fotoInput = screen
        .getByText("Foto")
        .closest("label")!
        .querySelector("input[type=file]");
      await user.upload(fotoInput as never, fileList());
      await waitFor(() => expect(uploadMedia).toHaveBeenCalled());

      expect(screen.queryByAltText("Foto")).not.toBeInTheDocument();
      const bahanImg = container.querySelector('img[alt=""]')!;
      await user.click(bahanImg);
      expect(screen.getByAltText("Foto")).toBeInTheDocument();
    });

    it("tombol Tutup menutup lightbox foto bahan", async () => {
      const user = userEvent.setup();
      const { container } = render(
        <PlanningForm saving={undefined as never} onSave={vi.fn()} onCancel={vi.fn()} />,
      );
      const fotoInput = screen
        .getByText("Foto")
        .closest("label")!
        .querySelector("input[type=file]");
      await user.upload(fotoInput as never, fileList());
      await waitFor(() => expect(uploadMedia).toHaveBeenCalled());
      const bahanImg = container.querySelector('img[alt=""]')!;
      await user.click(bahanImg);
      expect(screen.getByLabelText("Tutup")).toBeInTheDocument();
      await user.click(screen.getByLabelText("Tutup"));
      expect(screen.queryByLabelText("Tutup")).not.toBeInTheDocument();
    });

    it("klik foto model yang sudah diupload juga membuka PhotoLightbox", async () => {
      const user = userEvent.setup();
      const { container } = render(
        <PlanningForm saving={undefined as never} onSave={vi.fn()} onCancel={vi.fn()} />,
      );
      const modelInput = screen
        .getByText("Model")
        .closest("label")!
        .querySelector("input[type=file]");
      await user.upload(modelInput as never, fileList());
      await waitFor(() => expect(uploadMedia).toHaveBeenCalled());
      const modelImg = container.querySelector('img[alt=""]')!;
      await user.click(modelImg);
      expect(screen.getByLabelText("Tutup")).toBeInTheDocument();
    });
  });
});

describe("PlanningForm — Repeat (acuan = produk jadi, permintaan Denny 2026-10-08)", () => {
  const prod = {
    id: "p1",
    kode: "D-07-OSK",
    nama: "Gamis Arkana",
    image: "https://cld/main.jpg",
    detail: ["https://cld/d1.jpg"],
  };

  it("tanpa repeatOptions: tombol Repeat tidak muncul", () => {
    render(<PlanningForm saving={undefined as never} onSave={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.queryByText(/Produksi ulang produk yang sudah jadi/)).not.toBeInTheDocument();
  });

  it("pilih produk: nama & foto model terisi, setelah pilih bahan onSave membawa entry.repeat", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    mockUseBahanOptions.mockReturnValue([bahanWolfis as never]);
    render(
      <PlanningForm
        saving={undefined as never}
        onSave={onSave}
        onCancel={vi.fn()}
        repeatOptions={[prod]}
      />,
    );
    await user.click(screen.getByText(/Produksi ulang produk yang sudah jadi/));
    await user.click(screen.getByText("D-07-OSK"));
    expect(screen.getByPlaceholderText(/Gamis OSK Motif Bunga/)).toHaveValue("Repeat D-07-OSK");
    await pickBahanForRow(user, 0, bahanWolfis);
    await user.click(screen.getByText("Simpan Planning"));
    expect(onSave).toHaveBeenCalledWith(
      {
        nama: "Repeat D-07-OSK",
        tanggal: expect.any(String),
        repeat: { id: "p1", kode: "D-07-OSK" },
      },
      null,
      ["https://cld/main.jpg", "https://cld/d1.jpg"],
      [{ nama_bahan: "Wolfis", kode_bahan: "B-01", satuan: "yard", foto: null }],
    );
  });

  it("Lepas menghapus status repeat dari onSave", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    mockUseBahanOptions.mockReturnValue([bahanWolfis as never]);
    render(
      <PlanningForm
        saving={undefined as never}
        onSave={onSave}
        onCancel={vi.fn()}
        repeatOptions={[prod]}
      />,
    );
    await user.click(screen.getByText(/Produksi ulang produk yang sudah jadi/));
    await user.click(screen.getByText("D-07-OSK"));
    await user.click(screen.getByText("Lepas"));
    await pickBahanForRow(user, 0, bahanWolfis);
    await user.click(screen.getByText("Simpan Planning"));
    expect(onSave.mock.calls[0][0]).not.toHaveProperty("repeat");
  });
});

describe("PlanningForm — mode edit (Denny 2026-10-14)", () => {
  const initial = {
    id: "p1",
    nama: "Judul Lama",
    tanggal: "2026-10-01",
    bahan_items: [
      { nama_bahan: "Wolfis", kode_bahan: "B-01", satuan: "yard", foto: "https://cld/b1.jpg" },
    ],
    model_foto: ["https://cld/m1.jpg", "https://cld/m2.jpg"],
  };
  it("mengisi form dari data lama & tombol jadi Simpan Perubahan", () => {
    render(
      <PlanningForm
        saving={undefined as never}
        initial={initial as never}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByDisplayValue("Judul Lama")).toBeInTheDocument();
    expect(screen.getByText("Wolfis")).toBeInTheDocument();
    expect(screen.getByText("Simpan Perubahan")).toBeInTheDocument();
  });
  it("ganti judul, hapus satu foto model, lalu simpan mengirim data baru", async () => {
    const onSave = vi.fn();
    const user = userEvent.setup();
    render(
      <PlanningForm
        saving={undefined as never}
        initial={initial as never}
        onSave={onSave}
        onCancel={vi.fn()}
      />,
    );
    const input = screen.getByDisplayValue("Judul Lama");
    await user.clear(input);
    await user.type(input, "Judul Baru");
    const removeBtns = screen.getAllByText("×");
    await user.click(removeBtns[removeBtns.length - 1]);
    await user.click(screen.getByText("Simpan Perubahan"));
    expect(onSave).toHaveBeenCalledTimes(1);
    const [entry, , modelUrls, bahanItems] = onSave.mock.calls[0];
    expect(entry.nama).toBe("Judul Baru");
    expect(modelUrls).toEqual(["https://cld/m1.jpg"]);
    expect(bahanItems[0]).toEqual(
      expect.objectContaining({ nama_bahan: "Wolfis", foto: "https://cld/b1.jpg" }),
    );
  });
  it("mode edit tidak menampilkan opsi Repeat", () => {
    render(
      <PlanningForm
        saving={undefined as never}
        initial={initial as never}
        repeatOptions={[{ id: "x" } as never]}
        onSave={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.queryByText(/Produksi ulang/)).not.toBeInTheDocument();
  });
});
