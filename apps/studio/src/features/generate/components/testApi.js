import { vi } from "vitest";
import { initialForm } from "../utils";

export function fakeApi(patch = {}, product = null) {
  const base = initialForm();
  const form = {
    ...base,
    ...patch,
    productImages: { ...base.productImages, ...(patch.productImages ?? {}) },
  };
  const api = { form, product };
  for (const m of [
    "setModel",
    "setPose",
    "setPickerMode",
    "selectProduct",
    "setProductWarna",
    "pickMainWarna",
    "setUsePin",
    "setImage",
    "addSeri",
    "removeSeri",
    "setSeriImage",
    "setBackgroundMode",
    "setBackgroundPreset",
    "toggleAccessory",
    "reset",
    "rememberPick",
  ]) {
    api[m] = vi.fn();
  }
  return api;
}
