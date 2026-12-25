import { beforeEach, describe, expect, it } from "vitest";
import { readPrinterSettings, savePrinterSettings, withProtocol } from "./printerSettings";

beforeEach(() => localStorage.clear());

describe("readPrinterSettings", () => {
  it("uses the defaults when nothing was saved", () => {
    expect(readPrinterSettings()).toEqual({
      protocol: "tspl",
      labelType: "continuous",
      paperWidth: "78",
      imgAlgo: "dither",
      cropColumns: false,
    });
  });

  it("reads the same keys the old receipt window saved", () => {
    localStorage.setItem("deera-printer-protocol", "escpos");
    localStorage.setItem("deera-paper-width", "58");
    localStorage.setItem("deera-img-algo", "binary");
    localStorage.setItem("deera-printer-crop-columns", "1");
    localStorage.setItem("deera-label-type", "gapped");
    expect(readPrinterSettings()).toEqual({
      protocol: "escpos",
      labelType: "gapped",
      paperWidth: "58",
      imgAlgo: "binary",
      cropColumns: true,
    });
  });

  it("ignores a paper width that does not fit the printer", () => {
    localStorage.setItem("deera-printer-protocol", "escpos");
    localStorage.setItem("deera-paper-width", "78");
    expect(readPrinterSettings().paperWidth).toBe("80");
  });
});

describe("savePrinterSettings", () => {
  it("saves every choice", () => {
    savePrinterSettings({
      protocol: "escpos",
      labelType: "continuous",
      paperWidth: "80",
      imgAlgo: "binary",
      cropColumns: true,
    });
    expect(readPrinterSettings()).toMatchObject({
      protocol: "escpos",
      paperWidth: "80",
      imgAlgo: "binary",
      cropColumns: true,
    });
  });
});

describe("withProtocol", () => {
  it("resets the paper width when the printer type changes", () => {
    const tspl = readPrinterSettings();
    expect(withProtocol(tspl, "escpos").paperWidth).toBe("80");
    expect(withProtocol({ ...tspl, protocol: "escpos", paperWidth: "58" }, "tspl").paperWidth).toBe(
      "78",
    );
  });
});
