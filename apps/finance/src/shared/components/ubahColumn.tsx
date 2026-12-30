import type { TableColumn } from "@deera/shared/components/aurum";
import { linkCls } from "../lib/format";

/** Says that a row opens its form. The click lands on the row itself. */
export const ubahColumn = <T,>(): TableColumn<T> => ({
  key: "ubah",
  label: <span className="sr-only">Ubah</span>,
  align: "right",
  cell: () => <span className={linkCls}>Ubah</span>,
});
