import { AppShell, PageHeader } from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import type { ReactNode } from "react";
import FinanceBottomNav from "./FinanceBottomNav";
import FinanceSidebar from "./FinanceSidebar";
import ProfileMenu from "./ProfileMenu";

interface FinanceLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
  headerAction?: ReactNode;
  onBack?: () => void;
}

export default function FinanceLayout({
  children,
  title,
  subtitle,
  headerAction,
  onBack,
}: FinanceLayoutProps) {
  return (
    <AppShell sidebar={<FinanceSidebar />} bottomNav={<FinanceBottomNav />}>
      <PageHeader
        title={title}
        description={subtitle}
        onBack={onBack}
        action={headerAction}
        menu={<ProfileMenu />}
      />
      <div className="px-3 py-4 md:px-8 md:py-6 xl:px-10 2xl:px-12">{children}</div>
      <BackToTop />
    </AppShell>
  );
}
