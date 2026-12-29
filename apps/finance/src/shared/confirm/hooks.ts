import { useConfirmStore } from "./store";

export type { ConfirmOptions } from "./store";

export function useConfirm() {
  return useConfirmStore((s) => s.ask);
}

export function useConfirmRequest() {
  const request = useConfirmStore((s) => s.request);
  const answer = useConfirmStore((s) => s.answer);
  return { request, answer };
}
