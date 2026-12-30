import { readFileSync } from "node:fs";
import path from "node:path";
import { APPS, isMain, ROOT_DIR, readArgs } from "./apps.js";
import { entryScript } from "./check-values.mjs";

const BOT = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)";
const INJECTED_RE = /cloudflareinsights|rocket-loader|email-decode|challenge-platform/;
const COMPARED_HEADERS = [
  "content-type",
  "cache-control",
  "x-content-type-options",
  "x-frame-options",
  "referrer-policy",
  "strict-transport-security",
];

function normal(value) {
  return (value ?? "").toLowerCase().replaceAll("; ", ";");
}

export async function checkSite(app, base, { version, against } = {}) {
  const problems = [];
  const expect = (ok, message) => {
    if (!ok) problems.push(message);
  };
  const get = (url, init) => fetch(new URL(url, base), { redirect: "manual", ...init });

  const home = await get("/");
  const html = await home.text();
  const entry = entryScript(html);
  expect(home.status === 200 && entry, `/ answers ${home.status} without the app`);
  expect(!INJECTED_RE.test(html), "/ has a script that Cloudflare added");
  if (!entry) return problems;

  const script = await get(entry);
  expect(/javascript/.test(script.headers.get("content-type")), `${entry} is not JavaScript`);

  const deep = await get("/some/deep/link");
  expect(deep.status === 200 && (await deep.text()) === html, "a deep link does not open the app");
  expect((await get("/site.webmanifest")).status === 200, "site.webmanifest is missing");

  const built = await (await get("/version.json")).json().catch(() => null);
  expect(built?.version, "version.json is missing");
  if (version) expect(built?.version === version.slice(0, 7), `version is ${built?.version}`);

  for (const url of ["/", entry, "/version.json"]) {
    const { headers } = await get(url);
    for (const line of readFileSync(path.join(ROOT_DIR, "cloudflare/_headers"), "utf8")
      .split("\n")
      .slice(1)
      .filter(Boolean)) {
      const [name, value] = line.trim().split(": ");
      expect(normal(headers.get(name)) === normal(value), `${url} has no ${name}: ${value}`);
    }
    expect(/max-age=0/.test(headers.get("cache-control")), `${url} is cached by browsers`);
  }

  if (app === "admin" || app === "pos") {
    const sw = await get("/sw.js");
    expect(/javascript/.test(sw.headers.get("content-type")), "sw.js is missing");
  }
  if (app === "admin") problems.push(...(await checkMapsLink(get)));
  if (app === "catalog") problems.push(...(await checkCatalog(get)));
  if (base.startsWith("https://")) {
    expect(home.headers.has("cf-ray"), `${base} is not served by Cloudflare`);
    const plain = await fetch(base.replace("https://", "http://"), { redirect: "manual" });
    expect(
      [301, 308].includes(plain.status) && plain.headers.get("location")?.startsWith("https://"),
      "http does not redirect to https (turn on Always Use HTTPS)",
    );
  }
  if (against) problems.push(...(await compareHeaders(get, entry, against)));
  return problems;
}

async function checkMapsLink(get) {
  const post = (url) =>
    get("/api/resolve-maps-link", { method: "POST", body: JSON.stringify({ url }) });
  const problems = [];
  if ((await get("/api/resolve-maps-link")).status !== 405) problems.push("maps link accepts GET");
  if ((await post("https://example.com")).status !== 400) problems.push("maps link accepts any URL");
  const place = "https://www.google.com/maps/place/Toko/@-6.2,106.8,17z";
  const body = await (await post(place)).json().catch(() => null);
  if (body?.lat !== -6.2) problems.push(`maps link reads no place: ${body?.error ?? "no answer"}`);
  return problems;
}

async function checkCatalog(get) {
  const problems = [];
  const asBot = async (url) =>
    (await get(url, { headers: { "user-agent": BOT } })).text().catch(() => "");
  const list = await asBot("/catalog");
  if (!list.includes('"@type":"ItemList"')) problems.push("bots get no product list");
  const code = list.match(/\/code\/([^"]+)"/)?.[1];
  if (!code || !(await asBot(`/code/${code}`)).includes("og:title")) {
    problems.push("bots get no product page");
  }
  if (!(await asBot("/pasar/tasik-cideng")).includes("<address>")) {
    problems.push("bots get no market page");
  }
  const sitemap = await (await get("/sitemap.xml")).text();
  if ((sitemap.match(/<url>/g) ?? []).length < 4) problems.push("sitemap.xml has no products");
  const robots = readFileSync(path.join(ROOT_DIR, "apps/catalog/public/robots.txt"), "utf8");
  if ((await (await get("/robots.txt")).text()) !== robots) problems.push("robots.txt was changed");
  if ((await get("/api/track")).status !== 405) problems.push("visitor tracking does not answer");
  return problems;
}

async function compareHeaders(get, entry, against) {
  const other = (url) => fetch(new URL(url, against), { redirect: "manual" });
  const otherEntry = entryScript(await (await other("/")).text());
  if (!otherEntry) return [`${against} does not serve the app`];
  const problems = [];
  for (const [mine, theirs] of [
    ["/", "/"],
    [entry, otherEntry],
    ["/version.json", "/version.json"],
  ]) {
    const [a, b] = await Promise.all([get(mine), other(theirs)]);
    for (const name of COMPARED_HEADERS) {
      const [x, y] = [a.headers.get(name), b.headers.get(name)];
      if (normal(x) !== normal(y)) problems.push(`${mine} ${name}: ${x}, on ${against}: ${y}`);
    }
  }
  return problems;
}

async function main() {
  const flags = process.argv.slice(2);
  const value = (name) => flags.find((f) => f.startsWith(`--${name}=`))?.slice(name.length + 3);
  const { app, target, host } = readArgs(flags);
  const base = value("url") ?? `https://${host}`;
  const against = target === "dev" ? `https://${APPS[app].live}` : undefined;
  const attempts = Number(value("attempts") ?? 1);
  let problems = [];
  for (let attempt = 1; attempt <= attempts; attempt++) {
    if (attempt > 1) await new Promise((resolve) => setTimeout(resolve, 15_000));
    problems = await checkSite(app, base, { version: value("version"), against }).catch((error) => [
      `${base} does not answer: ${error.cause?.message ?? error.message}`,
    ]);
    if (!problems.length) return console.info(`${app}: ${base} is fine`);
  }
  console.error([`${app}: ${base}`, ...problems.map((p) => `- ${p}`)].join("\n"));
  process.exitCode = 1;
}

if (isMain(import.meta.url)) await main();
