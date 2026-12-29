import { initWasm, Resvg } from "npm:@resvg/resvg-wasm@2.6.2";
import satori from "npm:satori@0.12.2";
import type { TemplateFont } from "./assets.ts";
import type { VNode } from "./vdom.ts";

const RESVG_WASM_URL = "https://unpkg.com/@resvg/resvg-wasm@2.6.2/index_bg.wasm";
let wasmReady: Promise<void> | null = null;

function ensureWasm(): Promise<void> {
  if (!wasmReady) {
    wasmReady = initWasm(fetch(RESVG_WASM_URL)).catch((err) => {
      wasmReady = null;
      throw err;
    });
  }
  return wasmReady;
}

export async function renderPng(
  node: VNode,
  width: number,
  height: number,
  fonts: TemplateFont[],
): Promise<Uint8Array> {
  await ensureWasm();
  const svg = await satori(node as never, { width, height, fonts });
  return new Resvg(svg, { fitTo: { mode: "width", value: width } }).render().asPng();
}
