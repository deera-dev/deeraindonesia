import { PageHeader } from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import GroupChips from "../../../shared/components/GroupChips";
import GlobalFilterBar from "./GlobalFilterBar";
import KotaTab from "./kota/KotaTab";

export default function AnalyticsPage() {
  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <header className="sticky top-0 z-30 bg-aurum-surface border-b-2 border-aurum-border shadow-sm">
        <PageHeader title="Dasbor" />
        <GroupChips />
        <GlobalFilterBar />
      </header>

      <div className="px-4 py-6 md:px-8 xl:px-10 2xl:px-12">
        <KotaTab />
      </div>

      <BackToTop />
    </main>
  );
}
