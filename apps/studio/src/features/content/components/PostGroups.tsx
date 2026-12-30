import { Fold, GroupLabel, RowList } from "@deera/shared/components/aurum";
import { TABLE_WIDTH, useWideScreen } from "@deera/shared/hooks/useWideScreen";
import type { ReactNode } from "react";
import { type ContentPost, groupPosts, POST_GROUP_LABELS } from "../hooks";
import { PostRow } from "./PostRow";

function PostLines({ children }: { children: ReactNode }) {
  return <div className="overflow-hidden rounded-[22px] bg-aurum-surface">{children}</div>;
}

export function PostGroups({ posts, now }: { posts: ContentPost[]; now: Date }) {
  const wide = useWideScreen(TABLE_WIDTH);
  const groups = groupPosts(posts, now);
  const open = groups.filter((g) => g.key !== "published");
  const List = wide ? PostLines : RowList;
  const done = groups.find((g) => g.key === "published");

  return (
    <div className="flex flex-col gap-3">
      {/* One list for all groups: a row keeps its running Instagram post when it changes group. */}
      <List>
        {open.flatMap((g) => [
          <div
            key={`label-${g.key}`}
            className={
              wide
                ? "border-t border-aurum-border bg-aurum-surface-raised/60 px-3 first:border-t-0 [&>div]:py-2"
                : "col-span-full"
            }
          >
            <GroupLabel aside={g.posts.length}>{POST_GROUP_LABELS[g.key]}</GroupLabel>
          </div>,
          ...g.posts.map((post) => <PostRow key={post.id} post={post} group={g.key} />),
        ])}
      </List>
      {done && (
        <Fold
          title={POST_GROUP_LABELS.published}
          summary={done.posts.length}
          defaultOpen={open.length === 0}
        >
          <div className="-mx-2 flex flex-col gap-1 lg:-mx-4 lg:gap-0">
            {done.posts.map((post) => (
              <PostRow key={post.id} post={post} group="published" />
            ))}
          </div>
        </Fold>
      )}
    </div>
  );
}
