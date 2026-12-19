import { toast } from "@deera/shared/features/toast/hooks";
import { useEffect, useState } from "react";
import FinanceLayout from "../../../shared/components/FinanceLayout";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";
import { fmtRp, inputCls, labelCls } from "../../../shared/lib/format";
import FinanceConfigError from "../components/FinanceConfigError";
import { useFinanceConfig, useSaveFinanceConfig } from "../hooks";
import { DEFAULT_FINANCE_CONFIG, FINANCE_CONFIG_META, type FinanceConfigKey } from "../utils";

export default function PengaturanPage() {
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
        message: "Semua tarif diganti ke nilai default. Tarif yang sudah diubah akan hilang.",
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

  return (
    <FinanceLayout title="Pengaturan" subtitle="Tarif Upah">
      {loading ? (
        <p className="text-sm text-skin-text3 text-center py-8">Memuat...</p>
      ) : failed ? (
        <FinanceConfigError />
      ) : (
        <div className="space-y-6 md:space-y-0 md:grid md:grid-cols-2 xl:grid-cols-3 md:gap-8 md:items-start">
          {groups.map((group) => (
            <div key={group}>
              <p className="font-editorial text-[10px] tracking-[0.22em] uppercase text-skin-text3 mb-3">
                {group}
              </p>
              <div className="space-y-3">
                {FINANCE_CONFIG_META.filter((m) => m.group === group).map(({ key, label }) => {
                  const val = values[key] ?? DEFAULT_FINANCE_CONFIG[key];
                  const isDirty = !!dirty[key];
                  return (
                    <div key={key} className="bg-skin-card border border-skin-bdr p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 space-y-1.5">
                          <label className={`${labelCls} flex items-center gap-2`}>
                            {label}
                            {isDirty && (
                              <span className="text-[9px] px-1.5 py-0.5 border border-amber-400/50 text-amber-400 tracking-wide">
                                UBAH
                              </span>
                            )}
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={val}
                            onChange={(e) => handleChange(key, e.target.value)}
                            className={inputCls}
                          />
                        </div>
                        <div className="shrink-0 text-right pt-6">
                          <p className="font-numeric text-skin-accent-text text-base leading-none">
                            {fmtRp(Number(val) || 0)}
                          </p>
                          <p className="font-editorial text-[10px] text-skin-text4 mt-0.5">
                            default:{" "}
                            <span className="font-numeric">
                              {fmtRp(DEFAULT_FINANCE_CONFIG[key])}
                            </span>
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={handleReset}
              disabled={saving}
              className="px-4 py-3 font-editorial text-xs tracking-[0.18em] uppercase border-2 border-skin-bdr text-skin-text3 hover:border-red-400 hover:text-red-400 transition disabled:opacity-50"
            >
              Reset Default
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || !hasDirty}
              className="flex-1 py-3 font-editorial text-sm tracking-[0.18em] uppercase text-skin-on-accent bg-skin-accent hover:bg-skin-accent-hover transition disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Simpan Perubahan"}
            </button>
          </div>
        </div>
      )}
    </FinanceLayout>
  );
}
