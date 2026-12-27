import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { KotaData } from "../../utils";
import { buildCity, type City } from "./buildCity";
import { areaOf, type KotaSpot } from "./spots";

const ease = (t: number) => 1 - (1 - Math.min(Math.max(t, 0), 1)) ** 3;

type Frustum = [number, number, number, number];

const PANEL_TOP = 0.4;

export default function KotaScene({
  data,
  spots,
  selected,
  onSelect,
  paused,
  focus,
}: {
  data: KotaData;
  spots: KotaSpot[];
  selected: string;
  onSelect: (key: string) => void;
  paused: boolean;
  focus: string | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({
    paused,
    selected,
    focus,
    onSelect,
    req: () => {},
    highlight: (_k: string) => {},
    zoom: () => {},
  });
  stateRef.current.paused = paused;
  stateRef.current.onSelect = onSelect;

  useEffect(() => {
    const canvas = canvasRef.current;
    const labelsEl = labelsRef.current;
    if (!canvas || !labelsEl) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const nav = navigator as Navigator & { deviceMemory?: number };
    const lowPower = (nav.deviceMemory ?? 4) <= 2 || (navigator.hardwareConcurrency ?? 4) <= 4;
    const gl = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "low-power",
    });
    gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2));
    const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
    let city: City = buildCity(data, spots);
    let labelEls: HTMLDivElement[] = [];
    let selMats: { mesh: THREE.Mesh; mat: THREE.Material | THREE.Material[] }[] = [];
    let rotY = reduce ? 0 : -0.6;
    let restY = 0;
    let introT0 = performance.now();
    let growT0 = introT0;
    let raf = 0;
    let visible = true;
    let last = 0;
    let disposed = false;
    const v3 = new THREE.Vector3();
    const inv = new THREE.Matrix4();

    const makeLabels = () => {
      labelsEl.replaceChildren();
      labelEls = city.labels.map((l) => {
        const el = document.createElement("div");
        el.className =
          "absolute left-0 top-0 whitespace-nowrap rounded-full bg-aurum-surface text-aurum-text text-xs font-bold px-2 py-1 shadow-md";
        el.textContent = l.text;
        if (l.sub) {
          const s = document.createElement("span");
          s.className = "font-semibold text-aurum-text-muted";
          s.textContent = ` ${l.sub}`;
          el.appendChild(s);
        }
        labelsEl.appendChild(el);
        return el;
      });
    };

    const highlight = (key: string) => {
      for (const s of selMats) s.mesh.material = s.mat;
      selMats = [];
      for (const m of city.pick) {
        if (m.userData.key !== key) continue;
        const base = m.material as THREE.MeshLambertMaterial;
        if (!(base instanceof THREE.MeshLambertMaterial)) continue;
        const c = base.clone();
        c.emissive = new THREE.Color(0x2c3600);
        selMats.push({ mesh: m, mat: m.material });
        m.material = c;
      }
      req();
    };

    const fit = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (!w || !h) return;
      gl.setSize(w, h, false);
      cam.position
        .set(1, 0.95, 1)
        .normalize()
        .multiplyScalar(40)
        .add(new THREE.Vector3(0, 2, 0));
      cam.lookAt(0, 2, 0);
      cam.updateMatrixWorld();
      const ext: [number, number, number][] = [
        [-6, -0.4, -5.5],
        [6, -0.4, -5.5],
        [-6, -0.4, 5.5],
        [6, -0.4, 5.5],
        [-6, 8, -5.5],
        [6, 8, -5.5],
        [-6, 3, 5.5],
        [6, 3, 5.5],
      ];
      let x0 = 1e9;
      let x1 = -1e9;
      let y0 = 1e9;
      let y1 = -1e9;
      const rot = new THREE.Matrix4();
      for (let a = -0.3; a <= 0.3; a += 0.15) {
        rot.makeRotationY(a);
        for (const e of ext) {
          v3.set(...e)
            .applyMatrix4(rot)
            .applyMatrix4(cam.matrixWorldInverse);
          x0 = Math.min(x0, v3.x);
          x1 = Math.max(x1, v3.x);
          y0 = Math.min(y0, v3.y);
          y1 = Math.max(y1, v3.y);
        }
      }
      let W = (x1 - x0) * 1.02;
      let H = (y1 - y0) * 1.02;
      const asp = w / h;
      if (W / H < asp) W = H * asp;
      else H = W / asp;
      const mx = (x0 + x1) / 2;
      const my = (y0 + y1) / 2 - H * 0.03;
      full = [mx - W / 2, mx + W / 2, my + H / 2, my - H / 2];
      if (!started) {
        cur = [...full];
        applyFrustum();
        started = true;
      }
      zoom(true);
    };

    let full: Frustum = [-1, 1, 1, -1];
    let cur: Frustum = [-1, 1, 1, -1];
    let from: Frustum = cur;
    let target: Frustum = cur;
    let zoomT0 = 0;
    let started = false;
    const applyFrustum = () => {
      [cam.left, cam.right, cam.top, cam.bottom] = cur;
      cam.updateProjectionMatrix();
    };
    const focusFrustum = (area: string): Frustum => {
      const box = new THREE.Box3();
      city.world.rotation.y = rotY;
      city.world.updateMatrixWorld(true);
      for (const m of city.pick) {
        if (areaOf(String(m.userData.key)) === area) box.expandByObject(m);
      }
      if (box.isEmpty()) return full;
      let fx0 = 1e9;
      let fx1 = -1e9;
      let fy0 = 1e9;
      let fy1 = -1e9;
      for (const x of [box.min.x, box.max.x])
        for (const y of [box.min.y, box.max.y])
          for (const z of [box.min.z, box.max.z]) {
            v3.set(x, y, z).applyMatrix4(cam.matrixWorldInverse);
            fx0 = Math.min(fx0, v3.x);
            fx1 = Math.max(fx1, v3.x);
            fy0 = Math.min(fy0, v3.y);
            fy1 = Math.max(fy1, v3.y);
          }
      const fullW = full[1] - full[0];
      const fullH = full[2] - full[3];
      const asp = fullW / fullH;
      const room = PANEL_TOP;
      let W = Math.max((fx1 - fx0) * 1.3, fullW * 0.3);
      let H = Math.max(((fy1 - fy0) * 1.2) / room, fullH * 0.3);
      if (W / H < asp) W = H * asp;
      else H = W / asp;
      W = Math.min(W, fullW);
      H = Math.min(H, fullH);
      const mx = (fx0 + fx1) / 2;
      const my = (fy0 + fy1) / 2 - H * (0.5 - room / 2);
      return [mx - W / 2, mx + W / 2, my + H / 2, my - H / 2];
    };
    function zoom(instant = false) {
      const f = stateRef.current.focus;
      target = f ? focusFrustum(f) : full;
      from = [...cur];
      zoomT0 = instant ? -1e9 : performance.now();
      req();
    }

    const placeLabels = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      city.world.updateMatrixWorld(true);
      inv.copy(city.world.matrixWorld).invert();
      city.labels.forEach((l, i) => {
        const el = labelEls[i];
        if (!el) return;
        if (l.anchor instanceof THREE.Vector3) v3.copy(l.anchor);
        else l.anchor.getWorldPosition(v3).applyMatrix4(inv);
        v3.y += l.dy;
        v3.applyMatrix4(city.world.matrixWorld).project(cam);
        const f = stateRef.current.focus;
        const hide =
          (f !== null && areaOf(l.key) !== f) || Math.abs(v3.x) > 1.05 || Math.abs(v3.y) > 1.05;
        el.style.visibility = hide ? "hidden" : "visible";
        if (hide) return;
        const ew = el.offsetWidth;
        const eh = el.offsetHeight;
        const x = Math.min(Math.max(((v3.x + 1) / 2) * w - ew / 2, 6), w - ew - 6);
        const y = Math.min(Math.max(((1 - v3.y) / 2) * h - eh, 6), h - eh - 6);
        el.style.transform = `translate(${x}px, ${y}px)`;
      });
    };

    const placeTrucks = (dt: number) => {
      for (const tr of city.trucks) {
        if (tr.moving && dt > 0) tr.t = (tr.t + dt * 0.045) % 1;
        const p = city.path.getPointAt(tr.t);
        const tg = city.path.getTangentAt(tr.t);
        tr.obj.position.set(p.x, 0.04, p.z);
        tr.obj.rotation.y = Math.atan2(-tg.z, tg.x);
      }
    };

    const frame = (now: number) => {
      raf = 0;
      if (disposed) return;
      let busy = false;
      for (const g of city.grows) {
        if (reduce) {
          g.obj.scale.y = 1;
          continue;
        }
        const t = (now - growT0 - g.delay) / 800;
        g.obj.scale.y = Math.max(ease(t), 0.001);
        if (t < 1) busy = true;
      }
      const zt = reduce ? 1 : (now - zoomT0) / 700;
      const ze = ease(zt);
      cur = [0, 1, 2, 3].map((i) => from[i]! + (target[i]! - from[i]!) * ze) as Frustum;
      applyFrustum();
      if (zt < 1) busy = true;
      if (!reduce && now - introT0 < 1500) {
        rotY = -0.6 + (0.6 + restY) * ease((now - introT0) / 1500);
        busy = true;
      }
      const live = !stateRef.current.paused && !reduce;
      const dt = live && last ? Math.min((now - last) / 1000, 0.1) : 0;
      placeTrucks(dt);
      if (live && city.pulse) city.pulse.scale.setScalar(1 + 0.25 * Math.sin(now / 300));
      if (live && city.trucks.some((t) => t.moving)) busy = true;
      last = now;
      city.world.rotation.y = rotY;
      gl.render(city.scene, cam);
      placeLabels();
      if (busy && visible) {
        if (live && lowPower) window.setTimeout(req, 33);
        else req();
      }
    };
    function req() {
      if (!raf && !disposed) raf = requestAnimationFrame(frame);
    }
    stateRef.current.req = () => {
      last = 0;
      req();
    };
    stateRef.current.highlight = highlight;
    stateRef.current.zoom = () => zoom();

    const rebuild = () => {
      for (const s of selMats) s.mesh.material = s.mat;
      selMats = [];
      city.dispose();
      city = buildCity(data, spots);
      makeLabels();
      growT0 = -1e9;
      highlight(stateRef.current.selected);
      req();
    };

    makeLabels();
    fit();
    highlight(stateRef.current.selected);

    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    const io = new IntersectionObserver((es) => {
      visible = !!es[0]?.isIntersecting && !document.hidden;
      if (visible) stateRef.current.req();
    });
    io.observe(canvas);
    const onVis = () => {
      visible = !document.hidden;
      if (visible) stateRef.current.req();
    };
    document.addEventListener("visibilitychange", onVis);
    const mo = new MutationObserver(rebuild);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    const ray = new THREE.Raycaster();
    let down: { x: number; y: number; t: number; r: number; moved: boolean } | null = null;
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY, t: performance.now(), r: rotY, moved: false };
      introT0 = -1e9;
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      const dx = e.clientX - down.x;
      if (Math.abs(dx) > 6) down.moved = true;
      if (down.moved) {
        rotY = Math.min(Math.max(down.r + dx * 0.008, -0.5), 0.5);
        restY = rotY;
        req();
      }
    };
    const onUp = (e: PointerEvent) => {
      const d = down;
      down = null;
      if (!d || d.moved || Math.abs(e.clientY - d.y) > 8 || performance.now() - d.t > 600) return;
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(
        new THREE.Vector2(
          ((e.clientX - r.left) / r.width) * 2 - 1,
          -((e.clientY - r.top) / r.height) * 2 + 1,
        ),
        cam,
      );
      const hit = ray.intersectObjects(city.pick, false)[0];
      const key = hit?.object.userData.key;
      if (typeof key === "string") stateRef.current.onSelect(key);
    };
    const onCancel = () => {
      down = null;
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onCancel);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      for (const s of selMats) s.mesh.material = s.mat;
      city.dispose();
      gl.dispose();
      gl.forceContextLoss();
    };
  }, [data, spots]);

  useEffect(() => {
    stateRef.current.selected = selected;
    stateRef.current.highlight(selected);
  }, [selected]);

  useEffect(() => {
    stateRef.current.paused = paused;
    stateRef.current.req();
  }, [paused]);

  useEffect(() => {
    stateRef.current.focus = focus;
    stateRef.current.zoom();
  }, [focus]);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="block w-full h-full cursor-grab touch-pan-y"
        aria-label="Kota Deera 3D. Sentuh bangunan untuk melihat angkanya."
      />
      <div ref={labelsRef} className="absolute inset-0 pointer-events-none" aria-hidden="true" />
    </>
  );
}
