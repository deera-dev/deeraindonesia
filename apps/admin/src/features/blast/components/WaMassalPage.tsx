import { PageHeader } from "@deera/shared/components/aurum";
import { ISTILAH_ADMIN } from "@deera/shared/lib/istilah";
import AdminBottomNav from "../../../shared/components/AdminBottomNav";
import AdminSidebar from "../../../shared/components/AdminSidebar";
import BlastPanel from "./BlastPanel";

export default function WaMassalPage() {
  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-24 md:pb-6 md:pl-64">
      <PageHeader
        title={ISTILAH_ADMIN.blast}
        description="Kirim pesan WhatsApp ke banyak toko atau pelanggan, satu per satu dari HP."
      />
      <BlastPanel />
      <AdminSidebar />
      <AdminBottomNav />
    </main>
  );
}
