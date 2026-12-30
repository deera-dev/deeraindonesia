import { type ChipItem, OneLineChips } from "@deera/shared/components/aurum";
import { useState } from "react";
import { AccessoryPresetsSection } from "./AccessoryPresetsSection";
import { BackgroundPresetsSection } from "./BackgroundPresetsSection";
import { BrandPinPanel } from "./BrandPinPanel";

type GayaTab = "background" | "accessory" | "pin";

const TABS: ChipItem<GayaTab>[] = [
  { value: "background", label: "Background" },
  { value: "accessory", label: "Aksesoris" },
  { value: "pin", label: "Pin Brand" },
];

export default function PresetsPage() {
  const [tab, setTab] = useState<GayaTab>("background");

  return (
    <>
      <div className="lg:mb-4 lg:flex lg:items-center lg:gap-6">
        <div className="mb-4 lg:mb-0">
          <h1 className="font-display text-[26px] leading-tight text-aurum-text">Gaya</h1>
        </div>

        <div className="mb-4 lg:mb-0 lg:min-w-0 lg:flex-1">
          <OneLineChips
            mode="radio"
            items={TABS}
            value={tab}
            onChange={setTab}
            label="Jenis gaya"
          />
        </div>
      </div>

      {tab === "background" && <BackgroundPresetsSection />}
      {tab === "accessory" && <AccessoryPresetsSection />}
      {tab === "pin" && <BrandPinPanel />}
    </>
  );
}
