import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import DataStatus, { dataStatus } from "./DataStatus";

const base = {
  isOnline: true,
  syncing: false,
  syncError: null,
  failedCount: 0,
  lastSyncAt: null,
  onSync: vi.fn(),
};

describe("dataStatus", () => {
  it("is Tersimpan when everything reached the server", () => {
    expect(dataStatus(base)).toEqual({ label: "Tersimpan", tone: "success" });
  });

  it("counts sales that were not sent yet", () => {
    expect(dataStatus({ ...base, failedCount: 3 })).toEqual({
      label: "3 belum terkirim",
      tone: "warning",
    });
  });

  it("shows Gagal kirim when the last send failed", () => {
    expect(dataStatus({ ...base, syncError: "Failed to fetch" }).label).toBe("Gagal kirim");
  });

  it("says there is no internet first", () => {
    expect(dataStatus({ ...base, isOnline: false, syncError: "x", failedCount: 2 })).toEqual({
      label: "Tidak ada internet",
      tone: "warning",
    });
  });
});

describe("DataStatus", () => {
  it("opens the detail and sends again", () => {
    const onSync = vi.fn();
    render(<DataStatus sync={{ ...base, failedCount: 2, onSync }} />);
    fireEvent.click(screen.getByRole("button", { name: /2 belum terkirim/ }));
    expect(screen.getByText(/Ketuk Kirim ulang/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Kirim ulang" }));
    expect(onSync).toHaveBeenCalled();
  });

  it("shows a plain hint instead of the raw error", () => {
    render(<DataStatus sync={{ ...base, syncError: "Failed to fetch" }} />);
    fireEvent.click(screen.getByRole("button", { name: /Gagal kirim/ }));
    expect(screen.getByText(/Periksa internet lalu coba lagi/)).toBeInTheDocument();
    expect(screen.queryByText("Failed to fetch")).not.toBeInTheDocument();
  });

  it("cannot send again without internet", () => {
    render(<DataStatus sync={{ ...base, isOnline: false }} />);
    fireEvent.click(screen.getByRole("button", { name: /Tidak ada internet/ }));
    expect(screen.getByRole("button", { name: "Kirim ulang" })).toBeDisabled();
  });

  it("is only a dot when all is well, and still opens the detail", () => {
    render(<DataStatus sync={base} />);
    const dot = screen.getByRole("button", { name: "Status data: Tersimpan" });
    expect(dot).toHaveTextContent("");
    fireEvent.click(dot);
    expect(screen.getByText(/Semua transaksi sudah sampai/)).toBeInTheDocument();
  });

  it("uses words when something is wrong", () => {
    render(<DataStatus sync={{ ...base, isOnline: false }} />);
    expect(screen.getByRole("button")).toHaveTextContent("Tidak ada internet");
  });

  it("shows Mengirim while sending", () => {
    render(<DataStatus sync={{ ...base, syncing: true }} />);
    expect(screen.getByRole("button", { name: /Mengirim/ })).toBeInTheDocument();
  });
});
