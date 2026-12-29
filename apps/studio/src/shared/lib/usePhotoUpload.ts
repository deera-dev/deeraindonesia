import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyMediaErrorMessage, uploadMedia } from "@deera/shared/lib/mediaUpload";
import { useEffect, useRef, useState } from "react";

/** Uploads into named slots. A result that arrives after the form is gone is dropped. */
export function usePhotoUpload(onDone: (key: string, url: string) => void) {
  const [busy, setBusy] = useState<string[]>([]);
  const mounted = useRef(true);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  async function upload(key: string, file: File) {
    setBusy((all) => [...all, key]);
    try {
      const { url } = await uploadMedia(file, { kind: "image" });
      if (mounted.current) done.current(key, url);
    } catch (err) {
      toast.error(friendlyMediaErrorMessage(err));
    } finally {
      if (mounted.current) setBusy((all) => all.filter((k) => k !== key));
    }
  }

  return {
    upload,
    isUploading: (key: string) => busy.includes(key),
    uploading: busy.length > 0,
  };
}
