import { OverflowMenu } from "@deera/shared/components/aurum";
import type { HistoryEntry } from "../schema";
import { describeHistory } from "../utils";

export default function HistoryMenu({
  item,
  deleting,
  onDelete,
}: {
  item: HistoryEntry;
  deleting: boolean;
  onDelete: (id: string) => void;
}) {
  return (
    <OverflowMenu
      label={`Menu entri ${describeHistory(item).title}`}
      items={
        deleting
          ? []
          : [
              {
                key: "hapus",
                label: "Hapus entri",
                destructive: true,
                onClick: () => onDelete(item.id),
              },
            ]
      }
    />
  );
}
