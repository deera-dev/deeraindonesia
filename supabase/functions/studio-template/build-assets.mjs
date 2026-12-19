import { readFileSync, writeFileSync } from "node:fs";

const files = [
  "Poppins-Regular.ttf",
  "Poppins-SemiBold.ttf",
  "Fraunces-SemiBold.ttf",
  "Fraunces-Bold.ttf",
  "AlexBrush-Regular.ttf",
  "brand-top-badge.png",
  "logo-mark.png",
];
const dir = new URL("./assets/", import.meta.url);
const lines = files.map((f) => `  "${f}":\n    "${readFileSync(new URL(f, dir)).toString("base64")}",`);
writeFileSync(
  new URL("./assets-data.ts", import.meta.url),
  `export const ASSET_BASE64: Record<string, string> = {\n${lines.join("\n")}\n};\n`,
);
