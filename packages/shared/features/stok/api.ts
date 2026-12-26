import { invokeEdgeFunction } from "../../lib/edgeFunction";
import { type StokLocation, stokLocationSchema, stokWarnaRowsSchema } from "./schema";

export async function fetchStokByLocation(location: StokLocation | "" | null | undefined) {
  if (!location) return [];
  const validLocation = stokLocationSchema.parse(location);
  return invokeEdgeFunction(
    "stok",
    "by-location",
    { location: validLocation },
    stokWarnaRowsSchema,
  );
}
