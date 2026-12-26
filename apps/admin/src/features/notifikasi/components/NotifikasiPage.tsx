import { useNavigate } from "@tanstack/react-router";
import AdminBottomNav from "../../../shared/components/AdminBottomNav";
import AdminSidebar from "../../../shared/components/AdminSidebar";
import { useMarkNotificationRead, useMarkNotificationsSeen, useNotifications } from "../hooks";
import type { NotificationRow } from "../schema";
import { fmtRelative } from "../utils";

export default function NotifikasiPage() {
  const navigate = useNavigate();
  const { notifications, unreadCount, loading, error } = useNotifications();
  const { markSeen, marking } = useMarkNotificationsSeen();
  const markRead = useMarkNotificationRead();

  function open(n: NotificationRow) {
    if (n.is_unread) markRead(n.id);
    navigate({ href: n.url || "/" });
  }

  return (
    <div className="min-h-screen bg-aurum-bg md:pl-64 pb-24 md:pb-8">
      <AdminSidebar />
      <header className="sticky top-0 z-20 bg-aurum-surface border-b-2 border-aurum-border px-4 py-3 md:px-8 flex items-center gap-3">
        <h1 className="font-headline text-aurum-accent text-xl">Notifikasi</h1>
        {unreadCount > 0 && (
          <span className="text-xs font-editorial px-2 py-0.5 rounded-full bg-aurum-accent text-aurum-on-accent">
            {unreadCount} baru
          </span>
        )}
        <button
          type="button"
          onClick={markSeen}
          disabled={marking || unreadCount === 0}
          className="ml-auto text-xs font-editorial px-3 py-1.5 border border-aurum-border text-aurum-text hover:border-aurum-accent disabled:opacity-40"
        >
          Tandai semua dibaca
        </button>
      </header>

      <div className="px-4 py-4 md:px-8 max-w-3xl mx-auto space-y-2">
        {loading && (
          <p className="text-center text-sm text-aurum-text-muted py-16">Memuat notifikasi...</p>
        )}
        {error && <p className="text-center text-sm text-red-500 py-8">{error.message}</p>}
        {!loading && !error && notifications.length === 0 && (
          <p className="text-center text-sm text-aurum-text-muted py-16">Belum ada notifikasi</p>
        )}
        {notifications.map((n) => (
          <button
            key={n.id}
            type="button"
            data-testid="notif-item"
            onClick={() => open(n)}
            className={`w-full text-left bg-aurum-surface border-2 px-4 py-3 transition hover:border-aurum-accent ${
              n.is_unread ? "border-aurum-accent" : "border-aurum-border"
            }`}
          >
            {n.section && (
              <p
                className="text-[10px] font-editorial tracking-[0.12em] uppercase text-aurum-accent mb-1"
                data-testid="notif-section"
              >
                {n.section}
              </p>
            )}
            <div className="flex items-start gap-2">
              <p className="font-editorial text-sm text-aurum-text font-semibold flex-1">
                {n.title}
              </p>
              {n.is_unread && (
                <span
                  className="mt-1 w-2 h-2 rounded-full bg-aurum-accent flex-shrink-0"
                  aria-label="Belum dibaca"
                />
              )}
              <span className="text-[11px] text-aurum-text-muted flex-shrink-0">
                {fmtRelative(n.created_at)}
              </span>
            </div>
            {n.body && <p className="text-xs text-aurum-text mt-1 whitespace-pre-line">{n.body}</p>}
            <p className="text-[11px] text-aurum-text-muted mt-2">
              Buka {n.section ? n.section.split("›").pop()?.trim() : "halaman"} ›
            </p>
          </button>
        ))}
      </div>
      <AdminBottomNav />
    </div>
  );
}
