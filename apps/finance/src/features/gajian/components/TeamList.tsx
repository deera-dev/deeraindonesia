import { GroupLabel, RowList } from "@deera/shared/components/aurum";
import { toast } from "@deera/shared/features/toast/hooks";
import type { ReactNode } from "react";
import { useConfirm } from "../../../shared/confirm/hooks";
import { errorText } from "../../../shared/lib/errors";

/** Titles of the two lists; a person moves from the first to the second. */
export const WAITING = "Belum masuk gajian";
export const PAID = "Sudah masuk gajian";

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
  table,
  children,
}: {
  title: string;
  count: number;
  /** The children are a table, not cards. */
  table?: boolean;
  children: ReactNode;
}) {
  return (
    <section>
      <GroupLabel aside={count}>{title}</GroupLabel>
      {table ? children : <RowList className="lg:!grid-cols-1 xl:!grid-cols-2">{children}</RowList>}
    </section>
  );
}

/** What still waits and what is already in, next to each other on a big screen. */
export function TeamLists({ children }: { children: ReactNode }) {
  return (
    <div className="min-[1760px]:grid min-[1760px]:grid-cols-2 min-[1760px]:gap-6 min-[1760px]:items-start min-[1760px]:[&>:only-child]:col-span-2">
      {children}
    </div>
  );
}
