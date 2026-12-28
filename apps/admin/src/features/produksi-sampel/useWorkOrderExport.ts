import { toast } from "@deera/shared/features/toast/hooks";
import { friendlyError } from "@deera/shared/lib/friendlyError";
import { useRef, useState } from "react";
import { printImageA4 } from "./utils";

const PAPER_WIDTH = 700;

async function toImage(node: HTMLElement): Promise<string> {
  const { toPng } = await import("html-to-image");
  return toPng(node, {
    cacheBust: true,
    pixelRatio: 2.5,
    backgroundColor: "#ffffff",
    width: PAPER_WIDTH,
  });
}

function download(dataUrl: string, name: string) {
  const a = document.createElement("a");
  a.href = dataUrl;
  a.download = name;
  a.click();
}

export function useWorkOrderExport(name: string, onDone: () => Promise<void>) {
  const paperRef = useRef<HTMLDivElement | null>(null);
  const photoRef = useRef<HTMLDivElement | null>(null);
  const [busy, setBusy] = useState(false);

  async function pages() {
    const nodes = [paperRef.current, photoRef.current].filter((n): n is HTMLDivElement => !!n);
    const out: Array<{ dataUrl: string; name: string }> = [];
    for (const [i, node] of nodes.entries()) {
      out.push({
        dataUrl: await toImage(node),
        name: i === 0 ? `${name}.png` : `${name}-foto.png`,
      });
    }
    return out;
  }

  async function run(what: string, action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
      await onDone();
    } catch (err) {
      if ((err as Error | undefined)?.name !== "AbortError") toast.error(friendlyError(what, err));
    } finally {
      setBusy(false);
    }
  }

  return {
    paperRef,
    photoRef,
    busy,
    print: () =>
      run("mencetak Work Order", async () => {
        await printImageA4((await pages()).map((p) => p.dataUrl));
      }),
    save: () =>
      run("mengunduh Work Order", async () => {
        for (const p of await pages()) download(p.dataUrl, p.name);
        toast.success("Work Order diunduh");
      }),
    share: () =>
      run("membagikan Work Order", async () => {
        const list = await pages();
        const files = await Promise.all(
          list.map(
            async (p) =>
              new File([await (await fetch(p.dataUrl)).blob()], p.name, { type: "image/png" }),
          ),
        );
        if (navigator.canShare?.({ files })) await navigator.share({ files, title: name });
        else for (const p of list) download(p.dataUrl, p.name);
      }),
  };
}
