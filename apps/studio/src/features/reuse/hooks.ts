import { useEffect, useState } from "react";
import { useReusePhotosMutation, useSourcesQuery, useTargetsQuery } from "./queries";
import type { ReuseInput } from "./schema";

/** The text to search with, a moment after the last key. */
export function useSearchText() {
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);
  return { text, setText, search };
}

export function useReuseSources(kode: string | null, search = "") {
  const { data, isLoading, isFetching, error } = useSourcesQuery(kode, search);
  return {
    target: data?.target ?? null,
    sources: data?.sources ?? [],
    ready: !!data,
    loading: isLoading,
    searching: isFetching,
    error,
  };
}

export function useReuseTargets(setId: string | null, search = "") {
  const { data, isLoading, isFetching, error } = useTargetsQuery(setId, search);
  return {
    source: data?.source ?? null,
    products: data?.products ?? [],
    loading: isLoading,
    searching: isFetching,
    error,
  };
}

export function useReusePhotos() {
  const m = useReusePhotosMutation();
  const [printing, setPrinting] = useState<number | null>(null);
  return {
    reuse: (input: ReuseInput) => {
      setPrinting(null);
      return m.mutateAsync({ input, onPrint: setPrinting });
    },
    reusing: m.isPending,
    /** Which collage is being made now, counted from 0. Null while the photos are copied. */
    printing,
  };
}

export type { Picks, ProductInfo, SourceSet, TargetProduct } from "./schema";
export {
  colorsWithoutPhoto,
  MAX_SIZE_TEXT,
  mainKey,
  matchByName,
  photoCount,
  pickList,
  printState,
  sizeText,
  withPick,
} from "./utils";
