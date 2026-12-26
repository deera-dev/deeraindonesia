import { PageHeader } from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import AdminBottomNav from "../../../shared/components/AdminBottomNav";
import AdminSidebar from "../../../shared/components/AdminSidebar";
import BepReport from "./BepReport";

export default function BepPage() {
  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <header className="sticky top-0 z-30 bg-aurum-surface border-b-2 border-aurum-border shadow-sm">
        <PageHeader
          title="BEP"
          description="Berapa pcs harus terjual supaya ongkos pasar tertutup, dan saldo untung pasar sejauh ini."
        />
      </header>
      <div className="max-w-3xl md:px-4 xl:px-6">
        <BepReport />
      </div>
      <BackToTop />
      <AdminSidebar />
      <AdminBottomNav />
    </main>
  );
}
