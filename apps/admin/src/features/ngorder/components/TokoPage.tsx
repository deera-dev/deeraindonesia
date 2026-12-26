import { PageHeader, Tabs } from "@deera/shared/components/aurum";
import { ISTILAH_ADMIN } from "@deera/shared/lib/istilah";
import { useSearch } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import AdminBottomNav from "../../../shared/components/AdminBottomNav";
import AdminSidebar from "../../../shared/components/AdminSidebar";
import { BlastPanel } from "../../blast";
import { JadwalTab } from "../../ngorder-jadwal";
import { distinctDaerahList, useTokoListQuery } from "../hooks";
import PetaTab from "./PetaTab";

type Tab = "peta" | "jadwal" | "blast";

const TABS: { value: Tab; label: string }[] = [
  { value: "peta", label: "Peta" },
  { value: "jadwal", label: "Jadwal" },
  { value: "blast", label: ISTILAH_ADMIN.blast },
];

function tabFromSearch(value: unknown): Tab {
  return value === "jadwal" || value === "blast" ? value : "peta";
}

export default function TokoPage() {
  const { data: list = [] } = useTokoListQuery();
  const routeSearch: { tab?: unknown } = useSearch({ strict: false });
  const [tab, setTab] = useState<Tab>(tabFromSearch(routeSearch.tab));
  const [petaMounted, setPetaMounted] = useState(tab === "peta");
  useEffect(() => {
    if (tab === "peta") setPetaMounted(true);
  }, [tab]);

  const daerahOptions = useMemo(() => distinctDaerahList(list), [list]);

  return (
    <div
      className={`bg-aurum-bg text-aurum-text md:pl-64 ${
        tab === "peta"
          ? "h-[100dvh] flex flex-col overflow-hidden pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0"
          : "min-h-screen pb-24 md:pb-6"
      }`}
    >
      <PageHeader
        title="Ngorder"
        description="Cari toko di peta, atur jadwal kunjungan tim, dan kirim WA massal."
      />
      <Tabs<Tab> label="Bagian Ngorder" tabs={TABS} value={tab} onChange={setTab} />

      {petaMounted && (
        <div
          data-testid="peta-area"
          className={tab === "peta" ? "relative flex-1 min-h-0" : "hidden"}
        >
          <PetaTab tokoList={list} />
        </div>
      )}

      {tab === "blast" && <BlastPanel />}

      {tab === "jadwal" && <JadwalTab tokoList={list} daerahOptions={daerahOptions} />}

      <AdminSidebar />
      <AdminBottomNav />
    </div>
  );
}
