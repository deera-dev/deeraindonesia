import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithRouter } from "../../../../../test/helpers/renderWithRouter.jsx";
import ProductTile from "./ProductTile";

const product = {
  kode: "D-107-TEN",
  bahan: "TENCEL",
  image: "https://res.cloudinary.com/demo/image/upload/v1/a.jpg",
  variants: [{ size: "Midi" }],
} as never;

async function renderTile(props = {}) {
  return renderWithRouter({
    initialPath: "/",
    routes: { "/": () => <ProductTile product={product} {...props} /> },
  });
}

describe("ProductTile", () => {
  it("links the whole photo to the product page with a describing alt text", async () => {
    await renderTile({ meta: "5 warna, Midi" });
    const img = screen.getByAltText("Gamis Midi Tencel D-107-TEN");
    expect(img.closest("a")).toHaveAttribute("href", "/code/D-107-TEN");
    expect(img.getAttribute("src")).toContain("w_400");
    expect(screen.getByText("5 warna, Midi")).toBeInTheDocument();
  });

  it("loads lazily unless it is on the first screen", async () => {
    const { unmount } = await renderTile();
    expect(screen.getByRole("img")).toHaveAttribute("loading", "lazy");
    unmount();
    await renderTile({ eager: true });
    expect(screen.getByRole("img")).toHaveAttribute("loading", "eager");
  });

  it("keeps the corner control outside the link", async () => {
    await renderTile({
      corner: <button type="button">bintang</button>,
      badge: { text: "Baru", tone: "lime" },
    });
    expect(screen.getByText("Baru")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "bintang" }).closest("a")).toBeNull();
  });
});
