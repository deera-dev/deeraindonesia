import { AppShell } from "@deera/shared/components/aurum";
import type { ReactNode } from "react";
import FinanceBottomNav from "./FinanceBottomNav";
import FinanceSidebar from "./FinanceSidebar";

export default function FinanceShell({ children }: { children: ReactNode }) {
  return (
    <AppShell sidebar={<FinanceSidebar />} bottomNav={<FinanceBottomNav />}>
      {children}
    </AppShell>
  );
}
