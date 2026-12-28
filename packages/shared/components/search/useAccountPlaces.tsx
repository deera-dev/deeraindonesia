import { useNavigate } from "@tanstack/react-router";
import { LogOut, Moon, Sun } from "lucide-react";
import { useMemo, useState } from "react";
import { signOut } from "../../features/auth/hooks";
import type { SearchPlace } from "../../features/search/hooks";
import { useTheme } from "../../features/theme/hooks";
import { ConfirmDialog } from "../aurum";

export function useAccountPlaces({
  logoutMessage,
  afterLogout,
}: {
  logoutMessage: string;
  afterLogout?: string;
}) {
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const [confirming, setConfirming] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const places = useMemo<SearchPlace[]>(
    () => [
      {
        id: "theme",
        title: isDark ? "Pakai mode terang" : "Pakai mode gelap",
        detail: "Ganti tampilan",
        words: "tema dark light mode warna layar malam siang gelap terang",
        Icon: isDark ? Sun : Moon,
        run: toggleTheme,
      },
      {
        id: "logout",
        title: "Keluar",
        detail: "Keluar dari akun ini",
        words: "logout log out sign ganti akun",
        Icon: LogOut,
        run: () => setConfirming(true),
      },
    ],
    [isDark, toggleTheme],
  );

  async function leave() {
    setLeaving(true);
    await signOut();
    setLeaving(false);
    setConfirming(false);
    if (afterLogout) navigate({ to: afterLogout, replace: true });
  }

  const dialog = (
    <ConfirmDialog
      open={confirming}
      title="Keluar dari akun?"
      message={logoutMessage}
      confirmLabel="Keluar"
      danger
      loading={leaving}
      onConfirm={leave}
      onCancel={() => setConfirming(false)}
    />
  );

  return { places, dialog };
}
