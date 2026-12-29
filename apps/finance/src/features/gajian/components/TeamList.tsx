import { GroupLabel, RowList } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import type { ReactNode } from "react";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";

/** Asks first, then deletes one pay entry. */
export function useDeleteEntry(remove: (id: string) => Promise<unknown>) {
  const askConfirm = useConfirm();
  return async (id: string) => {
    const ok = await askConfirm({
      title: "Hapus entri gaji ini?",
      confirmLabel: "Ya, Hapus",
      danger: true,
    });
    if (!ok) return;
    try {
      await remove(id);
      toast.success("Entri dihapus.");
    } catch (err) {
      toast.error(errorText("Entri gaji belum terhapus.", err));
    }
  };
}

export function TeamList({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  return (
    <section>
      <GroupLabel aside={count}>{title}</GroupLabel>
      <RowList className="lg:!grid-cols-1 xl:!grid-cols-2">{children}</RowList>
    </section>
  );
}
