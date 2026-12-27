import * as THREE from "three";
import type { KotaData } from "../../utils";
import type { KotaSpot } from "./spots";

export interface CityLabel {
  key: string;
  text: string;
  sub: string;
  anchor: THREE.Object3D | THREE.Vector3;
  dy: number;
}

export interface City {
  scene: THREE.Scene;
  world: THREE.Group;
  pick: THREE.Mesh[];
  labels: CityLabel[];
  grows: { obj: THREE.Object3D; delay: number }[];
  path: THREE.CatmullRomCurve3;
  trucks: { obj: THREE.Group; t: number; moving: boolean }[];
  pulse: THREE.Mesh | null;
  dispose: () => void;
}

function rgbVar(name: string, fallback: string): THREE.Color {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const parts = raw.split(/\s+/).map(Number);
  if (parts.length >= 3 && parts.every((n) => Number.isFinite(n))) {
    return new THREE.Color(`rgb(${parts[0]}, ${parts[1]}, ${parts[2]})`);
  }
  return new THREE.Color(fallback);
}

function boxG(w: number, h: number, d: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  return g;
}

function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (ctx) draw(ctx);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildCity(data: KotaData, spots: KotaSpot[]): City {
  const isDark = document.documentElement.classList.contains("dark");
  const C = {
    board: rgbVar("--surface-raised", "#f7f7f9"),
    border: rgbVar("--border-strong", "#cdcdd5"),
    text: rgbVar("--text", "#15161a"),
    accent: rgbVar("--accent", "#15161a"),
    lime: rgbVar("--lime", "#ddf25c"),
    sky: rgbVar("--sky", "#bfe3ff"),
    peach: rgbVar("--peach", "#ffcdae"),
    lilac: rgbVar("--lilac", "#dcd0ff"),
    danger: rgbVar("--danger", "#bf3429"),
    white: new THREE.Color(isDark ? "#e9e9ee" : "#ffffff"),
    ink: new THREE.Color("#2a2c33"),
    tree: new THREE.Color("#66d691"),
    trunk: new THREE.Color("#9a7b5f"),
    kardus: new THREE.Color("#e3c79a"),
  };
  const grass = C.board.clone().lerp(C.lime, isDark ? 0.18 : 0.35);

  const scene = new THREE.Scene();
  const world = new THREE.Group();
  scene.add(world);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8a96, 2.3));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(5, 12, 7);
  scene.add(sun);

  const disposables: { dispose: () => void }[] = [];
  const mats = new Map<string, THREE.MeshLambertMaterial>();
  const mat = (c: THREE.Color) => {
    const k = c.getHexString();
    let m = mats.get(k);
    if (!m) {
      m = new THREE.MeshLambertMaterial({ color: c });
      mats.set(k, m);
      disposables.push(m);
    }
    return m;
  };
  const edgeMat = new THREE.LineBasicMaterial({ color: C.text, transparent: true, opacity: 0.14 });
  disposables.push(edgeMat);
  const pick: THREE.Mesh[] = [];
  const labels: CityLabel[] = [];
  const grows: City["grows"] = [];

  const mesh = (
    geo: THREE.BufferGeometry,
    m: THREE.Color | THREE.Material,
    x: number,
    y: number,
    z: number,
    key: string | null,
    parent: THREE.Object3D = world,
  ) => {
    disposables.push(geo);
    const material = m instanceof THREE.Color ? mat(m) : m;
    const obj = new THREE.Mesh(geo, material);
    obj.position.set(x, y, z);
    if (key) {
      obj.userData.key = key;
      pick.push(obj);
    }
    parent.add(obj);
    return obj;
  };
  const edges = (o: THREE.Mesh) => {
    const g = new THREE.EdgesGeometry(o.geometry);
    disposables.push(g);
    o.add(new THREE.LineSegments(g, edgeMat));
    return o;
  };
  const windowMat = (base: THREE.Color, rows: number) => {
    const t = canvasTexture(64, 64, (g) => {
      g.fillStyle = `#${base.getHexString()}`;
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = "rgba(255,255,255,0.72)";
      for (let y = 8; y < 64; y += 16) for (let x = 8; x < 64; x += 16) g.fillRect(x, y, 8, 9);
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1, Math.max(1, rows));
    const m = new THREE.MeshLambertMaterial({ map: t });
    disposables.push(t, m);
    return m;
  };
  const spotName = (key: string) => spots.find((s) => s.key === key);

  edges(mesh(new THREE.BoxGeometry(12, 0.4, 11), C.board, 0, -0.2, 0, null));
  mesh(new THREE.BoxGeometry(5.4, 0.02, 3.4), grass, -3.1, 0.01, 2.4, null);

  const RX = 0.6;
  const RZ = -0.9;
  const RW = 5;
  const RH = 5.8;
  const RT = 0.7;
  const rr = (p: THREE.Path, x: number, y: number, w: number, h: number, r: number) => {
    p.moveTo(x + r, y);
    p.lineTo(x + w - r, y);
    p.quadraticCurveTo(x + w, y, x + w, y + r);
    p.lineTo(x + w, y + h - r);
    p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    p.lineTo(x + r, y + h);
    p.quadraticCurveTo(x, y + h, x, y + h - r);
    p.lineTo(x, y + r);
    p.quadraticCurveTo(x, y, x + r, y);
  };
  const shape = new THREE.Shape();
  rr(shape, RX, RZ, RW, RH, 1.2);
  const hole = new THREE.Path();
  rr(hole, RX + RT, RZ + RT, RW - 2 * RT, RH - 2 * RT, 0.6);
  shape.holes.push(hole);
  const roadMat = new THREE.MeshLambertMaterial({ color: C.border, side: THREE.DoubleSide });
  disposables.push(roadMat);
  const road = mesh(new THREE.ShapeGeometry(shape, 8), roadMat, 0, 0.02, 0, null);
  road.rotation.x = Math.PI / 2;

  const cx = RX + RW / 2;
  const cz = RZ + RH / 2;
  const hw = RW / 2 - RT / 2;
  const hh = RH / 2 - RT / 2;
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    pts.push(
      new THREE.Vector3(
        cx + Math.sign(c) * Math.min(Math.abs(c) * hw * 1.6, hw),
        0,
        cz + Math.sign(s) * Math.min(Math.abs(s) * hh * 1.6, hh),
      ),
    );
  }
  const path = new THREE.CatmullRomCurve3(pts, true);
  const dashG = new THREE.BoxGeometry(0.18, 0.02, 0.05);
  for (let i = 0; i < 40; i++) {
    const p = path.getPointAt(i / 40);
    const t = path.getTangentAt(i / 40);
    mesh(dashG, C.white, p.x, 0.035, p.z, null).rotation.y = Math.atan2(-t.z, t.x);
  }

  const topQty = data.products[0]?.qty || 1;
  data.products.forEach((p, i) => {
    const h = 0.8 + (p.qty / topQty) * 3.6;
    const key = `produk:${i}`;
    const tower = edges(
      mesh(
        boxG(0.95, h, 0.95),
        windowMat(i === 0 ? C.lime : C.sky, Math.round(h * 1.6)),
        -5 + i * 1.12,
        0,
        -3.7,
        key,
      ),
    );
    grows.push({ obj: tower, delay: i * 90 });
    if (i === 0) {
      mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.7), C.ink, 0, h + 0.35, 0, key, tower);
      mesh(new THREE.BoxGeometry(0.4, 0.24, 0.02), C.danger, 0.2, h + 0.58, 0, key, tower);
      labels.push({
        key,
        text: p.kode,
        sub: spotName(key)?.value ?? "",
        anchor: tower,
        dy: h + 0.9,
      });
    }
  });

  const gud = new THREE.Group();
  gud.position.set(3.1, 0, -3.5);
  world.add(gud);
  edges(mesh(boxG(4.4, 1.9, 2.4), C.peach, 0, 0, 0, "gudang", gud));
  edges(mesh(boxG(4.6, 0.18, 2.6), C.white, 0, 1.9, 0, "gudang", gud));
  for (let i = 0; i < 3; i++) {
    mesh(
      new THREE.BoxGeometry(0.95, 1.05, 0.03),
      C.white,
      -1.35 + i * 1.35,
      0.55,
      1.21,
      "gudang",
      gud,
    );
    mesh(
      new THREE.BoxGeometry(0.7, 0.35, 0.02),
      C.ink,
      -1.35 + i * 1.35,
      2.15,
      0.6,
      "gudang",
      gud,
    ).rotation.x = -0.35;
  }
  labels.push({
    key: "gudang",
    text: "Gudang",
    sub: spotName("gudang")?.value ?? "",
    anchor: gud,
    dy: 3.5,
  });
  const nBox = data.stock.sku > 0 ? Math.min(12, Math.max(1, Math.round(data.stock.sku / 4))) : 0;
  const kardusG = new THREE.BoxGeometry(0.42, 0.32, 0.42);
  for (let i = 0; i < nBox; i++) {
    edges(
      mesh(
        kardusG,
        C.kardus,
        0.2 + (i % 3) * 0.46,
        0.16 + Math.floor(i / 6) * 0.33,
        -2.5 + (Math.floor(i / 3) % 2) * 0.46,
        "gudang",
      ),
    );
  }

  const kantor = new THREE.Group();
  kantor.position.set(-0.6, 0, -1.4);
  world.add(kantor);
  edges(mesh(boxG(1.1, 1.3, 1), windowMat(C.lilac, 2), 0, 0, 0, "kantor", kantor));
  mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.6), C.ink, 0.4, 1.6, 0, "kantor", kantor);
  mesh(new THREE.BoxGeometry(0.34, 0.2, 0.02), C.lime, 0.58, 1.8, 0, "kantor", kantor);

  const maxRev = Math.max(1, ...data.markets.map((m) => m.revenue));
  const shopPos: [number, number][] = [
    [-4.3, 1.1],
    [-1.7, 1.1],
    [-3.2, -1.5],
  ];
  const shopCol = [C.peach, C.lime, C.sky];
  data.markets.slice(0, 3).forEach((m, i) => {
    const key = `pasar:${m.key}`;
    const [x, z] = shopPos[i]!;
    const col = shopCol[i]!;
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    world.add(g);
    const h = 0.9 + (m.revenue / maxRev) * 1.7;
    edges(mesh(boxG(2.2, h, 1.6), windowMat(C.white, Math.round(h * 1.4)), 0, 0, 0, key, g));
    edges(mesh(boxG(2.4, 0.2, 1.8), col, 0, h, 0, key, g));
    const stripe = canvasTexture(64, 8, (c) => {
      for (let s = 0; s < 8; s++) {
        c.fillStyle = s % 2 ? "#ffffff" : `#${col.getHexString()}`;
        c.fillRect(s * 8, 0, 8, 8);
      }
    });
    const awMat = new THREE.MeshLambertMaterial({ map: stripe });
    disposables.push(stripe, awMat);
    mesh(new THREE.BoxGeometry(2.3, 0.06, 0.6), awMat, 0, 0.95, 1.05, key, g).rotation.x = 0.35;
    mesh(new THREE.BoxGeometry(0.5, 0.7, 0.02), C.ink, 0, 0.35, 0.81, key, g);
    for (const px of [-0.7, 0.7])
      mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 6), C.ink, px, 0.4, 1.55, key, g);
    const bar = new THREE.CylinderGeometry(0.02, 0.02, 1.5, 6);
    bar.rotateZ(Math.PI / 2);
    mesh(bar, C.ink, 0, 0.78, 1.55, key, g);
    [C.lilac, C.sky, C.peach, col, C.ink].forEach((c, j) =>
      mesh(new THREE.ConeGeometry(0.13, 0.5, 8), c, -0.5 + j * 0.25, 0.5, 1.55, key, g),
    );
    if (m.bep && m.perDay > 0 && m.bep.omsetBep > 0) {
      const f = Math.min(m.bep.omsetBep / m.perDay, 1.1);
      const bandMat = new THREE.MeshLambertMaterial({
        color: f <= 1 ? C.lime : C.danger,
        transparent: true,
        opacity: 0.9,
      });
      disposables.push(bandMat);
      mesh(new THREE.BoxGeometry(2.36, 0.07, 1.76), bandMat, 0, h * f, 0, key, g);
    }
    grows.push({ obj: g, delay: 200 + i * 80 });
    labels.push({ key, text: m.label, sub: spotName(key)?.value ?? "", anchor: g, dy: h + 0.55 });
  });

  const ring = new THREE.Group();
  ring.position.set(-4.4, 0.08, 3.9);
  world.add(ring);
  let a0 = 0;
  const shares = [...(data.gudang ? [data.gudang] : []), ...data.markets].filter(
    (m) => m.share > 0,
  );
  const ringCol = [C.sky, C.peach, C.lime, C.lilac];
  if (shares.length === 0) {
    mesh(new THREE.TorusGeometry(0.72, 0.24, 8, 32), C.border, 0, 0, 0, "donat", ring).rotation.x =
      -Math.PI / 2;
  }
  shares.forEach((m, i) => {
    const arc = m.share * Math.PI * 2;
    const t = mesh(
      new THREE.TorusGeometry(0.72, 0.24, 8, 32, Math.max(arc - 0.04, 0.02)),
      ringCol[i % 4]!,
      0,
      0,
      0,
      "donat",
      ring,
    );
    t.rotation.x = -Math.PI / 2;
    t.rotation.z = a0;
    a0 += arc;
  });

  const pg = new THREE.Group();
  pg.position.set(-1.7, 0, 3.9);
  world.add(pg);
  edges(mesh(boxG(2, 1, 1.5), C.lilac, 0, 0, 0, "produksi", pg));
  const saw = new THREE.CylinderGeometry(0.45, 0.45, 1.5, 3);
  saw.rotateZ(Math.PI / 2);
  for (let i = 0; i < 3; i++)
    mesh(saw.clone(), C.white, -0.66 + i * 0.66, 1.18, 0, "produksi", pg).rotation.x = Math.PI / 2;
  disposables.push(saw);
  labels.push({
    key: "produksi",
    text: "Potong dan jahit",
    sub: spotName("produksi")?.value ?? "",
    anchor: pg,
    dy: 2,
  });
  const rollG = new THREE.CylinderGeometry(0.16, 0.16, 0.9, 14);
  rollG.rotateZ(Math.PI / 2);
  const nRoll = Math.min(5, Math.max(2, data.production.batch + 2));
  [C.lilac, C.peach, C.sky, C.lime, C.lilac].slice(0, nRoll).forEach((c, i) => {
    mesh(
      i === 0 ? rollG : rollG.clone(),
      c,
      0.15,
      0.16 + (i > 2 ? 0.3 : 0),
      2.95 + (i % 3) * 0.34 - (i > 2 ? 0.17 : 0),
      "produksi",
    );
  });

  const bank = new THREE.Group();
  bank.position.set(-0.2, 0, 2);
  world.add(bank);
  edges(mesh(boxG(1, 0.75, 0.9), C.white, 0, 0, 0, "keuangan", bank));
  const roof = new THREE.ConeGeometry(0.75, 0.35, 4);
  roof.rotateY(Math.PI / 4);
  mesh(roof, C.lime, 0, 0.92, 0, "keuangan", bank);
  for (const px of [-0.3, 0, 0.3])
    mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 8), C.border, px, 0.32, 0.5, "keuangan", bank);

  const houseCol = [C.sky, C.peach, C.lilac, C.lime, C.sky, C.peach];
  const nHouse =
    data.customers.total > 0 ? Math.min(6, Math.max(1, Math.ceil(data.customers.total / 50))) : 1;
  const roofG = new THREE.ConeGeometry(0.55, 0.45, 4);
  roofG.rotateY(Math.PI / 4);
  for (let i = 0; i < nHouse; i++) {
    const g = new THREE.Group();
    g.position.set(cx - 1.05 + (i % 2) * 2.1, 0, cz - 1.8 + Math.floor(i / 2) * 1.8);
    world.add(g);
    edges(mesh(boxG(0.7, 0.55, 0.7), C.white, 0, 0, 0, "pelanggan", g));
    mesh(i === 0 ? roofG : roofG.clone(), houseCol[i]!, 0, 0.77, 0, "pelanggan", g);
    mesh(new THREE.BoxGeometry(0.18, 0.3, 0.02), C.ink, 0, 0.15, 0.36, "pelanggan", g);
    grows.push({ obj: g, delay: 300 + i * 60 });
  }
  labels.push({
    key: "pelanggan",
    text: "Pelanggan",
    sub: spotName("pelanggan")?.value ?? "",
    anchor: new THREE.Vector3(cx, 0, cz),
    dy: 1.2,
  });

  const trucks: City["trucks"] = [];
  const nTruck = Math.min(2, data.pendingTransfers);
  const truckCols = [C.danger, C.sky];
  for (let i = 0; i < Math.max(1, nTruck); i++) {
    const g = new THREE.Group();
    world.add(g);
    mesh(boxG(0.7, 0.45, 0.38), C.white, -0.12, 0.08, 0, "kiriman", g);
    mesh(boxG(0.28, 0.36, 0.36), truckCols[i]!, 0.38, 0.08, 0, "kiriman", g);
    const wheel = new THREE.CylinderGeometry(0.08, 0.08, 0.42, 10);
    wheel.rotateX(Math.PI / 2);
    for (const wx of [-0.3, 0.35]) mesh(wheel.clone(), C.ink, wx, 0.08, 0, null, g);
    disposables.push(wheel);
    trucks.push({ obj: g, t: i * 0.5 + 0.08, moving: nTruck > 0 });
  }

  const board = new THREE.Group();
  board.position.set(3.1, 2.08, -3.5);
  world.add(board);
  for (const px of [-0.45, 0.45])
    mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6), C.ink, px, 0.4, 0, "prakiraan", board);
  edges(mesh(new THREE.BoxGeometry(1.4, 0.6, 0.06), C.sky, 0, 1.05, 0, "prakiraan", board));
  const arrow = new THREE.ConeGeometry(0.12, 0.3, 3);
  arrow.rotateZ(-Math.PI / 2);
  mesh(arrow, C.ink, 0.2, 1.08, 0.05, "prakiraan", board);

  const etalase = new THREE.Group();
  etalase.position.set(5.3, 0, -1.5);
  world.add(etalase);
  edges(mesh(boxG(1, 0.8, 0.7), C.white, 0, 0, 0, "katalog", etalase));
  mesh(new THREE.BoxGeometry(0.8, 0.5, 0.03), C.peach, 0, 0.42, 0.36, "katalog", etalase);
  mesh(new THREE.ConeGeometry(0.12, 0.4, 8), C.lilac, -0.2, 0.42, 0.42, "katalog", etalase);
  mesh(new THREE.ConeGeometry(0.12, 0.4, 8), C.sky, 0.2, 0.42, 0.42, "katalog", etalase);
  edges(mesh(boxG(1.1, 0.12, 0.8), C.peach, 0, 0.8, 0, "katalog", etalase));

  const arsip = new THREE.Group();
  arsip.position.set(-5.3, 0, -1.6);
  world.add(arsip);
  edges(mesh(boxG(0.8, 0.9, 0.8), C.lilac, 0, 0, 0, "riwayat", arsip));
  for (let i = 0; i < 3; i++)
    mesh(
      new THREE.BoxGeometry(0.6, 0.06, 0.02),
      C.white,
      0,
      0.25 + i * 0.22,
      0.41,
      "riwayat",
      arsip,
    );

  const treeG = new THREE.IcosahedronGeometry(0.32, 0);
  const trunkG = new THREE.CylinderGeometry(0.05, 0.06, 0.3, 5);
  for (const [x, z] of [
    [-5.5, -0.6],
    [-0.3, -2.6],
    [5.6, 1],
    [5.6, 3.4],
    [-5.6, 4.9],
    [-2.2, 5.1],
    [0.3, 5.1],
    [2, 5.2],
    [4.6, 5.2],
  ] as [number, number][]) {
    mesh(trunkG, C.trunk, x, 0.15, z, null);
    mesh(treeG, C.tree, x, 0.5, z, null);
  }

  let pulse: THREE.Mesh | null = null;
  if (data.days.length >= 2) {
    const roll = data.days.map((_, i) => {
      const w = data.days.slice(Math.max(0, i - 6), i + 1);
      return w.reduce((s, d) => s + d.revenue, 0) / w.length;
    });
    const hi = Math.max(...roll);
    const lo = Math.min(...roll);
    const span = hi - lo || 1;
    const last = roll.length - 1;
    const linePts = roll.map(
      (v, i) => new THREE.Vector3(-5.6 + (i * 11.2) / last, 5.4 + ((v - lo) / span) * 2, -5.2),
    );
    const curve = new THREE.CatmullRomCurve3(linePts, false, "centripetal");
    mesh(new THREE.TubeGeometry(curve, 120, 0.06, 6), C.accent, 0, 0, 0, null);
    const hit = new THREE.MeshBasicMaterial({ visible: false });
    disposables.push(hit);
    mesh(new THREE.TubeGeometry(curve, 60, 0.4, 4), hit, 0, 0, 0, "tren");
    const end = linePts[last]!;
    pulse = mesh(new THREE.SphereGeometry(0.16, 12, 8), C.danger, end.x, end.y, end.z, "tren");
    labels.push({
      key: "tren",
      text: "Tren omset",
      sub: spotName("tren")?.value ?? "",
      anchor: end.clone(),
      dy: 0.35,
    });
  }

  return {
    scene,
    world,
    pick,
    labels,
    grows,
    path,
    trucks,
    pulse,
    dispose: () => {
      for (const d of disposables) d.dispose();
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh && o.geometry) o.geometry.dispose();
      });
    },
  };
}
