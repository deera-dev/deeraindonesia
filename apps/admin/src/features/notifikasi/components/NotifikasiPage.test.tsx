import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it, vi } from "vitest";

const navigate = vi.fn();
const markSeen = vi.fn();
const markRead = vi.fn();
const back = vi.fn();
vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigate,
  useRouter: () => ({ history: { back } }),
}));
vi.mock("../hooks", () => ({
  useNotifications: () => ({
    loading: false,
    error: null,
    unreadCount: 1,
    notifications: [
      {
        id: "1",
        section: "Transfer Stok",
        title: "📦 Transfer",
        body: "isi",
        url: "/transfer",
        created_at: new Date().toISOString(),
        is_unread: true,
      },
      {
        id: "2",
        title: "Lama",
        body: null,
        url: "/history",
        created_at: new Date().toISOString(),
        is_unread: false,
      },
    ],
  }),
  useMarkNotificationsSeen: () => ({ markSeen, marking: false }),
  useMarkNotificationRead: () => markRead,
}));
vi.mock("../../../shared/components/AdminBottomNav", () => ({ default: () => null }));
vi.mock("../../../shared/components/AdminSidebar", () => ({ default: () => null }));

import NotifikasiPage from "./NotifikasiPage";

describe("NotifikasiPage", () => {
  it("menampilkan daftar & jumlah baru", () => {
    render(<NotifikasiPage />);
    expect(screen.getAllByTestId("notif-item")).toHaveLength(2);
    expect(screen.getByRole("heading", { name: "Notifikasi" }).parentElement).toHaveTextContent(
      "1",
    );
  });
  it("menampilkan halaman asal notifikasi", () => {
    render(<NotifikasiPage />);
    expect(screen.getByTestId("notif-section")).toHaveTextContent("Transfer Stok");
    expect(screen.getByText("Buka Transfer Stok ›")).toBeInTheDocument();
  });
  it("klik item navigasi ke tujuan", () => {
    render(<NotifikasiPage />);
    fireEvent.click(screen.getByText("📦 Transfer"));
    expect(navigate).toHaveBeenCalledWith({ href: "/transfer" });
    expect(markRead).toHaveBeenCalledWith("1");
  });
  it("tandai semua dibaca", () => {
    render(<NotifikasiPage />);
    fireEvent.click(screen.getByText("Tandai semua dibaca"));
    expect(markSeen).toHaveBeenCalled();
  });
});

describe("NotifikasiPage kembali", () => {
  it("tombol Kembali kembali ke halaman sebelumnya", () => {
    render(<NotifikasiPage />);
    fireEvent.click(screen.getByRole("button", { name: "Kembali" }));
    expect(back).toHaveBeenCalled();
  });
});
