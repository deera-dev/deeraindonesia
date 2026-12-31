import { describe, expect, it } from "vitest";
import { historyName, isProductHistory } from "./productHistory";

describe("isProductHistory", () => {
  it.each([
    "tambah",
    "edit",
    "hapus",
    "nonaktifkan",
    "aktifkan",
    "stok-opname",
    "koreksi-stok",
    "stok-masuk-finishing",
    "stok-produksi",
    "batch-produksi",
    "hpp-simpan",
    "hpp-hapus",
    "studio-publish",
    "jahit-bagikan",
    "jahit-terima-setoran",
  ])("treats %s as an action on a product", (action) => {
    expect(isProductHistory(action)).toBe(true);
  });

  it.each([
    "pelanggan-tambah",
    "pelanggan-edit",
    "transfer-approve",
    "bahan-beli",
    "cmt-jahit-kirim",
    "sampel-approve",
    "pindah-stok-lokasi",
    "",
    null,
    undefined,
  ])("does not treat %s as an action on a product", (action) => {
    expect(isProductHistory(action)).toBe(false);
  });
});

describe("historyName", () => {
  it("hides the old product name, from the row and from the snapshot", () => {
    expect(historyName({ action: "edit", nama: "Gamis Lama" })).toBeNull();
    expect(historyName({ action: "jahit-bagikan", snapshot: { nama: "Gamis Lama" } })).toBeNull();
  });

  it("keeps the names of customers and the summaries of other actions", () => {
    expect(historyName({ action: "pelanggan-edit", nama: "SARI" })).toBe("SARI");
    expect(historyName({ action: "transfer-approve", nama: "gudang → cideng · 4 pcs" })).toBe(
      "gudang → cideng · 4 pcs",
    );
  });

  it("falls back to the snapshot, then to null", () => {
    const snapshot = { nama: "BUDI" };
    expect(historyName({ action: "pelanggan-hapus", nama: "", snapshot })).toBe("BUDI");
    expect(historyName({ action: "pelanggan-hapus", nama: null, snapshot: null })).toBeNull();
    expect(historyName({})).toBeNull();
  });
});
