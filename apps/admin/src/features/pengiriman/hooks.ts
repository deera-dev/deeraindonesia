import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { downloadLabel } from "./labelPdf";
import {
  useCreatePengirimanMutation,
  useDeletePengirimanMutation,
  usePengirimanQuery,
  useUpdatePengirimanMutation,
} from "./queries";
import type { Pengiriman, PengirimanFormPayload } from "./schema";

export function usePengiriman(dateFrom: string | null = null, dateTo: string | null = null) {
  const { data, isLoading, error, refetch } = usePengirimanQuery(dateFrom, dateTo);
  return { pengirimanList: data ?? [], loading: isLoading, error, reload: refetch };
}

export function useCreatePengiriman() {
  const { mutateAsync } = useCreatePengirimanMutation();
  return (payload: PengirimanFormPayload) => mutateAsync(payload);
}

export function useUpdatePengiriman() {
  const { mutateAsync } = useUpdatePengirimanMutation();
  return (pengiriman: { id: string }, payload: PengirimanFormPayload) =>
    mutateAsync({ pengiriman, payload });
}

export function useDeletePengiriman() {
  const { mutateAsync } = useDeletePengirimanMutation();
  return (pengiriman: { id: string }) => mutateAsync(pengiriman);
}

/** Saves the shipping label as a PDF and says what is still missing on it. */
export async function downloadSuratJalan(pengiriman: Pengiriman): Promise<void> {
  try {
    const result = await downloadLabel(pengiriman);
    if (result === "cancelled") return;
    if (result === "press-again") {
      toast.warn("PDF sudah siap. Tekan Surat Jalan sekali lagi untuk menyimpan.");
      return;
    }
    const missing = [
      !pengiriman.alamat?.trim() && "alamat",
      !pengiriman.no_telp_penerima?.trim() && "no. telp",
    ].filter(Boolean);
    if (missing.length > 0) {
      toast.warn(`Surat jalan diunduh, tapi ${missing.join(" dan ")} penerima masih kosong.`);
      return;
    }
    toast.success("Surat jalan diunduh.");
  } catch (err: unknown) {
    toast.error(friendlyError("membuat surat jalan", err));
  }
}
