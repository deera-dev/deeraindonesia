import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import type { CmtVendor } from "../schema";
import VendorInput from "./VendorInput";

const VENDORS: CmtVendor[] = [
  { nama: "Bu Ani", lokasi: null, upahTerakhir: null },
  { nama: "Pak Ebot", lokasi: "Cideng", upahTerakhir: 27000 },
];

function Harness({
  vendors = VENDORS,
  recent,
  start = "",
  withLokasi = true,
  onNama = vi.fn(),
  onLokasi = vi.fn(),
  onMatch = vi.fn(),
}: {
  vendors?: CmtVendor[];
  recent?: string[];
  start?: string;
  withLokasi?: boolean;
  onNama?: (v: string) => void;
  onLokasi?: (v: string) => void;
  onMatch?: (v: CmtVendor | null) => void;
}) {
  const [nama, setNama] = useState(start);
  const [lokasi, setLokasi] = useState("");
  return (
    <VendorInput
      vendors={vendors}
      recent={recent}
      nama={nama}
      onNamaChange={(v) => {
        onNama(v);
        setNama(v);
      }}
      lokasi={lokasi}
      onLokasiChange={
        withLokasi
          ? (v) => {
              onLokasi(v);
              setLokasi(v);
            }
          : undefined
      }
      onVendorMatch={onMatch}
    />
  );
}

const chips = () =>
  [...screen.getByRole("group", { name: "Vendor" }).querySelectorAll("button")].map(
    (b) => b.textContent,
  );
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("VendorInput", () => {
  it("shows the vendors as chips, last used first", () => {
    render(<Harness recent={["pak ebot"]} />);
    expect(chips()).toEqual(["Pak Ebot", "Bu Ani"]);
  });

  it("one tap picks a vendor, fills the place and passes the vendor on; a second one clears", () => {
    const props = { onNama: vi.fn(), onLokasi: vi.fn(), onMatch: vi.fn() };
    render(<Harness {...props} />);
    press("Pak Ebot");
    expect(props.onNama).toHaveBeenCalledWith("Pak Ebot");
    expect(props.onLokasi).toHaveBeenCalledWith("Cideng");
    expect(props.onMatch).toHaveBeenCalledWith(VENDORS[1]);
    expect(screen.getByLabelText(/^Lokasi vendor/)).toHaveValue("Cideng");
    press("Pak Ebot");
    expect(props.onNama).toHaveBeenLastCalledWith("");
    expect(props.onMatch).toHaveBeenLastCalledWith(null);
  });

  it("a new vendor is typed behind Vendor lain and leaves the place alone", () => {
    const onLokasi = vi.fn();
    render(<Harness onLokasi={onLokasi} />);
    press("Vendor lain");
    fireEvent.change(screen.getByLabelText("Nama vendor"), { target: { value: "Mang Udin" } });
    expect(onLokasi).not.toHaveBeenCalled();
    expect(screen.getByText("Vendor baru, otomatis kesimpan.")).toBeInTheDocument();
  });

  it("a typed name that exists counts as that vendor, whatever the capitals", () => {
    render(<Harness start="pak ebot" />);
    expect(screen.getByRole("button", { name: "Pak Ebot" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.queryByText(/Vendor baru/)).toBeNull();
  });

  it("hides the rest of a long list until asked, but never the chosen one", () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ ...VENDORS[0], nama: `V${i}` }));
    const { unmount } = render(<Harness vendors={many as CmtVendor[]} />);
    expect(chips()).toHaveLength(6);
    press("Vendor lain");
    expect(chips()).toHaveLength(9);
    unmount();
    render(<Harness vendors={many as CmtVendor[]} start="V8" />);
    expect(screen.getByRole("button", { name: "V8" })).toBeInTheDocument();
  });

  it("asks for the place only where it is kept", () => {
    render(<Harness withLokasi={false} start="Bu Ani" />);
    expect(screen.queryByLabelText(/^Lokasi vendor/)).toBeNull();
  });

  it("without any vendor the name field is there at once", () => {
    render(<Harness vendors={[]} />);
    expect(screen.getByLabelText("Nama vendor")).toBeInTheDocument();
  });
});
