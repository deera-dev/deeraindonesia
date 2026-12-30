import { Button, GroupLabel, OverflowMenu } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import BarPage from "../../../shared/components/BarPage";
import FinanceLayout from "../../../shared/components/FinanceLayout";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";
import FinanceConfigError from "../components/FinanceConfigError";
import TarifRow from "../components/TarifRow";
import { useFinanceConfig, useSaveFinanceConfig } from "../hooks";
import {
  DEFAULT_FINANCE_CONFIG,
  FINANCE_CONFIG_META,
  type FinanceConfigKey,
  type FinanceConfigMeta,
} from "../utils";

/** Finishing is as long as the other three together, so on a laptop it gets a column of its own. */
const WIDE_PLACE: Record<FinanceConfigMeta["group"], string> = {
  Potong: "lg:col-start-1 min-[1760px]:row-start-1 min-[1760px]:row-span-2",
  Finishing:
    "lg:col-start-2 lg:row-start-1 lg:row-span-3 min-[1760px]:col-start-2 min-[1760px]:col-span-2 min-[1760px]:row-start-1 min-[1760px]:row-span-2",
  QC: "lg:col-start-1 min-[1760px]:col-start-4 min-[1760px]:row-start-1",
  Kreatif: "lg:col-start-1 min-[1760px]:col-start-4 min-[1760px]:row-start-2",
};
const FINISHING_COLUMNS =
  "min-[1760px]:grid min-[1760px]:grid-flow-col min-[1760px]:grid-rows-4 min-[1760px]:auto-cols-fr min-[1760px]:gap-x-8 min-[1760px]:[&>:nth-child(5)]:!border-t-0";

export default function PengaturanPage() {
  const navigate = useNavigate();
  const { config, loading, failed } = useFinanceConfig();
  const saveConfig = useSaveFinanceConfig();
  const [values, setValues] = useState<Record<FinanceConfigKey, number | string>>({
    ...DEFAULT_FINANCE_CONFIG,
  });
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState<Partial<Record<FinanceConfigKey, boolean>>>({});

  useEffect(() => {
    if (!loading) {
      setValues(config);
      setDirty({});
    }
  }, [loading, config]);

  function handleChange(key: FinanceConfigKey, raw: string) {
    setValues((v) => ({ ...v, [key]: raw }));
    setDirty((d) => ({ ...d, [key]: true }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      const dirtyKeys = (Object.keys(dirty) as FinanceConfigKey[]).filter((k) => dirty[k]);
      /* v8 ignore start */
      if (dirtyKeys.length === 0) {
        toast.error("Tidak ada perubahan.");
        return;
      }
      /* v8 ignore stop */
      await Promise.all(dirtyKeys.map((key) => saveConfig(key, Number(values[key]) || 0)));
      toast.success("Tarif upah disimpan.");
      setDirty({});
    } catch (err) {
      toast.error(errorText("Tarif belum tersimpan.", err));
    } finally {
      setSaving(false);
    }
  }

  const askConfirm = useConfirm();

  async function handleReset() {
    if (
      !(await askConfirm({
        title: "Kembalikan semua tarif ke awal?",
        message: "Tarif yang sudah diubah akan hilang.",
        confirmLabel: "Ya, Reset",
        danger: true,
      }))
    )
      return;
    setSaving(true);
    try {
      await Promise.all(
        FINANCE_CONFIG_META.map(({ key }) => saveConfig(key, DEFAULT_FINANCE_CONFIG[key])),
      );
      toast.success("Tarif di-reset ke default.");
    } catch (err) {
      toast.error(errorText("Tarif belum di-reset.", err));
    } finally {
      setSaving(false);
    }
  }

  const groups = [...new Set(FINANCE_CONFIG_META.map((m) => m.group))];
  const hasDirty = Object.values(dirty).some(Boolean);

  const changed = Object.values(dirty).filter(Boolean).length;
  const ready = !loading && !failed;

  return (
    <FinanceLayout
      title="Pengaturan Tarif"
      onBack={() => navigate({ to: "/" })}
      headerAction={
        ready && (
          <OverflowMenu
            items={[
              {
                key: "reset",
                label: "Kembalikan ke tarif awal",
                destructive: true,
                onClick: handleReset,
              },
            ]}
          />
        )
      }
    >
      {loading ? (
        <p className="text-sm text-aurum-text-muted text-center py-8">Memuat...</p>
      ) : failed ? (
        <FinanceConfigError />
      ) : (
        <BarPage
          summary={hasDirty ? `${changed} tarif diubah` : undefined}
          bar={
            hasDirty && (
              <Button variant="highlight" onClick={handleSave} loading={saving}>
                {saving ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
            )
          }
        >
          <div className="md:grid md:grid-cols-2 md:gap-x-6 md:items-start lg:grid-rows-[auto_auto_1fr] min-[1760px]:grid-cols-4 min-[1760px]:grid-rows-[auto_1fr]">
            {groups.map((group) => (
              <section key={group} className={WIDE_PLACE[group]}>
                <GroupLabel>{group}</GroupLabel>
                <div
                  className={`rounded-[22px] bg-aurum-surface px-4 divide-y divide-aurum-border ${
                    group === "Finishing" ? FINISHING_COLUMNS : ""
                  }`}
                >
                  {FINANCE_CONFIG_META.filter((m) => m.group === group).map(({ key, label }) => (
                    <TarifRow
                      key={key}
                      label={label}
                      value={values[key] ?? DEFAULT_FINANCE_CONFIG[key]}
                      initial={DEFAULT_FINANCE_CONFIG[key]}
                      changed={!!dirty[key]}
                      onChange={(v) => handleChange(key, v)}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </BarPage>
      )}
    </FinanceLayout>
  );
}
