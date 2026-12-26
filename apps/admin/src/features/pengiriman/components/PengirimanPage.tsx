import { PageHeader } from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import AdminBottomNav from "../../../shared/components/AdminBottomNav";
import AdminSidebar from "../../../shared/components/AdminSidebar";
import GroupChips from "../../../shared/components/GroupChips";
import PengirimanTab from "./PengirimanTab";

export default function PengirimanPage() {
  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <header className="sticky top-0 z-30 bg-aurum-surface border-b border-aurum-border">
        <PageHeader title="Kirim ke Ekspedisi" />
        <GroupChips />
      </header>
      <PengirimanTab />
      <AdminSidebar />
      <AdminBottomNav />
      <BackToTop />
    </main>
  );
}
