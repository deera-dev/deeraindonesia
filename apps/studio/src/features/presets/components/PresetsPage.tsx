import { type TabItem, Tabs } from "@deera/shared/components/aurum";
import { useState } from "react";
import { AppShell } from "../../../shared/components/AppShell";
import { AccessoryPresetsSection } from "./AccessoryPresetsSection";
import { BackgroundPresetsSection } from "./BackgroundPresetsSection";
import { BrandPinPanel } from "./BrandPinPanel";

type GayaTab = "background" | "accessory" | "pin";

const TABS: TabItem<GayaTab>[] = [
  { value: "background", label: "Background" },
  { value: "accessory", label: "Aksesoris" },
  { value: "pin", label: "Pin Brand" },
];

export default function PresetsPage() {
  const [tab, setTab] = useState<GayaTab>("background");

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="font-display text-2xl text-aurum-text">Gaya</h1>
        <p className="mt-1 text-sm text-aurum-text-muted">
          Atur background, aksesoris, dan pin brand yang dipakai saat Generate. Gaya yang aktif
          dipakai bergantian supaya tidak sama terus dalam 24 jam terakhir.
        </p>
      </div>

      <div className="mb-6">
        <Tabs tabs={TABS} value={tab} onChange={setTab} label="Jenis gaya" />
      </div>

      {tab === "background" && <BackgroundPresetsSection />}
      {tab === "accessory" && <AccessoryPresetsSection />}
      {tab === "pin" && <BrandPinPanel />}
    </AppShell>
  );
}
