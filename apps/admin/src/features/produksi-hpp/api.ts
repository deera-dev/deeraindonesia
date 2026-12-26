import { invokeEdgeFunction } from "@deera/shared/lib/edgeFunction";
import type {
  BahanOption,
  DeleteHppTemplateTarget,
  HppConfigMap,
  HppConfigRow,
  HppTemplate,
  SaveHppTemplatePayload,
} from "./schema";

function produksi<T>(action: string, input?: unknown): Promise<T> {
  return invokeEdgeFunction<T>("admin-produksi", action, input);
}

export const fetchHppTemplates = () => produksi<HppTemplate[]>("hpp-templates");

export const fetchHppConfig = () => produksi<HppConfigMap>("hpp-config");

export const fetchHppConfigRows = () => produksi<HppConfigRow[]>("hpp-config-rows");

export const fetchBahanOptions = () => produksi<BahanOption[]>("hpp-bahan-options");

export function saveHppTemplates(
  payloads: SaveHppTemplatePayload | SaveHppTemplatePayload[],
): Promise<number> {
  return produksi<number>("hpp-save-templates", {
    payloads: Array.isArray(payloads) ? payloads : [payloads],
  });
}

export async function deleteHppTemplate(target: DeleteHppTemplateTarget): Promise<void> {
  await produksi("hpp-delete-template", target);
}

export async function seedHppTemplateBahan(
  kodeProduk: string,
  bahanList: BahanOption[] | null | undefined,
): Promise<void> {
  if (!kodeProduk || !bahanList?.length) return;
  await produksi("hpp-seed-bahan", { kodeProduk, bahanList });
}

export async function saveHppConfigValue(key: string, nilai: number): Promise<void> {
  await produksi("hpp-save-config", { key, nilai });
}
