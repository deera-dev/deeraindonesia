import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NumberField } from "../components/aurum/NumberField";
import { TextKeyboardHost } from "../components/aurum/TextKeyboard";
import { installKeyboardInset } from "../lib/keyboardInset";

class FakeViewport extends EventTarget {
  height = 800;
  width = 375;
  offsetTop = 0;
  scale = 1;
}

let vv: FakeViewport;
let uninstall: () => void;

beforeEach(() => {
  vi.useFakeTimers();
  vv = new FakeViewport();
  vi.stubGlobal("visualViewport", vv);
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  uninstall = installKeyboardInset();
});
afterEach(() => {
  uninstall();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function Form() {
  const [v, setV] = useState({ nama: "", hp: "", harga: "" });
  return (
    <>
      <input
        aria-label="Nama"
        value={v.nama}
        onChange={(e) => setV({ ...v, nama: e.target.value })}
      />
      <input
        aria-label="No HP"
        inputMode="tel"
        value={v.hp}
        onChange={(e) => setV({ ...v, hp: e.target.value })}
      />
      <NumberField
        aria-label="Harga"
        kind="money"
        value={v.harga}
        onChange={(harga) => setV({ ...v, harga })}
      />
      <TextKeyboardHost />
    </>
  );
}

const field = (name: string) => screen.getByLabelText<HTMLInputElement>(name);
const ours = () => screen.queryByRole("group", { name: /^Keyboard/ });
const open = (name: string) => act(() => field(name).focus());
function phoneKeyboard(up: boolean) {
  vv.height = up ? 450 : 800;
  act(() => void vv.dispatchEvent(new Event("resize")));
}

describe.each(["Nama", "No HP", "Harga"])(
  "the phone's keyboard comes up beside ours on %s",
  (name) => {
    it("closes the phone's and keeps the field ready", () => {
      render(<Form />);
      open(name);
      phoneKeyboard(true);
      expect(field(name).readOnly).toBe(true);
      phoneKeyboard(false);
      expect(field(name).readOnly).toBe(false);
      expect(field(name)).toHaveFocus();
      act(() => void vi.advanceTimersByTime(2000));
      expect(ours()).toBeInTheDocument();
      expect(field(name)).toHaveAttribute("inputmode", "none");
    });

    it("puts ours away when the phone's won't close, until the next visit", () => {
      render(<Form />);
      open(name);
      phoneKeyboard(true);
      act(() => void vi.advanceTimersByTime(1000));
      expect(ours()).toBeNull();
      expect(field(name)).toHaveFocus();
      expect(field(name).readOnly).toBe(false);
      expect(field(name)).not.toHaveAttribute("inputmode", "none");
      act(() => field(name).blur());
      phoneKeyboard(false);
      open(name);
      expect(ours()).toBeInTheDocument();
    });
  },
);

it("loses no digit typed while the phone's keyboard closes", () => {
  render(<Form />);
  for (const name of ["No HP", "Harga"]) {
    open(name);
    phoneKeyboard(true);
    fireEvent.pointerDown(within(ours()!).getByRole("button", { name: "8" }));
    phoneKeyboard(false);
    expect(field(name)).toHaveValue("8");
  }
});

it("leaves the field alone when the phone is turned", () => {
  render(<Form />);
  open("Nama");
  vv.width = 800;
  phoneKeyboard(true);
  expect(field("Nama").readOnly).toBe(false);
});
