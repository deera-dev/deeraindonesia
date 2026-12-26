import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  (globalThis.Notification as any) = Object.assign(function MockNotification() {}, {
    permission: "default",
    requestPermission: () => Promise.resolve("granted"),
  });
});

import NotificationGate from "./NotificationGate";

const savedNotification = globalThis.Notification;

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  globalThis.Notification = savedNotification;
});

describe("NotificationGate — granted", () => {
  beforeEach(() => {
    (globalThis.Notification as any) = Object.assign(function N() {}, {
      permission: "granted",
      requestPermission: vi.fn().mockResolvedValue("granted"),
    });
  });

  it("renders children directly when permission is granted", () => {
    render(
      <NotificationGate>
        <div data-testid="content">Content</div>
      </NotificationGate>,
    );
    expect(screen.getByTestId("content")).toBeInTheDocument();
  });
});

describe("NotificationGate — default (not yet asked)", () => {
  beforeEach(() => {
    (globalThis.Notification as any) = Object.assign(function N() {}, {
      permission: "default",
      requestPermission: vi.fn().mockResolvedValue("granted"),
    });
  });

  it("shows the Izinkan Notifikasi button", () => {
    render(
      <NotificationGate>
        <div />
      </NotificationGate>,
    );
    expect(screen.getByRole("button", { name: "Izinkan Notifikasi" })).toBeInTheDocument();
  });

  it("calls requestPermission on click", async () => {
    render(
      <NotificationGate>
        <div />
      </NotificationGate>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Izinkan Notifikasi" }));
    await waitFor(() => expect(globalThis.Notification.requestPermission).toHaveBeenCalled());
  });

  it("renders children after permission granted", async () => {
    render(
      <NotificationGate>
        <div data-testid="inner">Inner</div>
      </NotificationGate>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Izinkan Notifikasi" }));
    await waitFor(() => expect(screen.getByTestId("inner")).toBeInTheDocument());
  });
});

describe("NotificationGate — denied", () => {
  beforeEach(() => {
    (globalThis.Notification as any) = Object.assign(function N() {}, {
      permission: "denied",
      requestPermission: vi.fn().mockResolvedValue("denied"),
    });
  });

  it("shows the blocked screen with both ways to allow", () => {
    render(
      <NotificationGate>
        <div />
      </NotificationGate>,
    );
    expect(screen.getByText("Notifikasi masih ditolak")).toBeInTheDocument();
    expect(screen.getByText("Cara 1: lewat Pengaturan HP")).toBeInTheDocument();
    expect(screen.getByText("Cara 2: lewat Chrome")).toBeInTheDocument();
  });

  it("says it is still blocked after checking again", () => {
    render(
      <NotificationGate>
        <div />
      </NotificationGate>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Saya sudah mengizinkan, cek lagi" }));
    expect(screen.getByText(/Coba langkah di atas lagi/)).toBeInTheDocument();
  });

  it("opens POS once permission was granted in settings", () => {
    render(
      <NotificationGate>
        <div data-testid="inner" />
      </NotificationGate>,
    );
    (globalThis.Notification as any).permission = "granted";
    fireEvent.click(screen.getByRole("button", { name: "Saya sudah mengizinkan, cek lagi" }));
    expect(screen.getByTestId("inner")).toBeInTheDocument();
  });
});

describe("NotificationGate — browser does not support Notification", () => {
  it("renders children directly when Notification not supported", async () => {
    delete (globalThis as any).Notification;
    vi.resetModules();
    const { default: FreshGate } = await import("./NotificationGate");
    render(
      <FreshGate>
        <div data-testid="unsupported-content">OK</div>
      </FreshGate>,
    );
    expect(screen.getByTestId("unsupported-content")).toBeInTheDocument();
  });
});
