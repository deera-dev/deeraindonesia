import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type FormEvent, type InputHTMLAttributes, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useFieldPicks } from "../../hooks/useFieldPicks";
import type { FieldPick } from "../../lib/fieldPicks";
import { Modal } from "./Modal";
import { NumberField } from "./NumberField";
import { TextKeyboardHost, type TextKeyboardHostProps } from "./TextKeyboard";

function Field({
  label = "Nama",
  start = "",
  upper = false,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label?: string; start?: string; upper?: boolean }) {
  const [value, setValue] = useState(start);
  return (
    <input
      type="text"
      aria-label={label}
      {...rest}
      value={value}
      onChange={(e) => setValue(upper ? e.target.value.toUpperCase() : e.target.value)}
    />
  );
}
const show = (ui: React.ReactNode, host: TextKeyboardHostProps = {}) =>
  render(
    <>
      {ui}
      <TextKeyboardHost {...host} />
    </>,
  );

const field = (name = "Nama") => screen.getByLabelText<HTMLInputElement>(name);
const keyboard = () => screen.getByRole("group", { name: "Keyboard teks" });
const closed = () => screen.queryByRole("group", { name: "Keyboard teks" }) === null;
const cell = (key: string) => {
  const el = keyboard().querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`);
  if (!el) throw new Error(`no key ${key}`);
  return el;
};
const down = (key: string, pointerId = 1) =>
  fireEvent.pointerDown(cell(key), { pointerId, button: 0 });
const up = (pointerId = 1) => fireEvent.pointerUp(window, { pointerId });
const tap = (...keys: string[]) => {
  for (const key of keys) {
    down(key);
    up();
  }
};
const word = (text: string) => tap(...Array.from(text, (c) => (c === " " ? "space" : c)));

/** Longer than a slip while typing. */
const pause = () => new Promise((done) => setTimeout(done, 220));

function pointer(coarse: boolean) {
  vi.stubGlobal("matchMedia", () => ({
    matches: coarse,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

beforeEach(() => pointer(true));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("which fields get it", () => {
  it("opens on a text field, a search box and a textarea, with the phone's keyboard closed", async () => {
    show(
      <>
        <Field />
        <Field label="Cari kode" type="search" />
        <textarea aria-label="Catatan" />
      </>,
    );
    for (const name of ["Nama", "Cari kode", "Catatan"]) {
      await userEvent.click(field(name));
      expect(field(name)).toHaveAttribute("inputmode", "none");
      expect(keyboard()).toBeInTheDocument();
    }
  });

  it("closes the phone's keyboard before the focus arrives", () => {
    show(
      <label>
        Nama
        <input type="text" />
      </label>,
    );
    fireEvent.pointerDown(screen.getByText("Nama"));
    expect(field()).toHaveAttribute("inputmode", "none");
    expect(closed()).toBe(true);
  });

  it("leaves logins, passwords, dates and read-only fields alone", async () => {
    show(
      <>
        <Field label="Email" type="email" autoComplete="username" />
        <Field label="Password" type="password" />
        <Field label="Password terlihat" autoComplete="current-password" />
        <Field label="Tanggal" type="date" />
        <Field label="Terkunci" readOnly />
      </>,
    );
    for (const name of ["Email", "Password", "Password terlihat", "Tanggal", "Terkunci"]) {
      await userEvent.click(field(name));
      expect(field(name)).not.toHaveAttribute("inputmode");
      expect(closed()).toBe(true);
    }
  });

  it("stays away on a computer", async () => {
    pointer(false);
    show(<Field />);
    await userEvent.click(field());
    expect(closed()).toBe(true);
    expect(field()).not.toHaveAttribute("inputmode");
  });

  it("gives phone numbers the number pad", async () => {
    show(<Field label="No HP" inputMode="tel" />);
    await userEvent.click(field("No HP"));
    const pad = screen.getByRole("group", { name: "Keyboard angka" });
    for (const key of ["+", "6", "2"]) {
      await userEvent.click(within(pad).getByRole("button", { name: key }));
    }
    expect(field("No HP")).toHaveValue("+62");
  });

  it.each(["tel", "email", "url"])(
    "leaves type=%s to the phone, where inputmode has no effect",
    async (type) => {
      show(<Field type={type} />);
      await userEvent.click(field());
      expect(field()).not.toHaveAttribute("inputmode");
      expect(screen.queryByRole("group", { name: /^Keyboard/ })).toBeNull();
    },
  );

  it("swaps with the number pad when the focus moves between them", async () => {
    show(
      <>
        <Field />
        <NumberField aria-label="Harga" kind="money" value="" onChange={() => {}} />
      </>,
    );
    await userEvent.click(field());
    await userEvent.click(field("Harga"));
    expect(closed()).toBe(true);
    expect(screen.getByRole("group", { name: "Keyboard angka" })).toBeInTheDocument();
    expect(field()).not.toHaveAttribute("inputmode");
    await userEvent.click(field());
    expect(screen.queryByRole("group", { name: "Keyboard angka" })).toBeNull();
    expect(keyboard()).toBeInTheDocument();
    expect(document.documentElement.dataset.keyboard).toBe("letters");
  });

  it("goes away with its field", async () => {
    const { rerender } = show(<Field />);
    await userEvent.click(field());
    rerender(<TextKeyboardHost />);
    await waitFor(() => expect(closed()).toBe(true));
  });
});

describe("typing", () => {
  it("starts a sentence with a capital and types on in small letters", async () => {
    show(<Field />);
    await userEvent.click(field());
    word("beli kain. dua");
    expect(field()).toHaveValue("Beli kain. Dua");
  });

  it("types a product code without changing pages", async () => {
    show(<Field label="Kode" />, { capitalInputs: true });
    await userEvent.click(field("Kode"));
    word("d-137-zur");
    expect(field("Kode")).toHaveValue("D-137-ZUR");
  });

  it("loses nothing when a second thumb lands before the first lifts", async () => {
    show(<Field type="search" />);
    await userEvent.click(field());
    down("m", 1);
    down("a", 2);
    up(1);
    down("u", 3);
    up(2);
    up(3);
    expect(field()).toHaveValue("mau");
  });

  it("drops a key when the phone takes the finger over", async () => {
    show(<Field type="search" />);
    await userEvent.click(field());
    down("m");
    fireEvent.pointerCancel(window, { pointerId: 1 });
    up();
    expect(field()).toHaveValue("");
  });

  it("edits the middle of a word, also where the page rewrites to capitals", async () => {
    show(<Field start="DEA" upper type="search" />);
    await userEvent.click(field());
    field().setSelectionRange(2, 2);
    word("er");
    expect(field()).toHaveValue("DEERA");
    expect(field().selectionStart).toBe(4);
    tap("delete");
    expect(field()).toHaveValue("DEEA");
    expect(field().selectionStart).toBe(3);
  });

  it("replaces a selection and removes a whole emoji", async () => {
    show(<Field start="lama 🧵" type="search" />);
    await userEvent.click(field());
    field().setSelectionRange(7, 7);
    tap("delete");
    expect(field()).toHaveValue("lama ");
    field().setSelectionRange(0, 4);
    word("baru");
    expect(field()).toHaveValue("baru ");
  });

  it("deletes on while the key is held, then by the word", async () => {
    show(<Field start="satu dua tiga empat lima" type="search" />);
    await userEvent.click(field());
    vi.useFakeTimers();
    down("delete");
    expect(field()).toHaveValue("satu dua tiga empat lim");
    vi.advanceTimersByTime(400);
    expect(field()).toHaveValue("satu dua tiga empat li");
    vi.advanceTimersByTime(4000);
    expect(field()).toHaveValue("");
    up();
  });

  it("stops at maxLength", async () => {
    show(<Field maxLength={3} type="search" />);
    await userEvent.click(field());
    word("kain");
    expect(field()).toHaveValue("kai");
  });

  it("locks capitals on a double tap and gives one capital on a single tap", async () => {
    show(<Field type="search" />);
    await userEvent.click(field());
    tap("shift");
    word("ab");
    expect(field()).toHaveValue("Ab");
    tap("shift", "shift");
    word("cd");
    expect(field()).toHaveValue("AbCD");
  });

  it("has the symbols on a second page", async () => {
    show(<Field type="search" />);
    await userEvent.click(field());
    tap("symbols", "{", "@", "}", "letters", "a");
    expect(field()).toHaveValue("{@}a");
  });

  it("moves the caret by sliding over the space bar, without typing a space", async () => {
    show(<Field start="deera" type="search" />);
    await userEvent.click(field());
    field().setSelectionRange(5, 5);
    fireEvent.pointerDown(cell("space"), { pointerId: 1, clientX: 200 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 176 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 157 });
    up();
    expect(field()).toHaveValue("deera");
    expect(field().selectionStart).toBe(3);
  });

  it("still types a space when the thumb rolls a little", async () => {
    show(<Field start="deera" type="search" />);
    await userEvent.click(field());
    field().setSelectionRange(5, 5);
    fireEvent.pointerDown(cell("space"), { pointerId: 1, clientX: 200 });
    fireEvent.pointerMove(window, { pointerId: 1, clientX: 182 });
    up();
    expect(field()).toHaveValue("deera ");
  });

  it("answers a screen reader's click once", async () => {
    show(<Field type="search" />);
    await userEvent.click(field());
    fireEvent.click(within(keyboard()).getByRole("button", { name: "a" }));
    expect(field()).toHaveValue("a");
    await userEvent.click(cell("b"));
    expect(field()).toHaveValue("ab");
    expect(field()).toHaveFocus();
  });
});

describe("Enter and moving on", () => {
  it("adds a line in a textarea", async () => {
    show(<textarea aria-label="Catatan" />);
    await userEvent.click(field("Catatan"));
    word("a");
    tap("enter");
    word("b");
    expect(field("Catatan")).toHaveValue("A\nB");
  });

  it("moves to the next field, number fields included, and never submits half a form", async () => {
    const onSubmit = vi.fn((e: FormEvent) => e.preventDefault());
    show(
      <form onSubmit={onSubmit}>
        <Field />
        <Field label="Tanggal" type="date" />
        <NumberField aria-label="Harga" kind="money" value="" onChange={() => {}} />
        <Field label="Catatan" />
        <button type="submit">Simpan</button>
      </form>,
    );
    await userEvent.click(field());
    tap("enter");
    await waitFor(() => expect(field("Harga")).toHaveFocus());
    await userEvent.click(
      within(screen.getByRole("group", { name: "Keyboard angka" })).getByRole("button", {
        name: "Lanjut",
      }),
    );
    expect(field("Catatan")).toHaveFocus();
    await userEvent.click(within(keyboard()).getByRole("button", { name: "Isian sebelumnya" }));
    expect(field("Harga")).toHaveFocus();
    await userEvent.click(field("Catatan"));
    expect(cell("enter")).toHaveTextContent("Selesai");
    tap("enter");
    await waitFor(() => expect(closed()).toBe(true));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("submits a form with one field, and a search", async () => {
    const onSubmit = vi.fn((e: FormEvent) => e.preventDefault());
    show(
      <>
        <form onSubmit={onSubmit}>
          <Field />
          <button type="submit">Simpan</button>
        </form>
        <form onSubmit={onSubmit}>
          <Field label="Cari toko" />
        </form>
      </>,
    );
    await userEvent.click(field());
    tap("enter");
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    await userEvent.click(field("Cari toko"));
    expect(cell("enter")).toHaveTextContent("Cari");
    tap("enter");
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2));
  });

  it("never saves the bigger form around a search box", async () => {
    const onSubmit = vi.fn((e: FormEvent) => e.preventDefault());
    show(
      <form onSubmit={onSubmit}>
        <Field />
        <Field label="Cari alamat" />
        <button type="submit">Simpan</button>
      </form>,
    );
    await userEvent.click(field("Cari alamat"));
    expect(cell("enter")).toHaveTextContent("Cari");
    tap("enter");
    await waitFor(() => expect(closed()).toBe(true));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("lets the field's own Enter handler decide", async () => {
    const onAdd = vi.fn();
    show(
      <>
        <Field
          onKeyDown={(e) => {
            if (e.key !== "Enter") return;
            e.preventDefault();
            onAdd(e.currentTarget.value);
          }}
        />
        <Field label="Catatan" />
      </>,
    );
    await userEvent.click(field());
    word("navy");
    tap("enter");
    await new Promise((r) => setTimeout(r, 5));
    expect(onAdd).toHaveBeenCalledExactlyOnceWith("Navy");
    expect(field()).toHaveFocus();
  });

  it("closes with Tutup", async () => {
    show(<Field />);
    await userEvent.click(field());
    await userEvent.click(within(keyboard()).getByRole("button", { name: "Tutup" }));
    expect(closed()).toBe(true);
    expect(field()).not.toHaveFocus();
  });
});

describe("around the keyboard", () => {
  it("hands the field to the phone's keyboard without telling the page", async () => {
    const onFocus = vi.fn();
    const onBlur = vi.fn();
    show(<Field start="kain" onFocus={onFocus} onBlur={onBlur} />);
    await userEvent.click(field());
    onFocus.mockClear();
    await userEvent.click(within(keyboard()).getByRole("button", { name: "Pakai keyboard HP" }));
    expect(closed()).toBe(true);
    expect(field()).toHaveFocus();
    expect(field()).not.toHaveAttribute("inputmode");
    expect(onFocus).not.toHaveBeenCalled();
    expect(onBlur).not.toHaveBeenCalled();
    await userEvent.click(field());
    expect(closed()).toBe(true);
    const away = vi.spyOn(document, "hasFocus").mockReturnValue(false);
    fireEvent.focusOut(field());
    away.mockReturnValue(true);
    fireEvent.focusIn(field());
    expect(closed()).toBe(true);
    await userEvent.click(document.body);
    await userEvent.click(field());
    expect(keyboard()).toBeInTheDocument();
  });

  it("keeps the phone's keyboard closed while another app is in front", async () => {
    show(<Field label="No HP" inputMode="tel" />);
    await userEvent.click(field("No HP"));
    // The page loses the focus, the field stays its active element.
    fireEvent.focusOut(field("No HP"));
    expect(field("No HP")).toHaveFocus();
    expect(field("No HP")).toHaveAttribute("inputmode", "none");
    fireEvent.focusIn(field("No HP"));
    expect(screen.getByRole("group", { name: "Keyboard angka" })).toBeInTheDocument();
  });

  it("steps aside for an attached keyboard until the field is tapped again", async () => {
    show(<Field />);
    await userEvent.click(field());
    await userEvent.keyboard("a");
    expect(field()).toHaveValue("a");
    expect(closed()).toBe(true);
    await userEvent.click(field());
    expect(keyboard()).toBeInTheDocument();
  });

  it("offers the choices of a datalist and fills the one tapped", async () => {
    show(
      <>
        <Field label="Kode" list="kode" />
        <datalist id="kode">
          <option value="D-137-ZUR" />
          <option value="D-140-OSK" />
        </datalist>
      </>,
      { capitalInputs: true },
    );
    await userEvent.click(field("Kode"));
    word("13");
    expect(within(keyboard()).queryByRole("button", { name: "D-140-OSK" })).toBeNull();
    await pause();
    await userEvent.click(within(keyboard()).getByRole("button", { name: "D-137-ZUR" }));
    expect(field("Kode")).toHaveValue("D-137-ZUR");
  });

  function Offered({ picks, ...rest }: { picks: (string | FieldPick)[]; label?: string }) {
    const [value, setValue] = useState("");
    const ref = useFieldPicks(picks);
    return (
      <input
        ref={ref}
        type="text"
        aria-label={rest.label ?? "Nama"}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
    );
  }
  const pick = (name: string) => within(keyboard()).getByRole("button", { name });

  it("offers what the page suggests, with the keys in their usual place", async () => {
    const onSubmit = vi.fn((e: FormEvent) => e.preventDefault());
    const { container } = show(
      <form onSubmit={onSubmit}>
        <Offered picks={["JNE", "J&T"]} />
        <button type="submit">Simpan</button>
      </form>,
    );
    await userEvent.click(field());
    expect(container.ownerDocument.querySelectorAll(".aurum-text-keyboard__row")).toHaveLength(5);
    await userEvent.click(pick("JNE"));
    expect(field()).toHaveValue("JNE");
    expect(field()).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("lets a choice fill more than the field, and closes after one in a search box", async () => {
    const onPick = vi.fn();
    show(
      <>
        <Offered picks={[{ label: "IBU SARI", note: "7890", onPick }]} />
        <Offered label="Cari kode" picks={["D-137-ZUR"]} />
      </>,
    );
    await userEvent.click(field());
    await userEvent.click(pick("IBU SARI 7890"));
    expect(onPick).toHaveBeenCalledOnce();
    expect(field()).toHaveValue("");
    await userEvent.click(field("Cari kode"));
    await userEvent.click(pick("D-137-ZUR"));
    expect(field("Cari kode")).toHaveValue("D-137-ZUR");
    expect(closed()).toBe(true);
  });

  it("ignores a choice that is touched while typing fast", async () => {
    show(<Offered picks={["JNE"]} />);
    await userEvent.click(field());
    word("ab");
    fireEvent.pointerDown(pick("JNE"));
    await pause();
    fireEvent.click(pick("JNE"));
    expect(field()).toHaveValue("Ab");
    fireEvent.pointerDown(pick("JNE"));
    fireEvent.click(pick("JNE"));
    expect(field()).toHaveValue("JNE");
  });

  it("follows the page when its suggestions change", async () => {
    const ui = (picks: string[]) => (
      <>
        <Offered picks={picks} />
        <TextKeyboardHost />
      </>
    );
    const { rerender } = render(ui([]));
    await userEvent.click(field());
    expect(within(keyboard()).queryByRole("button", { name: "NAVY" })).toBeNull();
    expect(pick("Isian berikutnya")).toBeInTheDocument();
    rerender(ui(["NAVY"]));
    expect(pick("NAVY")).toBeInTheDocument();
    expect(within(keyboard()).queryByRole("button", { name: "Isian berikutnya" })).toBeNull();
  });

  it("sits inside an open dialog and its taps don't reach the page", async () => {
    const onPage = vi.fn();
    document.addEventListener("mousedown", onPage);
    show(
      <Modal open title="Tambah toko" onClose={() => {}}>
        <Field />
      </Modal>,
    );
    await userEvent.click(field());
    onPage.mockClear();
    expect(screen.getByRole("dialog")).toContainElement(keyboard());
    await userEvent.click(cell("a"));
    expect(onPage).not.toHaveBeenCalled();
    expect(field()).toHaveValue("A");
    document.removeEventListener("mousedown", onPage);
  });
});
