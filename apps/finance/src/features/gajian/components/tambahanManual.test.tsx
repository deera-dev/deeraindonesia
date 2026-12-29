import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const save = vi.hoisted(() => vi.fn());
const finance = vi.hoisted(() => ({ config: {} }));

vi.mock("@deera/shared/features/toast/hooks", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));
vi.mock("@deera/shared/components/ScanKartuModal", () => ({ default: () => null }));
vi.mock("../../pengaturan/hooks", () => ({ useFinanceConfig: () => finance }));
vi.mock("../hooks", () => ({
  useSavePotong: () => save,
  useSaveJahit: () => save,
  useSaveFinishing: () => save,
  useSaveQC: () => save,
  useSaveKreatif: () => save,
  useSaveCmt: () => save,
  useProdukList: () => ({ produkList: [] }),
  useUpahJahitMap: () => ({ upahJahitByKode: {} }),
  useUpahJahitHistoryMap: () => ({ upahHistoryByKode: {} }),
  useJahitSetoran: () => ({ ambilSetoran: vi.fn(), mengambil: false }),
  useCmtVendorList: () => ({ vendors: [], vendorList: [] }),
  useLookupJahitCard: () => ({ lookup: vi.fn() }),
  useProduksiTotalMap: () => ({ produksiTotalByKode: {} }),
  useKancingHppMap: () => ({ kancingHppByKode: {} }),
  useFinishing: () => ({ record: null }),
  useCmt: () => ({ rows: [] }),
  useQC: () => ({ rows: [] }),
  useJahit: () => ({ rows: [] }),
  usePendingCmtSetoran: () => ({ groups: [] }),
}));

import { DEFAULT_FINANCE_CONFIG } from "../../pengaturan/utils";
import CmtForm from "./CmtForm";
import FinishingForm from "./FinishingForm";
import JahitForm from "./JahitForm";
import KreatifForm from "./KreatifForm";
import PotongForm from "./PotongForm";
import QCForm from "./QCForm";

const TARIF = {
  ...DEFAULT_FINANCE_CONFIG,
  tarif_pola: 10000,
  tarif_sampel: 5000,
  tarif_gosok: 1000,
  tarif_lipat: 500,
  tarif_buang_benang: 0,
  tarif_pasang_pin: 0,
  tarif_hangtag: 0,
  tarif_seri: 0,
  tarif_kancing: 100,
  tarif_lubang: 50,
  tarif_qc: 500,
  tarif_video: 50000,
  tarif_foto: 10000,
  tarif_logo: 20000,
};
const karyawanList = ["potong", "jahit", "finishing", "qc", "kreatif"].map((tim) => ({
  id: "k1",
  nama: "BUDI",
  tim,
  aktif: true,
}));

const EXTRA = 75000;
type TeamForm = React.ComponentType<Record<string, unknown>>;
const forms = [
  [
    "Potong",
    PotongForm,
    420000,
    { jumlah_pola: 1, jumlah_sampel: 2, qty_potongan: 100, tarif_potongan: 4000 },
  ],
  [
    "Jahit",
    JahitForm,
    230000,
    {
      kartu_items: [{ kode: "D-01", jumlah: 10, upah: 22000 }],
      permak_items: [{ keterangan: "RESLETING", jumlah: 2, upah: 5000 }],
    },
  ],
  [
    "Finishing",
    FinishingForm,
    41500,
    {
      items: [
        {
          kode_produk: "D-01",
          jumlah: 20,
          kancing_per_pcs: 5,
          kancing_qty: 100,
          pakai_lubang: true,
          lubang_per_pcs: 1.5,
          lubang_qty: 30,
        },
      ],
    },
  ],
  ["QC", QCForm, 50000, { jumlah_pcs: 100 }],
  ["Kreatif", KreatifForm, 100000, { jumlah_video: 1, jumlah_foto: 3, jumlah_logo: 1 }],
  [
    "CMT",
    CmtForm,
    300000,
    { nama_vendor: "VENDOR", jumlah_kirim: 12, jumlah_terima: 10, harga_upah: 30000 },
  ],
] as unknown as [string, TeamForm, number, Record<string, unknown>][];

function openForm(Form, fields, total) {
  const initial = { id: "row-1", karyawan_id: "k1", total_upah: total, ...fields };
  const props = { gajianId: "g1", karyawanList, onSave: vi.fn(), onClose: vi.fn() };
  const view = render(<Form {...props} initial={initial} />);
  return { reopen: () => view.rerender(<Form {...props} initial={initial} />) };
}

