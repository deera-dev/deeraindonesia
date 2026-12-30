import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Modal } from "./Modal";
import { NumberField, type NumberFieldProps } from "./NumberField";

type HostProps = Partial<NumberFieldProps> & { start?: string };
const onRaw = vi.fn();

function Host({ start = "", kind = "money", ...rest }: HostProps) {
  const [value, setValue] = useState(start);
  return (
    <NumberField
      aria-label="Harga"
      {...rest}
      kind={kind}
      value={value}
      onChange={(v) => {
        onRaw(v);
        setValue(v);
      }}
    />
  );
}
const field = () => screen.getByRole<HTMLInputElement>("textbox", { name: "Harga" });
const pad = () => screen.getByRole("group", { name: "Keyboard angka" });
const press = (name: string) => userEvent.click(within(pad()).getByRole("button", { name }));

function useFinger() {
  vi.stubGlobal("matchMedia", () => ({
    matches: true,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  onRaw.mockClear();
});

describe("NumberField on a laptop", () => {
  it("formats money while typing and reports plain digits", async () => {
    render(<Host />);
    await userEvent.type(field(), "1250000");
    expect(field()).toHaveValue("1.250.000");
    expect(onRaw).toHaveBeenLastCalledWith("1250000");
    expect(screen.queryByRole("group", { name: "Keyboard angka" })).not.toBeInTheDocument();
  });

  it("is a text field, so scrolling can't change it", () => {
    render(<Host start="5000" />);
    field().focus();
    fireEvent.wheel(field(), { deltaY: 100 });
    fireEvent.keyDown(field(), { key: "ArrowDown" });
    expect(field()).toHaveAttribute("type", "text");
    expect(field()).toHaveValue("5.000");
    expect(onRaw).not.toHaveBeenCalled();
  });

  it("keeps the caret in place when editing the middle", async () => {
    render(<Host start="1500" />);
    await userEvent.type(field(), "9", { initialSelectionStart: 1, initialSelectionEnd: 1 });
    expect(field()).toHaveValue("19.500");
    expect(field().selectionStart).toBe(2);
  });

  it("accepts a decimal comma, also when the parent stores a number", async () => {
    function NumberHost() {
      const [n, setN] = useState<number | null>(null);
      return (
        <NumberField
          aria-label="Harga"
          kind="decimal"
          value={n}
          onChange={(v) => setN(v === "" ? null : Number(v))}
        />
      );
    }
    render(<NumberHost />);
    await userEvent.type(field(), "2,05");
    expect(field()).toHaveValue("2,05");
  });

  it("blocks the form outside min and max", async () => {
    render(<Host min={1000} max={5000} required />);
    expect(field().checkValidity()).toBe(false);
    await userEvent.type(field(), "500");
    expect(field().validationMessage).toBe("Paling sedikit 1.000.");
    await userEvent.type(field(), "0");
    expect(field().checkValidity()).toBe(true);
    await userEvent.type(field(), "0");
    expect(field().validationMessage).toBe("Paling banyak 5.000.");
  });
});

describe("NumberField on a phone", () => {
  it("keeps the phone's keyboard closed and opens the pad on focus", async () => {
    useFinger();
    render(<Host />);
    expect(field()).toHaveAttribute("inputmode", "none");
    await userEvent.click(field());
    await press("7");
    await press("5");
    await press("000");
    expect(field()).toHaveValue("75.000");
    expect(onRaw).toHaveBeenLastCalledWith("75000");
    await press("Hapus satu angka");
    expect(field()).toHaveValue("7.500");
    await press("Kosongkan");
    expect(field()).toHaveValue("");
    expect(field()).toHaveFocus();
    await press("Selesai");
    expect(screen.queryByRole("group", { name: "Keyboard angka" })).not.toBeInTheDocument();
  });

  it("Selesai saves where the field asks for it", async () => {
    useFinger();
    const onDone = vi.fn();
    render(<Host onDone={onDone} />);
    await userEvent.click(field());
    await press("5");
    expect(onDone).not.toHaveBeenCalled();
    await press("Selesai");
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("replaces the old value on the first key", async () => {
    useFinger();
    render(<Host start="5000" />);
    await userEvent.click(field());
    field().select();
    await press("8");
    expect(field()).toHaveValue("8");
  });

  it("still takes a physical keyboard or scanner", async () => {
    useFinger();
    render(<Host kind="integer" />);
    await userEvent.click(field());
    await userEvent.keyboard("42");
    expect(field()).toHaveValue("42");
  });

  it("offers a comma for decimals and nothing for counts", async () => {
    useFinger();
    const { unmount } = render(<Host kind="decimal" />);
    await userEvent.click(field());
    await press("2");
    await press(",");
    await press("5");
    expect(onRaw).toHaveBeenLastCalledWith("2.5");
    unmount();
    render(<Host kind="integer" />);
    await userEvent.click(field());
    expect(within(pad()).queryByRole("button", { name: "000" })).not.toBeInTheDocument();
  });

  it("takes a minus only where it is allowed", async () => {
    useFinger();
    const { unmount } = render(<Host allowNegative />);
    await userEvent.click(field());
    await press("Minus");
    expect(field()).toHaveValue("-");
    expect(onRaw).not.toHaveBeenCalled();
    await press("5");
    await press("000");
    expect(field()).toHaveValue("-5.000");
    expect(onRaw).toHaveBeenLastCalledWith("-5000");
    await press("Minus");
    expect(onRaw).toHaveBeenLastCalledWith("5000");
    unmount();
    render(<Host />);
    await userEvent.type(field(), "-5");
    expect(field()).toHaveValue("5");
  });

  it("moves to the next number field and stops at the last", async () => {
    useFinger();
    render(
      <form>
        <Host />
        <input aria-label="Catatan" />
        <Host aria-label="Ongkir" />
      </form>,
    );
    await userEvent.click(field());
    await press("Lanjut");
    expect(screen.getByRole("textbox", { name: "Ongkir" })).toHaveFocus();
    expect(within(pad()).getByRole("button", { name: "Lanjut" })).toBeDisabled();
  });

  it("keeps every digit when a second thumb lands before the first lifts", async () => {
    useFinger();
    render(<Host />);
    await userEvent.click(field());
    const key = (name: string) => within(pad()).getByRole("button", { name });
    // Browsers send no click at all for touches that overlap.
    fireEvent.pointerDown(key("1"), { pointerId: 1 });
    fireEvent.pointerDown(key("8"), { pointerId: 2 });
    fireEvent.pointerUp(key("1"), { pointerId: 1 });
    fireEvent.pointerDown(key("000"), { pointerId: 3 });
    fireEvent.pointerUp(key("8"), { pointerId: 2 });
    fireEvent.pointerUp(key("000"), { pointerId: 3 });
    expect(onRaw).toHaveBeenLastCalledWith("18000");
    await press("5");
    expect(onRaw).toHaveBeenLastCalledWith("180005");
    fireEvent.pointerDown(key("Hapus satu angka"), { pointerId: 1 });
    fireEvent.pointerDown(key("7"), { pointerId: 2 });
    expect(onRaw).toHaveBeenLastCalledWith("180007");
  });

  it("types once for a slow press and for a screen reader's click", async () => {
    useFinger();
    render(<Host kind="integer" />);
    await userEvent.click(field());
    const key = within(pad()).getByRole("button", { name: "4" });
    const now = vi.spyOn(performance, "now").mockReturnValue(5000);
    fireEvent.pointerDown(key);
    now.mockReturnValue(9000);
    fireEvent.pointerUp(key);
    fireEvent.click(key);
    expect(field()).toHaveValue("4");
    now.mockReturnValue(20000);
    fireEvent.click(key);
    now.mockReturnValue(20100);
    fireEvent.click(key);
    expect(field()).toHaveValue("444");
    now.mockRestore();
  });

  it("deletes repeatedly while the key is held", () => {
    vi.useFakeTimers();
    useFinger();
    render(<Host start="123456" kind="integer" />);
    fireEvent.focus(field());
    field().setSelectionRange(6, 6);
    const del = within(pad()).getByRole("button", { name: "Hapus satu angka" });
    fireEvent.pointerDown(del);
    expect(onRaw).toHaveBeenLastCalledWith("12345");
    vi.advanceTimersByTime(400);
    fireEvent.pointerUp(del);
    fireEvent.click(del);
    vi.advanceTimersByTime(1000);
    expect(onRaw).toHaveBeenCalledTimes(2);
    expect(onRaw).toHaveBeenLastCalledWith("1234");
  });

  it("stays reachable inside a dialog and its taps don't reach the page", async () => {
    useFinger();
    const onRow = vi.fn();
    render(
      <div onClick={onRow}>
        <Modal open title="Bayar" onClose={() => {}}>
          <Host />
        </Modal>
      </div>,
    );
    await userEvent.click(field());
    onRow.mockClear();
    expect(screen.getByRole("dialog")).toContainElement(pad());
    await press("1");
    expect(onRow).not.toHaveBeenCalled();
  });

  it("does not open for a disabled or read-only field", async () => {
    useFinger();
    render(<Host readOnly />);
    await userEvent.click(field());
    expect(screen.queryByRole("group", { name: "Keyboard angka" })).not.toBeInTheDocument();
  });
});

describe("a number longer than its field", () => {
  it("keeps the newest digit in view while typing and deleting", async () => {
    useFinger();
    render(<Host start="123456789" />);
    const el = field();
    Object.defineProperty(el, "clientWidth", { value: 60 });
    Object.defineProperty(el, "scrollWidth", { value: 140 });
    await userEvent.click(el);
    el.setSelectionRange(el.value.length, el.value.length);
    await press("5");
    expect(el).toHaveValue("1.234.567.895");
    expect(el.scrollLeft).toBe(140);
    el.scrollLeft = 0;
    await press("Hapus satu angka");
    expect(el.scrollLeft).toBe(140);
  });
});

describe("quick values on the pad", () => {
  const quick = [
    { label: "Jadi 1.280.000", value: 7500 },
    { label: "Jadi 1.250.000", value: 37500 },
  ];

  it("fills the value, keeps the pad open and starts over with the next digit", async () => {
    useFinger();
    const onDone = vi.fn();
    render(<Host start="100" quick={quick} onDone={onDone} />);
    await userEvent.click(field());
    await press("Jadi 1.280.000");
    expect(field()).toHaveValue("7.500");
    expect(onDone).not.toHaveBeenCalled();
    await press("4");
    expect(field()).toHaveValue("4");
    const choice = within(pad()).getByRole("button", { name: "Jadi 1.250.000" });
    fireEvent.pointerDown(choice);
    fireEvent.click(choice);
    expect(field()).toHaveValue("4");
  });

  it("makes room for its row only when there is something to offer", async () => {
    useFinger();
    const { unmount } = render(<Host quick={quick} />);
    await userEvent.click(field());
    expect(document.documentElement.dataset.keyboard).toBe("pad-quick");
    unmount();
    render(<Host quick={[]} />);
    await userEvent.click(field());
    expect(document.documentElement.dataset.keyboard).toBe("pad");
  });
});
