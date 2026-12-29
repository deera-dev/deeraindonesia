import { Button, PageHeader } from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { Plus } from "lucide-react";
import { useState } from "react";
import GroupChips from "../../../shared/components/GroupChips";
import PengirimanTab from "./PengirimanTab";

export default function PengirimanPage() {
  const [creating, setCreating] = useState(false);
  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <header className="sticky top-0 z-30 bg-aurum-bg">
        <PageHeader
          title="Kirim ke Ekspedisi"
          action={
            <Button aria-label="Pengiriman baru" onClick={() => setCreating(true)}>
              <Plus size={18} aria-hidden />
              Baru
            </Button>
          }
        />
        <GroupChips />
      </header>
      <PengirimanTab creating={creating} onCreating={setCreating} />
      <BackToTop />
    </main>
  );
}
