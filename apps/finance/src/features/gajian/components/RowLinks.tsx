import type { ReactNode } from "react";
import { linkCls } from "../../../shared/lib/format";

/** What can be done with the person in this row, side by side under their name. */
export default function RowLinks({ children }: { children: ReactNode }) {
  return (
    <div
      className={`${linkCls} -mt-1 -mb-2 flex flex-wrap gap-x-6 [&>button]:min-h-11 [&>button]:underline [&>button]:underline-offset-4 [&>button]:decoration-aurum-border-strong`}
    >
      {children}
    </div>
  );
}
