import { ConfirmDialog } from "@deera/shared/components/aurum";
import { createRoot } from "react-dom/client";

interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  danger?: boolean;
}

export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    function cleanup(ok: boolean) {
      root.unmount();
      host.remove();
      resolve(ok);
    }
    root.render(
      <ConfirmDialog
        open
        title={options.title}
        message={options.description ?? ""}
        confirmLabel={options.confirmLabel ?? "Lanjutkan"}
        danger={options.danger}
        onConfirm={() => cleanup(true)}
        onCancel={() => cleanup(false)}
      />,
    );
  });
}
