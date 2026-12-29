/* Types like two fast thumbs in the real browser and prints what arrived. */
(() => {
  const q = window.__q;
  if (!q.get("auto")) return;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const lines = [];
  const box = document.createElement("pre");
  box.setAttribute("role", "status");
  box.style.cssText = "position:fixed;top:0;left:0;right:0;z-index:999;margin:0;padding:6px;background:#fff;color:#000;font:11px/1.35 monospace;white-space:pre-wrap";
  const log = (ok, name, got) => { lines.push(`${ok ? "OK " : "BAD"} ${name}${ok ? "" : ": " + JSON.stringify(got)}`); box.textContent = lines.join("\n"); };
  const key = (k) => document.querySelector(`[data-key="${CSS.escape(k)}"]`);
  let id = 10;
  const send = (type, el, pointerId, x, y) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId, pointerType: "touch", clientX: x, clientY: y, button: 0, isPrimary: pointerId % 2 === 0 }));
  async function type(text, gap = 45, hold = 70) {
    const ups = [];
    for (const c of text) {
      const el = key(c === " " ? "space" : c.toLowerCase());
      const r = el.getBoundingClientRect(); const x = r.x + r.width / 2; const y = r.y + r.height / 2; const p = id++;
      send("pointerdown", el, p, x, y);
      ups.push(new Promise((done) => setTimeout(() => { send("pointerup", el.isConnected ? el : document.body, p, x, y); done(); }, hold)));
      await wait(gap);
    }
    await Promise.all(ups); await wait(30);
  }
  const press = async (k) => { const el = key(k); const r = el.getBoundingClientRect(); send("pointerdown", el, ++id, r.x + 5, r.y + 5); await wait(30); send("pointerup", el, id, r.x + 5, r.y + 5); await wait(60); };
  async function field(sel) { for (let i = 0; i < 100; i++) { const el = document.querySelector(sel); if (el) return el; await wait(100); } throw new Error("no " + sel); }
  const long = "gamis hitam ukuran jumbo dua seri kirim ke cideng hari kamis pagi jangan lupa nota";
  async function run() {
    document.body.append(box);
    for (const label of (q.get("click") || "").split("|").filter(Boolean)) {
      let b; for (let i = 0; i < 60 && !b; i++) { b = [...document.querySelectorAll("button,a")].find((e) => (e.textContent + " " + (e.ariaLabel || "")).includes(label)); if (!b) await wait(100); }
      b?.click(); await wait(400);
    }
    const el = await field(q.get("field"));
    const caps = q.get("caps");
    const want = (t) => (caps ? t.toUpperCase() : t);
    el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); el.focus(); await wait(150);
    log(getComputedStyle(document.querySelector(".aurum-text-keyboard")).position === "fixed", "opens");
    log(el.getAttribute("inputmode") === "none", "phone keyboard kept closed");
    const t0 = performance.now(); await type(long);
    const cps = Math.round(long.length / ((performance.now() - t0) / 1000));
    const got = el.value; log(got.toLowerCase() === long && (!caps || got === long.toUpperCase()), `fast two-thumb text, ${cps} keys/s`, got);
    el.setSelectionRange(5, 5); await wait(30); await type("xyz"); log(el.value.slice(5, 8) === want("xyz") && el.selectionStart === 8, "types in the middle, caret stays", [el.value.slice(0, 12), el.selectionStart]);
    await press("delete"); log(el.value.slice(5, 8) === want("xy ") && el.selectionStart === 7, "deletes in the middle, caret stays", [el.value.slice(0, 12), el.selectionStart]);
    el.setSelectionRange(0, el.value.length); await wait(30); await type("d-137-zur"); log(el.value.toUpperCase() === "D-137-ZUR", "replaces a selection with a code", el.value);
    document.execCommand("undo"); await wait(30); log(el.value.toUpperCase() !== "D-137-ZUR", "undo works", el.value);
    el.select(); await wait(30);
    if (q.get("then")) { await type(q.get("then")); }
    const kb = document.querySelector(".aurum-text-keyboard").getBoundingClientRect(); const r = el.getBoundingClientRect();
    log(r.bottom <= kb.top && r.top >= 0, "field above keyboard", [r.top, r.bottom, kb.top]);
    log(document.documentElement.scrollWidth <= innerWidth, "nothing wider than the screen", document.documentElement.scrollWidth);
    const h = parseFloat(getComputedStyle(document.body).paddingBottom); log(Math.abs(h - kb.height) < 1.5, "page leaves the keyboard's height free", [h, kb.height]);
    document.title = lines.some((l) => l.startsWith("BAD")) ? "BAD" : "ALL OK";
    if (q.get("hide")) box.remove();
  }
  run().catch((e) => { box.textContent += "\nERR " + e.message; });
})();
(() => {
  if (!window.__q.get("pad")) return;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let id = 50;
  const key = (t) => [...document.querySelectorAll("[data-number-pad] button")].find((b) => b.textContent === t);
  const send = (type, el, p) => { const r = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: p, pointerType: "touch", clientX: r.x + 9, clientY: r.y + 9 })); };
  (async () => {
    for (let i = 0; i < 80 && !document.querySelector("[data-number-pad]"); i++) { [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Catat pengeluaran"))?.click(); await wait(200); }
    const f = document.querySelector("#pettycash-jumlah");
    for (const d of "1850275") { const el = key(d); const p = id++; send("pointerdown", el, p); setTimeout(() => send("pointerup", el, p), 70); await wait(45); }
    await wait(900);
    document.title = f.value === "1.850.275" ? "OVERLAP OK" : "OVERLAP BAD " + f.value;
  })();
})();
