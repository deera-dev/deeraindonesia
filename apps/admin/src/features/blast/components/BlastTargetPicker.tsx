import { Tabs } from "@deera/shared/components/aurum";
import { ISTILAH_ADMIN } from "@deera/shared/lib/istilah";
import type { ComponentType } from "react";
import { useMemo, useState } from "react";
import { useCalonCustomerListQuery } from "../../calon-customer";
import CalonCustomerFormModal from "../../calon-customer/components/CalonCustomerFormModal";
import type { CalonCustomer } from "../../calon-customer/schema";
import TokoFormModalRaw from "../../ngorder/components/TokoFormModal";
import { distinctDaerahList, useTokoListQuery } from "../../ngorder/hooks";
import type { Toko } from "../../ngorder/schema";
import { usePelangganList } from "../../pelanggan";
import type { Pelanggan } from "../../pelanggan/schema";

const TokoFormModal = TokoFormModalRaw as unknown as ComponentType<{
  daerahOptions: string[];
  onClose: () => void;
  onSaved: (row: { id: string; nama: string; no_hp: string | null }) => void;
}>;

const SOURCE_EMPTY: Record<string, string> = {
  toko: "Belum ada toko Ngorder",
  pelanggan: "Tidak ada pelanggan cocok",
  calon: "Belum ada calon pelanggan",
};

export interface BlastTargetSelection {
  key: string;
  source: string;
  contactId: string;
  nama: string;
  noHp: string | null;
}

type TargetTab = "toko" | "pelanggan" | "calon";

export default function BlastTargetPicker({
  selected,
  onToggle,
  onSelectMany,
}: {
  selected: Map<string, BlastTargetSelection>;
  onToggle: (t: BlastTargetSelection) => void;
  onSelectMany: (list: BlastTargetSelection[]) => void;
}) {
  const [tab, setTab] = useState<TargetTab>("toko");
  const [addingToko, setAddingToko] = useState(false);
  const [belumSaja, setBelumSaja] = useState(false);
  const [search, setSearch] = useState("");
  const [addingCalon, setAddingCalon] = useState(false);

  const { pelanggan: pelangganList = [] } = usePelangganList();
  const { data: calonList = [] } = useCalonCustomerListQuery();
  const { data: tokoList = [] } = useTokoListQuery();
  const daerahOptions = useMemo(() => distinctDaerahList(tokoList), [tokoList]);

  const list: Array<Toko | Pelanggan | CalonCustomer> =
    tab === "toko" ? tokoList : tab === "pelanggan" ? pelangganList : calonList;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return list.filter((c) => {
      if (tab === "toko" && belumSaja && (c as Toko).status_approach === "sudah") return false;
      if (!q) return true;
      return (
        c.nama.toLowerCase().includes(q) ||
        (c.no_hp ?? "").toLowerCase().includes(q) ||
        (tab === "toko" && ((c as Toko).daerah ?? "").toLowerCase().includes(q))
      );
    });
  }, [list, search, tab, belumSaja]);

  function keyFor(c: Toko | Pelanggan | CalonCustomer) {
    return `${tab}:${c.id}`;
  }

  function selectAllVisible() {
    onSelectMany(
      filtered.map((c) => ({
        key: keyFor(c),
        source: tab,
        contactId: c.id,
        nama: c.nama,
        noHp: c.no_hp,
      })),
    );
  }

  const allVisibleSelected = filtered.length > 0 && filtered.every((c) => selected.has(keyFor(c)));

  return (
    <div className="flex flex-col h-full">
      <div className="flex-shrink-0">
        <Tabs
          label="Sumber penerima"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "toko", label: "Toko Ngorder" },
            { value: "pelanggan", label: "Pelanggan" },
            { value: "calon", label: ISTILAH_ADMIN.calonCustomer },
          ]}
        />
      </div>

      <div className="px-4 pt-3 pb-2 space-y-2 flex-shrink-0">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama atau no HP"
          className="w-full bg-aurum-bg border border-aurum-border px-3 py-2.5 text-sm text-aurum-text focus:outline-none focus:border-aurum-accent transition"
        />
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-aurum-text-muted font-body">
            {selected.size} penerima dipilih
          </p>
          <div className="flex gap-3">
            {tab === "toko" && (
              <button
                type="button"
                onClick={() => setBelumSaja((v) => !v)}
                aria-pressed={belumSaja}
                className={`text-xs font-body underline ${
                  belumSaja ? "text-aurum-accent font-bold" : "text-aurum-text-muted"
                }`}
              >
                Belum didatangi
              </button>
            )}
            {(tab === "toko" || tab === "calon") && (
              <button
                type="button"
                onClick={() => (tab === "toko" ? setAddingToko(true) : setAddingCalon(true))}
                className="text-xs font-body text-aurum-accent hover:text-aurum-accent underline"
              >
                + Tambah
              </button>
            )}
            <button
              type="button"
              onClick={selectAllVisible}
              disabled={allVisibleSelected}
              className="text-xs font-body text-aurum-accent hover:text-aurum-accent underline disabled:opacity-40 disabled:no-underline"
            >
              Pilih Semua
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-aurum-border">
        {filtered.length === 0 && (
          <p className="text-center text-sm text-aurum-text-muted py-12">{SOURCE_EMPTY[tab]}</p>
        )}
        {filtered.map((c) => {
          const k = keyFor(c);
          const isSelected = selected.has(k);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() =>
                onToggle({ key: k, source: tab, contactId: c.id, nama: c.nama, noHp: c.no_hp })
              }
              className={`w-full flex items-center gap-3 px-4 py-3 text-left transition ${
                isSelected ? "bg-aurum-accent/10" : "hover:bg-aurum-bg"
              }`}
            >
              <span
                className={`flex-shrink-0 w-5 h-5 border-2 flex items-center justify-center text-xs font-bold ${
                  isSelected
                    ? "bg-aurum-accent border-aurum-accent text-aurum-on-accent"
                    : "border-aurum-border text-transparent"
                }`}
              >
                ✓
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-aurum-text truncate">
                  {c.nama}
                </span>
                <span className="block text-xs text-aurum-text-muted truncate">
                  {c.no_hp || "- no HP -"}
                  {tab === "toko" && (c as Toko).daerah ? ` · ${(c as Toko).daerah}` : ""}
                </span>
              </span>
              {tab === "toko" && (
                <span
                  className={`flex-shrink-0 text-xs font-body px-2 py-0.5 rounded-full border ${
                    (c as Toko).status_approach === "sudah"
                      ? "border-emerald-500/40 text-emerald-600 bg-emerald-500/10"
                      : "border-aurum-border text-aurum-text-muted"
                  }`}
                >
                  {(c as Toko).status_approach === "sudah" ? "Sudah didatangi" : "Belum didatangi"}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {addingToko && (
        <TokoFormModal
          daerahOptions={daerahOptions}
          onClose={() => setAddingToko(false)}
          onSaved={(row) => {
            onToggle({
              key: `toko:${row.id}`,
              source: "toko",
              contactId: row.id,
              nama: row.nama,
              noHp: row.no_hp,
            });
          }}
        />
      )}

      {addingCalon && (
        <CalonCustomerFormModal
          onClose={() => setAddingCalon(false)}
          onSaved={(row) => {
            onToggle({
              key: `calon:${row.id}`,
              source: "calon",
              contactId: row.id,
              nama: row.nama,
              noHp: row.no_hp,
            });
          }}
        />
      )}
    </div>
  );
}
