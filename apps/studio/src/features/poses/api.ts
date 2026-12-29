import { invokeAction, okResponseSchema } from "../../shared/lib/edgeFunction";
import {
  type AiPose,
  aiPoseSchema,
  aiPosesResponseSchema,
  type CreatePoseInput,
  type UpdatePoseInput,
} from "./schema";

const FUNCTION_NAME = "studio-poses-crud";

export function fetchPoses(modelId: string): Promise<AiPose[]> {
  return invokeAction(
    FUNCTION_NAME,
    "list",
    { model_id: modelId },
    aiPosesResponseSchema,
    "Gagal memuat daftar pose. Coba muat ulang halaman.",
  );
}

export function createPose(input: CreatePoseInput): Promise<AiPose> {
  return invokeAction(FUNCTION_NAME, "create", input, aiPoseSchema, "Gagal menambah pose.");
}

export function updatePose(input: UpdatePoseInput): Promise<AiPose> {
  return invokeAction(FUNCTION_NAME, "update", input, aiPoseSchema, "Gagal memperbarui pose.");
}

export async function deletePose(id: string): Promise<void> {
  await invokeAction(FUNCTION_NAME, "remove", { id }, okResponseSchema, "Gagal menghapus pose.");
}

export function setBackView(params: {
  id: string;
  model_id: string;
  value: boolean;
}): Promise<AiPose> {
  return invokeAction(
    FUNCTION_NAME,
    "setBackView",
    params,
    aiPoseSchema,
    "Gagal menandai pose tampak belakang.",
  );
}
