import { useSearchDialog, useSearchTarget } from "@deera/shared/features/search/hooks";
import { useState } from "react";
import ProduksiLayout from "../../../shared/components/ProduksiLayout";
import CmtFullTab from "./CmtFullTab";
import CmtJahitTab from "./CmtJahitTab";

const TABS = [
  { key: "jahit", label: "CMT Jahit" },
  { key: "full", label: "CMT Full" },
];

export default function CmtPage() {
  const [tab, setTab] = useState("jahit");

  const { setTarget } = useSearchDialog();
  useSearchTarget("/produksi/vendor", (target) => {
    const nextTab = target.tab ?? "jahit";
    setTab(nextTab);
    if (target.open || target.create) {
      setTarget({ ...target, page: `/produksi/vendor#${nextTab}` });
    }
  });

  return (
    <ProduksiLayout headerAction={null}>
      <div className="flex border-b border-aurum-border mb-4">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`flex-1 py-2.5 text-center font-body text-xs transition border-b-2 ${
              tab === key
                ? "border-aurum-accent text-aurum-accent"
                : "border-transparent text-aurum-text-muted hover:text-aurum-text"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "jahit" ? <CmtJahitTab /> : <CmtFullTab />}
    </ProduksiLayout>
  );
}
