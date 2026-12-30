import { PageHeader } from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import type { ReactNode } from "react";
import ProfileMenu from "./ProfileMenu";

interface FinanceLayoutProps {
  children: ReactNode;
  title: string;
  subtitle?: string;
  headerAction?: ReactNode;
  onBack?: () => void;
}

/** Keeps the button to scroll up off the main button in a page's bottom bar. */
const ABOVE_BAR =
  "peer-has-[[data-bar-page=true]]:!bottom-[calc(var(--aurum-kb-h,var(--aurum-nav-h,0px))+5.5rem)] lg:peer-has-[[data-bar-page=true]]:!bottom-[calc(var(--aurum-kb-h,0px)+7rem)]";

export default function FinanceLayout({
  children,
  title,
  subtitle,
  headerAction,
  onBack,
}: FinanceLayoutProps) {
  return (
    <>
      <PageHeader
        title={title}
        description={subtitle}
        onBack={onBack}
        action={headerAction}
        menu={<ProfileMenu />}
      />
      <div className="peer px-3 py-4 md:px-8 md:py-6 xl:px-10 2xl:px-12">{children}</div>
      <BackToTop className={`right-4 ${ABOVE_BAR}`} />
    </>
  );
}
