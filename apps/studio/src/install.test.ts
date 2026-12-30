/// <reference types="node" />
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const app = path.resolve(import.meta.dirname, "..");
const publicFile = (url: string) => readFileSync(path.join(app, "public", url));
const manifest = JSON.parse(publicFile("site.webmanifest").toString());
const page = new DOMParser().parseFromString(
  readFileSync(path.join(app, "index.html"), "utf8"),
  "text/html",
);

function pngSize(url: string) {
  const file = publicFile(url);
  expect(file.toString("latin1", 1, 4)).toBe("PNG");
  return `${file.readUInt32BE(16)}x${file.readUInt32BE(20)}`;
}

describe("installing Studio on a phone", () => {
  it("links the manifest from the page", () => {
    expect(page.querySelector('link[rel="manifest"]')?.getAttribute("href")).toBe(
      "/site.webmanifest",
    );
  });

  it("opens as an app named Deera Studio", () => {
    expect(manifest).toMatchObject({
      name: "Deera Studio",
      short_name: "Deera Studio",
      display: "standalone",
      start_url: "/",
    });
  });

  it("has the 192 and 512 icons that Chrome asks for", () => {
    const sizes = manifest.icons.map((icon: { sizes: string }) => icon.sizes);
    expect(sizes).toEqual(["192x192", "512x512"]);
    for (const icon of manifest.icons) expect(pngSize(icon.src)).toBe(icon.sizes);
  });

  it("links page icons that exist in the stated size", () => {
    const icons = [...page.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')];
    expect(icons).toHaveLength(3);
    for (const icon of icons) {
      expect(pngSize(icon.getAttribute("href") ?? "")).toBe(icon.getAttribute("sizes"));
    }
  });
});
