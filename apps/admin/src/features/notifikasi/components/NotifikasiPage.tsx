import { EmptyState, ErrorState, PageHeader } from "@deera/shared/components/aurum";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { useMarkNotificationRead, useMarkNotificationsSeen, useNotifications } from "../hooks";
import type { NotificationRow } from "../schema";
import { fmtRelative } from "../utils";

export default function NotifikasiPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const { notifications, unreadCount, loading, error } = useNotifications();
  const { markSeen, marking } = useMarkNotificationsSeen();
  const markRead = useMarkNotificationRead();

  function open(n: NotificationRow) {
    if (n.is_unread) markRead(n.id);
    navigate({ href: n.url || "/" });
  }

  return (
    <div className="min-h-screen bg-aurum-bg md:pl-64 pb-24 md:pb-8">
      <div className="sticky top-0 z-20">
        <PageHeader
          title="Notifikasi"
          count={unreadCount}
          onBack={() => router.history.back()}
          action={
            <button
              type="button"
              onClick={markSeen}
              disabled={marking || unreadCount === 0}
              className="min-h-11 whitespace-nowrap text-sm font-body px-3 border border-aurum-border text-aurum-text hover:border-aurum-accent disabled:opacity-40"
            >
              Tandai dibaca
            </button>
          }
        />
      </div>

      <div className="px-4 py-4 md:px-8 max-w-3xl mx-auto space-y-2 lg:max-w-none">
        {loading && (
          <p className="text-center text-sm text-aurum-text-muted py-16">Memuat notifikasi...</p>
        )}
        {error && <ErrorState message={friendlyError("memuat notifikasi", error)} />}
        {!loading && !error && notifications.length === 0 && (
          <EmptyState message="Belum ada notifikasi." />
        )}
        {notifications.length > 0 && (
          <div className="space-y-2 lg:space-y-0 lg:grid lg:items-start lg:gap-3 lg:grid-cols-[repeat(auto-fill,minmax(340px,1fr))]">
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
                {n.body && (
                  <p className="text-xs text-aurum-text mt-1 whitespace-pre-line">{n.body}</p>
                )}
                <p className="text-[11px] text-aurum-text-muted mt-2">
                  Buka {n.section ? n.section.split("›").pop()?.trim() : "halaman"} ›
                </p>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
