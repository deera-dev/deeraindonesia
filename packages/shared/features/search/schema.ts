import type { LucideIcon } from "lucide-react";
import { z } from "zod";

export interface SearchTarget {
  page: string;
  tab?: string;
  q?: string;
  date?: string;
  open?: string;
  create?: boolean;
}

export interface SearchItem {
  key: string;
  title: string;
  detail?: string | null;
  badge?: string | null;
  image?: string | null;
  Icon: LucideIcon;
  target?: SearchTarget;
  run?: () => void;
}

export interface SearchPlace extends Omit<SearchItem, "key" | "image" | "badge"> {
  id: string;
  words: string;
  quick?: boolean;
}

export interface SearchGroup {
  key: string;
  label: string;
  items: SearchItem[];
}

export interface SearchResults {
  groups: SearchGroup[];
  loading: boolean;
  failed: boolean;
  isGuess?: boolean;
  note?: string | null;
  retry?: () => void;
}

export interface RecentItem {
  title: string;
  detail?: string | null;
  target: SearchTarget;
}

export const foundRecordSchema = z.object({
  kind: z.string(),
  id: z.string(),
  title: z.string(),
  detail: z.string().nullable(),
  status: z.string().nullable(),
  date: z.string().nullable(),
});

export type FoundRecord = z.infer<typeof foundRecordSchema>;

export const searchResponseSchema = z.object({
  records: z.array(foundRecordSchema),
  failed: z.array(z.string()),
  isGuess: z.boolean(),
});

export type SearchResponse = z.infer<typeof searchResponseSchema>;
