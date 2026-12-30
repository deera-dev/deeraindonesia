import { readFileSync } from "node:fs";
import path from "node:path";
import { APPS, isMain, ROOT_DIR, readArgs } from "./apps.js";

export function entryScript(html) {
  return html.match(/src="(\/assets\/[^"]+\.js)"/)?.[1];
}

export function viteValues(source) {
  const values = {};
  for (const [, name, , value] of source.matchAll(/(VITE_[A-Z0-9_]+):(["'`])(.*?)\2/g)) {
    values[name] = value;
  }
  return values;
}

export function missingOrDifferent(live, built) {
  return Object.keys(live)
    .filter((name) => live[name] !== built[name])
    .sort();
}

if (isMain(import.meta.url)) {
  const { app } = readArgs();
  const dist = path.join(ROOT_DIR, "apps", app, "dist");
  const live = `https://${APPS[app].live}`;
  const page = await (await fetch(live)).text();
  const liveSource = await (await fetch(new URL(entryScript(page), live))).text();
  const built = readFileSync(
    path.join(dist, entryScript(readFileSync(path.join(dist, "index.html"), "utf8"))),
    "utf8",
  );
  const liveValues = viteValues(liveSource);
  if (!liveValues.VITE_SUPABASE_URL) throw new Error(`No build values found on ${live}`);
  const names = missingOrDifferent(liveValues, viteValues(built));
  if (names.length) {
    console.error(`${app}: these values are not the ones on ${live}: ${names.join(", ")}`);
    process.exitCode = 1;
  } else {
    console.info(`${app}: same build values as ${live}`);
  }
}
