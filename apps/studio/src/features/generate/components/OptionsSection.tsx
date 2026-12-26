import { ChevronDown } from "lucide-react";
import { Card } from "../../../shared/components/ui/Card";
import { useBackgroundPresets } from "../../presets";
import { type GenerateFormApi, optionsSummary } from "../hooks";
import { SeriSection } from "./SeriSection";
import { StyleSection } from "./StyleSection";

export function OptionsSection({ api }: { api: GenerateFormApi }) {
  const { presets } = useBackgroundPresets();
  const bgName = presets.find((p) => p.id === api.form.backgroundPresetId)?.name;

  return (
    <Card>
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
          <span className="min-w-0">
            <span className="block font-display text-base text-aurum-text">Gaya & Seri</span>
            <span className="block truncate text-xs text-aurum-text-muted">
              {optionsSummary(api.form, bgName)}
            </span>
          </span>
          <ChevronDown className="h-4 w-4 flex-shrink-0 text-aurum-text-muted transition-transform group-open:rotate-180" />
        </summary>
        <div className="flex flex-col gap-6 border-t border-aurum-border p-4">
          <StyleSection api={api} />
          <SeriSection api={api} />
        </div>
      </details>
    </Card>
  );
}