function manualInput() {
  return screen.getByPlaceholderText(`↩ ${EXTRA}`);
}

async function savedTotal() {
  fireEvent.submit(document.querySelector("form") as HTMLFormElement);
  await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
  const [{ payload, editingId }] = save.mock.calls[0];
  expect(editingId).toBe("row-1");
  return payload.total_upah;
}

beforeEach(() => {
  save.mockReset().mockResolvedValue("row-1");
  finance.config = TARIF;
});

describe.each(forms)(
  "%s form, editing an entry with Tambahan Manual",
  (_tim, Form, sistem, fields) => {
    it("keeps the pay when it is saved again without a change", async () => {
      openForm(Form, fields, sistem + EXTRA);
      expect(await savedTotal()).toBe(sistem + EXTRA);
    });

    it("shows the saved amount right away", () => {
      openForm(Form, fields, sistem + EXTRA);
      expect(manualInput()).toHaveValue("");
      expect(screen.getByText(/isi 0 untuk menghapus/)).toBeInTheDocument();
    });

    it("removes the amount when 0 is typed", async () => {
      openForm(Form, fields, sistem + EXTRA);
      fireEvent.change(manualInput(), { target: { value: "0" } });
      expect(await savedTotal()).toBe(sistem);
    });

    it("replaces the amount, it does not add to it", async () => {
      openForm(Form, fields, sistem + EXTRA);
      fireEvent.change(manualInput(), { target: { value: "20000" } });
      expect(await savedTotal()).toBe(sistem + 20000);
    });

    it("leaves an entry without a manual amount as it was", async () => {
      openForm(Form, fields, sistem);
      expect(screen.queryByText(/isi 0 untuk menghapus/)).not.toBeInTheDocument();
      expect(await savedTotal()).toBe(sistem);
    });

    it("keeps the pay when the rates arrive after the form is open", async () => {
      finance.config = DEFAULT_FINANCE_CONFIG;
      const form = openForm(Form, fields, sistem + EXTRA);
      finance.config = TARIF;
      form.reopen();
      expect(await savedTotal()).toBe(sistem + EXTRA);
    });
  },
);

describe.each(forms)("%s form", (_tim, Form, sistem, fields) => {
  it("has no note field for the manual amount, because the note is not saved", () => {
    openForm(Form, fields, sistem + EXTRA);
    expect(screen.queryByPlaceholderText("Catatan (opsional)")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Alasan tambahan manual")).not.toBeInTheDocument();
  });
});

describe("Tambahan Manual with other edits", () => {
  it("adds the kept amount to the new work total", async () => {
    openForm(QCForm as unknown as TeamForm, { jumlah_pcs: 100 }, 50000 + EXTRA);
    fireEvent.change(screen.getByLabelText("Jumlah QC (pcs)"), { target: { value: "120" } });
    expect(await savedTotal()).toBe(60000 + EXTRA);
  });

  it("keeps a deduction, which is a negative manual amount", async () => {
    openForm(QCForm as unknown as TeamForm, { jumlah_pcs: 100 }, 40000);
    expect(await savedTotal()).toBe(40000);
  });

  it("closing the section in Potong hides the amount and keeps it", async () => {
    const [, Form, sistem, fields] = forms[0];
    openForm(Form, fields, sistem + EXTRA);
    fireEvent.click(screen.getByText("Tambahan Manual"));
    expect(screen.queryByPlaceholderText(`↩ ${EXTRA}`)).not.toBeInTheDocument();
    expect(await savedTotal()).toBe(sistem + EXTRA);
  });

  it.each([forms[1], forms[2]])(
    "%s: Batalkan Tambahan Manual removes the saved amount",
    async (_tim, Form, sistem, fields) => {
      openForm(Form, fields, sistem + EXTRA);
      fireEvent.click(screen.getByText("− Batalkan Tambahan Manual"));
      expect(await savedTotal()).toBe(sistem);
    },
  );

  it.each([forms[1], forms[2]])(
    "%s: Batalkan Tambahan Manual drops an amount that was only typed",
    async (_tim, Form, sistem, fields) => {
      openForm(Form, fields, sistem);
      fireEvent.click(screen.getByText("+ Tambahan Manual"));
      fireEvent.change(
        [...document.querySelectorAll("input[data-number-field]")].at(-1) as HTMLElement,
        {
          target: { value: "5000" },
        },
      );
      fireEvent.click(screen.getByText("− Batalkan Tambahan Manual"));
      expect(await savedTotal()).toBe(sistem);
    },
  );
});
