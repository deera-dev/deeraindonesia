import { friendlyMediaErrorMessage, uploadMedia } from "@deera/shared/lib/mediaUpload";
import { useCallback, useRef, useState } from "react";

export interface PhotoItem {
  id: number;
  url: string;
  state: "done" | "uploading" | "failed";
  message?: string;
}

export function usePhotoUploads(initial: string[] = []) {
  const seq = useRef(0);
  const [items, setItems] = useState<PhotoItem[]>(() =>
    initial.map((url) => ({ id: ++seq.current, url, state: "done" })),
  );

  const patch = useCallback((id: number, next: Partial<PhotoItem>) => {
    setItems((prev) => prev.map((p) => (p.id === id ? { ...p, ...next } : p)));
  }, []);

  const add = useCallback(
    (files: File[]) => {
      for (const file of files) {
        const id = ++seq.current;
        setItems((prev) => [...prev, { id, url: URL.createObjectURL(file), state: "uploading" }]);
        uploadMedia(file, { kind: "image" })
          .then((r) => patch(id, { url: r.url, state: "done" }))
          .catch((err) => patch(id, { state: "failed", message: friendlyMediaErrorMessage(err) }));
      }
    },
    [patch],
  );

  return {
    items,
    add,
    remove: (id: number) => setItems((prev) => prev.filter((p) => p.id !== id)),
    reset: (urls: string[]) =>
      setItems(urls.map((url) => ({ id: ++seq.current, url, state: "done" }))),
    urls: items.filter((p) => p.state === "done").map((p) => p.url),
    failed: items.some((p) => p.state === "failed"),
    busy: items.some((p) => p.state === "uploading"),
  };
}

export async function uploadPhotos(files: File[]): Promise<string[]> {
  const results = await Promise.all(files.map((file) => uploadMedia(file, { kind: "image" })));
  return results.map((r) => r.url);
}
