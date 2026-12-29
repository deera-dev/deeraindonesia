import { Fold, GroupLabel, RowList } from "@deera/shared/components/aurum";
import { type ContentPost, groupPosts, POST_GROUP_LABELS } from "../hooks";
import { PostRow } from "./PostRow";

export function PostGroups({ posts, now }: { posts: ContentPost[]; now: Date }) {
  const groups = groupPosts(posts, now);
  const open = groups.filter((g) => g.key !== "published");
  const done = groups.find((g) => g.key === "published");

  return (
    <div className="flex flex-col gap-3">
      {/* One list for all groups: a row keeps its running Instagram post when it changes group. */}
      <RowList>
        {open.flatMap((g) => [
          <div key={`label-${g.key}`} className="col-span-full">
            <GroupLabel aside={g.posts.length}>{POST_GROUP_LABELS[g.key]}</GroupLabel>
          </div>,
          ...g.posts.map((post) => <PostRow key={post.id} post={post} group={g.key} />),
        ])}
      </RowList>
      {done && (
        <Fold
          title={POST_GROUP_LABELS.published}
          summary={done.posts.length}
          defaultOpen={open.length === 0}
        >
          <div className="-mx-2 flex flex-col gap-1">
            {done.posts.map((post) => (
              <PostRow key={post.id} post={post} group="published" />
            ))}
          </div>
        </Fold>
      )}
    </div>
  );
}
