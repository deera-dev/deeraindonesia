import { invokeAction } from "../../shared/lib/edgeFunction";
import type { Pettycash, PettycashPayload } from "./schema";

const FN = "finance-pettycash";

export async function fetchPettycashAll(): Promise<Pettycash[]> {
  return invokeAction<Pettycash[]>(FN, "list", {}, "Data petty cash belum bisa dimuat.");
}

export async function savePettycash({
  payload,
  editing,
}: {
  payload: PettycashPayload;
  editing: Pick<Pettycash, "id"> | null | undefined;
}): Promise<void> {
  await invokeAction(
    FN,
    "save",
    { id: editing?.id ?? null, payload },
    "Petty cash belum tersimpan.",
  );
}

export async function deletePettycash(id: string): Promise<void> {
  await invokeAction(FN, "remove", { id }, "Entri petty cash belum terhapus.");
}
