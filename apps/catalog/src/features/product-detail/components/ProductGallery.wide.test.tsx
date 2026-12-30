import { fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithRouter } from "../../../../../../test/helpers/renderWithRouter.jsx";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";
import type { Media } from "../utils";
import ProductGallery from "./ProductGallery";

const photo = (n: number): Media => ({
  type: "image",
  src: `/${n}.jpg`,
  blurSrc: `/${n}-small.jpg`,
  alt: `Foto D-1 nomor ${n}`,
});
const video: Media = { type: "video", src: "/v.mp4", poster: "/v.jpg" };

async function setup(media: Media[], activeIndex: number) {
  const onSelect = vi.fn();
  const onZoom = vi.fn();
  await renderWithRouter({
    initialPath: "/",
    routes: {
      "/": () => (
        <ProductGallery
          media={media}
          photoCount={2}
          seriWarnaIndex={-1}
          activeIndex={activeIndex}
          onSelect={onSelect}
          onZoom={onZoom}
          ambientPhoto={null}
          badges={null}
          star={null}
        />
      ),
    },
  });
  return { onSelect, onZoom };
}

beforeEach(() => stubScreenWidth(1440));
afterEach(() => vi.unstubAllGlobals());

describe("ProductGallery on a laptop", () => {
  it("shows the next photo beside the open one, the first after the last", async () => {
    const { onZoom } = await setup([photo(1), photo(2)], 1);
    expect(screen.getByAltText("Foto D-1 nomor 2")).toBeInTheDocument();
    fireEvent.click(screen.getByAltText("Foto D-1 nomor 1"));
    expect(onZoom).toHaveBeenCalledWith(0);
  });

  it("opens the video only when its poster is pressed", async () => {
    const { onSelect } = await setup([photo(1), video], 0);
    expect(document.querySelector("video")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Putar video produk" }));
    expect(onSelect).toHaveBeenCalledWith(1);
  });
});
