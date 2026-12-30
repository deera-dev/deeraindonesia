import { OverflowMenu, PageHeader } from "@deera/shared/components/aurum";
import BackToTop from "@deera/shared/components/BackToTop";
import { useState } from "react";
import GroupChips from "../../../shared/components/GroupChips";
import BepReport from "./BepReport";

export default function BepPage() {
  const [biayaOpen, setBiayaOpen] = useState(false);

  return (
    <main className="min-h-screen bg-aurum-bg text-aurum-text pb-20 md:pb-6 md:pl-64">
      <header className="sticky top-0 z-30 bg-aurum-bg">
        <PageHeader
          title="BEP"
          menu={
            <OverflowMenu
              items={[
                { key: "biaya", label: "Atur Biaya Pasar", onClick: () => setBiayaOpen(true) },
              ]}
            />
          }
        />
      </header>
      <GroupChips />
      <div className="max-w-3xl lg:max-w-none md:px-4 xl:px-6">
        <BepReport biayaOpen={biayaOpen} onBiayaOpenChange={setBiayaOpen} />
      </div>
      <BackToTop />
    </main>
  );
}
