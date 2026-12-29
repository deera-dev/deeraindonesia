import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { Modal } from "./Modal";

describe("Modal", () => {
  it("open=false -> tidak render apa-apa", () => {
    const { container } = render(
      <Modal open={false} title="X" onClose={() => {}}>
        Isi
      </Modal>,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("open=true -> render title, children, footer", () => {
    render(
      <Modal open title="Hapus produk?" onClose={() => {}} footer={<button>Ya</button>}>
        Yakin mau hapus?
      </Modal>,
    );
    expect(screen.getByRole("dialog", { name: "Hapus produk?" })).toBeInTheDocument();
    expect(screen.getByText("Yakin mau hapus?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ya" })).toBeInTheDocument();
  });

  it("klik tombol tutup & scrim memanggil onClose", () => {
    const onClose = vi.fn();
    render(
      <Modal open title="X" onClose={onClose}>
        Isi
      </Modal>,
    );
    screen.getByRole("button", { name: "Tutup" }).click();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Escape memanggil onClose", () => {
    const onClose = vi.fn();
    render(
      <Modal open title="X" onClose={onClose}>
        Isi
      </Modal>,
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("Escape hanya menutup jendela paling atas", () => {
    const outer = vi.fn();
    const inner = vi.fn();
    render(
      <>
        <Modal open title="Luar" onClose={outer}>
          Isi luar
        </Modal>
        <Modal open title="Dalam" onClose={inner}>
          Isi dalam
        </Modal>
      </>,
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(inner).toHaveBeenCalledTimes(1);
    expect(outer).not.toHaveBeenCalled();
  });

  it("fokus masuk ke jendela saat dibuka dan kembali ke tombol asal saat ditutup", () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Buka
          </button>
          <Modal open={open} title="Jendela" onClose={() => setOpen(false)}>
            Isi
          </Modal>
        </>
      );
    }
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "Buka" });
    opener.focus();
    fireEvent.click(opener);
    expect(screen.getByRole("dialog", { name: "Jendela" })).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(opener).toHaveFocus();
  });

  it("Tab berputar di dalam jendela", () => {
    render(
      <Modal open title="X" onClose={() => {}} footer={<button type="button">Simpan</button>}>
        Isi
      </Modal>,
    );
    const tutup = screen.getByRole("button", { name: "Tutup" });
    const simpan = screen.getByRole("button", { name: "Simpan" });
    simpan.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(tutup).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(simpan).toHaveFocus();
  });

  it("tidak merebut fokus dari isian yang autoFocus", () => {
    render(
      <Modal open title="Cari" onClose={() => {}}>
        <input aria-label="Kata kunci" autoFocus />
      </Modal>,
    );
    expect(screen.getByRole("textbox", { name: "Kata kunci" })).toHaveFocus();
  });

  it("size default -> lebar biasa, size wide -> kelas lebar", () => {
    const { rerender } = render(
      <Modal open title="X" onClose={() => {}}>
        Isi
      </Modal>,
    );
    expect(screen.getByRole("dialog")).toHaveClass("aurum-modal");
    expect(screen.getByRole("dialog")).not.toHaveClass("aurum-modal--wide");
    rerender(
      <Modal open title="X" onClose={() => {}} size="wide">
        Isi
      </Modal>,
    );
    expect(screen.getByRole("dialog")).toHaveClass("aurum-modal", "aurum-modal--wide");
  });

  it("shows a photo frame and second line in the title bar", () => {
    render(
      <Modal
        open
        title="D-118-RTW"
        subtitle="Rp 125.000, sisa 24"
        photo={null}
        compact
        onClose={() => {}}
      >
        Isi
      </Modal>,
    );
    expect(screen.getByRole("dialog", { name: "D-118-RTW" })).toHaveClass("aurum-modal--compact");
    expect(screen.getByText("Rp 125.000, sisa 24")).toBeInTheDocument();
  });

  it("closes with the phone's back button only when asked", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <Modal open title="A" onClose={onClose}>
        Isi
      </Modal>,
    );
    window.dispatchEvent(new PopStateEvent("popstate"));
    expect(onClose).not.toHaveBeenCalled();
    rerender(
      <Modal open title="A" onClose={onClose} closeOnBack>
        Isi
      </Modal>,
    );
    window.history.replaceState(null, "");
    window.dispatchEvent(new PopStateEvent("popstate"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
