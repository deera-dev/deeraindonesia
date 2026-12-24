import { describe, expect, it } from "vitest";
import { storeWaUrl } from "./whatsapp";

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
