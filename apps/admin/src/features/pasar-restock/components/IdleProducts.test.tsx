import { render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { stubScreenWidth } from "../../../../../../test/helpers/screenWidth";
import IdleProducts from "./IdleProducts";

afterEach(() => vi.unstubAllGlobals());

it("is open from the start where there is room", () => {
  stubScreenWidth(1440);
  const details = [{ size: "Midi", warna: "HITAM", marketQty: 5 }];
  render(
    <IdleProducts
      cards={[{ kode: "D-02-SFN", details } as never]}
      imageByKode={{}}
      onPhoto={vi.fn()}
    />,
  );
  expect(screen.getByText("Midi Hitam 5")).toBeInTheDocument();
});
