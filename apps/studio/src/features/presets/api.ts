import { friendlyMediaErrorMessage, uploadMedia } from "@deera/shared/lib/mediaUpload";
import { invokeAction, okResponseSchema } from "../../shared/lib/edgeFunction";
import {
  type AccessoryPreset,
  accessoryPresetSchema,
  accessoryPresetsResponseSchema,
  type BackgroundPreset,
  type BrandPin,
  backgroundPresetSchema,
  backgroundPresetsResponseSchema,
  brandPinSchema,
  type CreateAccessoryPresetInput,
  type CreateBackgroundPresetInput,
  type UpdateAccessoryPresetInput,
  type UpdateBackgroundPresetInput,
} from "./schema";

const FUNCTION_NAME = "studio-presets-crud";

export function fetchBackgroundPresets(): Promise<BackgroundPreset[]> {
  return invokeAction(
    FUNCTION_NAME,
    "listBackground",
    {},
    backgroundPresetsResponseSchema,
    "Gagal memuat preset background. Coba muat ulang halaman.",
  );
}

export function createBackgroundPreset(
  input: CreateBackgroundPresetInput,
): Promise<BackgroundPreset> {
  return invokeAction(
    FUNCTION_NAME,
    "createBackground",
    input,
    backgroundPresetSchema,
    "Gagal menambah preset background.",
  );
}

export function updateBackgroundPreset(
  input: UpdateBackgroundPresetInput,
): Promise<BackgroundPreset> {
  return invokeAction(
    FUNCTION_NAME,
    "updateBackground",
    input,
    backgroundPresetSchema,
    "Gagal memperbarui preset background.",
  );
}

export async function deleteBackgroundPreset(id: string): Promise<void> {
  await invokeAction(
    FUNCTION_NAME,
    "removeBackground",
    { id },
    okResponseSchema,
    "Gagal menghapus preset background.",
  );
}

export function fetchAccessoryPresets(): Promise<AccessoryPreset[]> {
  return invokeAction(
    FUNCTION_NAME,
    "listAccessory",
    {},
    accessoryPresetsResponseSchema,
    "Gagal memuat preset aksesoris. Coba muat ulang halaman.",
  );
}

export function createAccessoryPreset(input: CreateAccessoryPresetInput): Promise<AccessoryPreset> {
  return invokeAction(
    FUNCTION_NAME,
    "createAccessory",
    input,
    accessoryPresetSchema,
    "Gagal menambah preset aksesoris.",
  );
}

export function updateAccessoryPreset(input: UpdateAccessoryPresetInput): Promise<AccessoryPreset> {
  return invokeAction(
    FUNCTION_NAME,
    "updateAccessory",
    input,
    accessoryPresetSchema,
    "Gagal memperbarui preset aksesoris.",
  );
}

export async function deleteAccessoryPreset(id: string): Promise<void> {
  await invokeAction(
    FUNCTION_NAME,
    "removeAccessory",
    { id },
    okResponseSchema,
    "Gagal menghapus preset aksesoris.",
  );
}

export function fetchBrandPin(): Promise<BrandPin> {
  return invokeAction(
    "studio-ai-image",
    "brandPin",
    {},
    brandPinSchema,
    "Gagal memuat foto pin. Coba muat ulang halaman.",
  );
}

export async function replaceBrandPin(file: File): Promise<BrandPin> {
  let imageUrl: string;
  try {
    imageUrl = (await uploadMedia(file, { kind: "image" })).url;
  } catch (err) {
    throw new Error(friendlyMediaErrorMessage(err));
  }
  return invokeAction(
    "studio-ai-image",
    "setBrandPin",
    { imageUrl },
    brandPinSchema,
    "Upload foto pin gagal. Coba lagi.",
  );
}
