import { invokeEdgeFunction } from "../../lib/edgeFunction";
import { type Profile, profilesResponseSchema } from "./schema";

export type { Profile };

export async function fetchAllProfiles(): Promise<Profile[]> {
  return invokeEdgeFunction("profiles", "list", undefined, profilesResponseSchema);
}
