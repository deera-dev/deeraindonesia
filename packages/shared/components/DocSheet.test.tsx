import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../lib/suratJalanPdf", () => ({
  SURAT_JALAN_GREEN: "#1A472A",
  SURAT_JALAN_LOGOS: { mark: { src: "/m.png" }, word: { src: "/w.png" } },
}));

import {
  DocBox,
  DocGroup,
  DocHero,
  DocLine,
  DocNote,
  DocPair,
  DocRow,
  DocSheet,
  DocStat,
  DocStats,
  DocTableHead,
  DocTotal,
  waitForImages,
} from "./DocSheet";

describe("DocSheet", () => {
  it("kop, isi dan footer gaya surat jalan", () => {
    const ref = React.createRef<HTMLDivElement>();
    render(
      <DocSheet ref={ref as never} title="LAPORAN" subtitle="Desember" no="NO-1" width={400}>
        <DocBox title="INFO">
          <DocPair label="Tanggal" value="1 Des" color="red" />
          <DocPair label="Catatan" value="-" strong={false} />
        </DocBox>
        <DocTableHead left="ITEM" right="JUMLAH" />
        <DocTableHead left="SAJA" />
        <DocGroup left="Grup" right="Rp 1" />
        <DocGroup left="Grup2" />
        <DocRow zebra>
          <DocLine left="Baris" right="Rp 2" color="green" />
          <DocLine sub left="keterangan" />
        </DocRow>
        <DocRow>
          <DocLine left="Baris2" />
        </DocRow>
        <DocTotal label="Total" value="Rp 3" />
        <DocTotal label="Bersih" value="Rp 4" strong />
        <DocNote title="CATATAN">isi</DocNote>
        <DocNote>tanpa judul</DocNote>
      </DocSheet>,
    );
    expect(ref.current!.style.width).toBe("400px");
    expect(screen.getByAltText("DEERA")).toHaveAttribute("src", "/w.png");
    for (const t of [
      "LAPORAN",
      "Desember",
      "NO-1",
      "INFO",
      "Tanggal",
      "1 Des",
      "ITEM",
      "JUMLAH",
      "Grup",
      "Baris",
      "keterangan",
      "Total",
      "Rp 4",
      "CATATAN",
      "tanpa judul",
    ]) {
      expect(screen.getAllByText(t).length).toBeGreaterThan(0);
    }
    expect(screen.getByText(/deera\.id/)).toBeInTheDocument();
  });

  it("kotak angka dengan dan tanpa keterangan", () => {
    render(
      <DocStats>
        <DocStat label="Omset" value="Rp 1" sub="2 transaksi" />
        <DocStat label="Retur" value="—" />
      </DocStats>,
    );
    expect(screen.getByText("OMSET")).toBeInTheDocument();
    expect(screen.getByText("2 transaksi")).toBeInTheDocument();
    expect(screen.getByText("RETUR")).toBeInTheDocument();
  });

  it("shows the main figure large, and smaller only when it is long", () => {
    render(
      <>
        <DocHero label="Omset" value="Rp 3.456.000" note="12 transaksi" />
        <DocHero label="Saldo" value="Rp -1.234.567.890" negative />
      </>,
    );
    const usual = screen.getByText("Rp 3.456.000");
    const long = screen.getByText("Rp -1.234.567.890");
    expect(usual.style.fontSize).toBe("34px");
    expect(Number.parseFloat(long.style.fontSize)).toBeGreaterThan(24);
    expect(Number.parseFloat(long.style.fontSize) * 17).toBeLessThanOrEqual(480);
    expect(long.style.whiteSpace).toBe("nowrap");
    expect(long.style.color).toBe("rgb(183, 28, 28)");
    expect(screen.getByText("12 transaksi")).toBeInTheDocument();
  });

  it("tanpa subjudul dan nomor tetap tampil", () => {
    render(
      <DocSheet title="X">
        <span>isi</span>
      </DocSheet>,
    );
    expect(screen.getByTestId("doc-sheet").style.width).toBe("380px");
  });
});

describe("waitForImages", () => {
  it("waits for logos that are still loading before the sheet is captured", async () => {
    const root = document.createElement("div");
    const loading = document.createElement("img");
    let decoded = false;
    loading.decode = () =>
      new Promise((r) =>
        setTimeout(() => {
          decoded = true;
          r();
        }, 0),
      );
    root.appendChild(loading);
    await waitForImages(root);
    expect(decoded).toBe(true);
  });

  it("does not fail when an image cannot load", async () => {
    const root = document.createElement("div");
    const broken = document.createElement("img");
    broken.decode = () => Promise.reject(new Error("gagal"));
    root.appendChild(broken);
    await expect(waitForImages(root)).resolves.toBeUndefined();
    await expect(waitForImages(null)).resolves.toBeUndefined();
  });
});
