import {
  usePelangganListQuery,
  usePelangganNamaNeedingGeocodeQuery,
  usePelangganNeedingGeocodeQuery,
  usePelangganPinsQuery,
  useSalesByPelangganQuery,
  useSetPelangganLocationMutation,
} from "./queries";

export { searchPelanggan } from "./api";
export {
  buildPelangganGeocodeQueries,
  extractDaerahFromNama,
  isApproxGeocodeMatch,
} from "./utils";

export function usePelangganList() {
  const { data, isLoading, error } = usePelangganListQuery();
  return { pelanggan: data ?? [], loading: isLoading, error };
}

export function useSalesByPelanggan(pelangganId: string) {
  const { data, isLoading, error } = useSalesByPelangganQuery(pelangganId);
  return { sales: data ?? [], loading: isLoading, error };
}

export function usePelangganPins() {
  const { data, isLoading } = usePelangganPinsQuery();
  return { pins: data ?? [], loading: isLoading };
}

export {
  usePelangganNamaNeedingGeocodeQuery,
  usePelangganNeedingGeocodeQuery,
  useSetPelangganLocationMutation,
};
