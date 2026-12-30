import { useAuth } from "@deera/shared/features/auth/hooks";
import { useSearchDialog } from "@deera/shared/features/search/hooks";
import { LOCATION_LABELS } from "@deera/shared/lib/marketDay";
import { supabase } from "@deera/shared/lib/supabase";
import { Link, useLocation } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useEffect, useState } from "react";

interface TransferNotif {
  created_by: string;
  created_by_name: string;
  status: string;
  from_location: string;
  to_location: string;
  items: Array<{ qty: number }>;
}

const LABELS: Record<string, string | undefined> = LOCATION_LABELS;

/** The first page and the product list. One notice serves both, so moving between them keeps it. */
const SHOWN_ON = ["/", "/stok/produk"];

export default function TransferNotice() {
  const { pathname } = useLocation();
  return SHOWN_ON.includes(pathname) ? <Notice /> : null;
}

function Notice() {
  const { user } = useAuth();
  const { setTarget } = useSearchDialog();
  const [notif, setNotif] = useState<TransferNotif | null>(null);

  useEffect(() => {
    const channel = supabase
      .channel("admin-transfer-notif")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "transfers" },
        (payload: { new: TransferNotif }) => {
          const t = payload.new;
          if (t.status === "pending" && t.created_by !== user?.email) {
            setNotif(t);
            setTimeout(() => setNotif(null), 12000);
          }
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.email]);

  if (!notif) return null;
  const pcs = (notif.items ?? []).reduce((s, i) => s + i.qty, 0);
  return (
    <div
      role="status"
      className="fixed top-4 right-4 z-50 w-80 max-w-[calc(100vw-2rem)] p-4 rounded-[22px] bg-aurum-surface shadow-2xl font-body"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-base font-extrabold text-aurum-text">Transfer baru</p>
          <p className="truncate text-sm font-semibold text-aurum-text">{notif.created_by_name}</p>
          <p className="text-sm font-semibold text-aurum-text-muted">
            {LABELS[notif.from_location]} ke {LABELS[notif.to_location]}, {pcs} pcs
          </p>
        </div>
        <button
          type="button"
          aria-label="Tutup"
          onClick={() => setNotif(null)}
          className="-mr-2 -mt-2 w-11 h-11 shrink-0 flex items-center justify-center rounded-full text-aurum-text-muted hover:bg-aurum-surface-raised"
        >
          <X size={18} aria-hidden />
        </button>
      </div>
      <Link
        to="/stok/transfer"
        onClick={() => {
          setTarget({ page: "/stok/transfer", tab: "pending" });
          setNotif(null);
        }}
        className="aurum-btn aurum-btn--primary aurum-btn--md w-full mt-3"
      >
        Lihat Transfer
      </Link>
    </div>
  );
}
