import { invokeAction, okResponseSchema } from "../../shared/lib/edgeFunction";
import {
  type AiModel,
  aiModelSchema,
  aiModelsResponseSchema,
  type CreateModelInput,
  type UpdateModelInput,
} from "./schema";

const FUNCTION_NAME = "studio-models-crud";

export function fetchModels(onlyActive = false): Promise<AiModel[]> {
  return invokeAction(
    FUNCTION_NAME,
    "list",
    { onlyActive },
    aiModelsResponseSchema,
    "Gagal memuat daftar model. Coba muat ulang halaman.",
  );
}

export function createModel(input: CreateModelInput): Promise<AiModel> {
  return invokeAction(FUNCTION_NAME, "create", input, aiModelSchema, "Gagal menambah model.");
}

export function updateModel(input: UpdateModelInput): Promise<AiModel> {
  return invokeAction(FUNCTION_NAME, "update", input, aiModelSchema, "Gagal memperbarui model.");
}

export async function deleteModel(id: string): Promise<void> {
  await invokeAction(FUNCTION_NAME, "remove", { id }, okResponseSchema, "Gagal menghapus model.");
}
