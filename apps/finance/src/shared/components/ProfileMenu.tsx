import { AppVersionInfo, Button, Modal } from "@deera/shared/components/aurum";
import { displayName, signOut, useAuth } from "@deera/shared/features/auth/hooks";
import { useTheme } from "@deera/shared/features/theme/hooks";
import { toast } from "@deera/shared/features/toast/hooks";
import { useNavigate } from "@tanstack/react-router";
import { CircleUserRound } from "lucide-react";
import { useState } from "react";
import { errorText } from "../lib/errors";

export default function ProfileMenu() {
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();

  async function handleSignOut() {
    setLeaving(true);
    try {
      await signOut();
      setOpen(false);
      navigate({ to: "/login" });
    } catch (err) {
      toast.error(errorText("Belum bisa keluar.", err));
    } finally {
      setLeaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Akun"
        className="w-11 h-11 -mr-2 flex items-center justify-center rounded-full text-aurum-text-muted hover:bg-aurum-surface-raised hover:text-aurum-text"
      >
        <CircleUserRound size={24} strokeWidth={1.8} aria-hidden="true" />
      </button>
      <Modal open={open} title="Akun" onClose={() => setOpen(false)}>
        <div className="space-y-3">
          <p className="font-body text-sm text-aurum-text-muted">
            Masuk sebagai <span className="text-aurum-text font-semibold">{displayName(user)}</span>
          </p>
          <Button variant="outline" className="w-full" onClick={toggleTheme}>
            {isDark ? "Pakai Mode Terang" : "Pakai Mode Gelap"}
          </Button>
          <Button
            variant="outline"
            className="w-full"
            onClick={() => {
              setOpen(false);
              navigate({ to: "/pengaturan" });
            }}
          >
            Pengaturan Tarif
          </Button>
          <Button variant="danger" className="w-full" onClick={handleSignOut} loading={leaving}>
            Keluar
          </Button>
          <AppVersionInfo app="finance" />
        </div>
      </Modal>
    </>
  );
}
