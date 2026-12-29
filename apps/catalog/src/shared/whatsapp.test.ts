import { describe, expect, it } from "vitest";
import { productsWaText, productWaText, storeWaUrl } from "./whatsapp";

describe("storeWaUrl", () => {
  it("opens the store's WhatsApp number from storeInfo", () => {
    expect(storeWaUrl()).toBe("https://wa.me/62811947254");
  });

  it("adds the message already encoded", () => {
    expect(storeWaUrl("Halo D-07 & seri")).toBe(
      "https://wa.me/62811947254?text=Halo%20D-07%20%26%20seri",
    );
  });
});

describe("productWaText", () => {
  it("names only the product code", () => {
    expect(productWaText("D-07-OSK")).toBe(
      "Assalamu'alaikum, saya tertarik ambil grosir per seri produk D-07-OSK",
    );
  });
});

describe("productsWaText", () => {
  it("puts every code on its own line in one message", () => {
    expect(productsWaText(["D-07-OSK", "D-08-SFN"])).toBe(
      "Assalamu'alaikum, saya mau tanya grosir per seri untuk 2 model:\n• D-07-OSK\n• D-08-SFN",
    );
  });

  it("uses the single product message for one code", () => {
    expect(productsWaText(["D-07-OSK"])).toBe(productWaText("D-07-OSK"));
  });
});
