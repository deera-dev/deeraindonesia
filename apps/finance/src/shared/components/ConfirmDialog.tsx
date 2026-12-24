import { ConfirmDialog as AurumConfirmDialog } from "@deera/shared/components/aurum";
import { useEffect } from "react";
import { useConfirmRequest } from "../confirm/hooks";

export default function ConfirmDialog() {
  const { request, answer } = useConfirmRequest();

  useEffect(() => {
    if (!request) return;
    document.querySelector<HTMLButtonElement>(".aurum-modal__footer .aurum-btn--outline")?.focus();
  }, [request]);

  return (
    <AurumConfirmDialog
      open={request !== null}
      title={request?.title ?? ""}
      message={request?.message ?? ""}
      confirmLabel={request?.confirmLabel ?? "Ya, Lanjutkan"}
      danger={request?.danger ?? false}
      onConfirm={() => answer(true)}
      onCancel={() => answer(false)}
    />
  );
}
