import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { KartuDraft } from "../jahitDraft";
import KartuList from "./KartuList";

const kartu = (kode: string, upah: number): KartuDraft => ({
  kode,
  warna: "",
  ukuran: "",
  jumlah: "5",
  upah,
});

function List({ seen }: { seen: (k: KartuDraft[]) => void }) {
  const [kartus, setKartus] = useState([kartu("D-01", 25000), kartu("D-02", 20000)]);
  const [openCard, setOpenCard] = useState(0);
  seen(kartus);
  return (
    <KartuList
      kartus={kartus}
      openCard={openCard}
      onOpen={setOpenCard}
      produkList={[]}
      onChange={(i, k, v) =>
        setKartus((p) => p.map((it, idx) => (idx === i ? { ...it, [k]: v } : it)))
      }
      onAdd={(from) => {
        setKartus((p) => [...p, { ...(from ?? kartu("", 20000)) }]);
        setOpenCard(kartus.length);
      }}
      onRemove={vi.fn()}
    />
  );
}

describe("KartuList: a typed wage out of range", () => {
  const wage = () => screen.queryByLabelText("Upah per pcs lain");
  function type(value: string) {
    fireEvent.click(screen.getByRole("button", { name: "Lain" }));
    fireEvent.change(wage() as HTMLElement, { target: { value } });
  }

  it.each(["Beres", "Ubah D-02", "+ Warna lain", "+ Ketik kartu"])(
    "keeps the card open on %s, with the reason",
    (name) => {
      const seen = vi.fn();
      render(<List seen={seen} />);
      type("50000");
      fireEvent.click(screen.getByRole("button", { name }));
      expect(wage()).toBeInTheDocument();
      expect(wage()).toHaveFocus();
      expect(
        screen.getByText("Upahnya harus 20.000 sampai 35.000. Yang dipakai masih 25.000."),
      ).toBeInTheDocument();
      expect(seen.mock.lastCall?.[0].map((k: KartuDraft) => k.upah)).toEqual([25000, 20000]);
    },
  );

  it("closes with a wage in range, and with an empty field on the old wage", () => {
    const seen = vi.fn();
    render(<List seen={seen} />);
    type("27500");
    fireEvent.click(screen.getByRole("button", { name: "Beres" }));
    expect(wage()).not.toBeInTheDocument();
    expect(seen.mock.lastCall?.[0][0].upah).toBe(27500);
    fireEvent.click(screen.getByRole("button", { name: "Ubah D-01" }));
    type("2");
    fireEvent.change(wage() as HTMLElement, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Beres" }));
    expect(wage()).not.toBeInTheDocument();
    expect(seen.mock.lastCall?.[0][0].upah).toBe(27500);
  });
});
