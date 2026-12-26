import { describe, expect, it } from "vitest";
import {
  buildGeocodeQuery,
  buildGmapsPlaceUrl,
  buildRencanaShareText,
  distinctDaerahList,
  filterToko,
  fmtJarak,
  isGoogleMapsLink,
  latestItemByKode,
  mapStyles,
  parseGoogleMapsUrlLocal,
  parseSosmed,
  STATUS_LABEL,
  sortRencana,
  summarizeByDaerah,
  summarizeRencana,
  summarizeTokoItems,
  tokoAutoGeocodeQueue,
  tokoNeedingGeocode,
  tokoWithLocation,
} from "./utils";

function item(kode, status, created_at) {
  return { id: `${kode}-${created_at}`, kode, status, created_at };
}

describe("latestItemByKode", () => {
  it("ambil item dengan created_at terbesar per kode", () => {
    const items = [
      item("D-01", "tidak_dipilih", "2026-10-01T00:00:00Z"),
      item("D-01", "dipilih", "2026-10-15T00:00:00Z"),
      item("D-02", "pending", "2026-10-05T00:00:00Z"),
    ];
    const map = latestItemByKode(items as never);
    expect(map.get("D-01")!.status).toBe("dipilih");
    expect(map.get("D-02")!.status).toBe("pending");
    expect(map.size).toBe(2);
  });

  it("list kosong menghasilkan map kosong", () => {
    expect(latestItemByKode([]).size).toBe(0);
    expect(latestItemByKode(undefined).size).toBe(0);
  });
});

describe("summarizeTokoItems", () => {
  const items = [
    item("D-01", "dipilih", "2026-10-01T00:00:00Z"),
    item("D-02", "tidak_dipilih", "2026-10-01T00:00:00Z"),
    item("D-03", "pending", "2026-10-01T00:00:00Z"),
  ];
  const products = [
    { kode: "D-01", nama: "A" },
    { kode: "D-02", nama: "B" },
    { kode: "D-03", nama: "C" },
    { kode: "D-04", nama: "D (belum dikirim)" },
  ];

  it("hitung counts dikirim/dipilih/tidakDipilih/pending/belumDikirim dgn benar", () => {
    const summary = summarizeTokoItems(items as never, products);
    expect(summary.counts).toEqual({
      dikirim: 3,
      dipilih: 1,
      tidakDipilih: 1,
      pending: 1,
      belumDikirim: 1,
    });
    expect(summary.belumDikirim[0].kode).toBe("D-04");
  });

  it("kode yang sama dikirim ulang (resend setelah tidak_dipilih) — status terbaru menang", () => {
    const resent = [...items, item("D-02", "pending", "2026-10-20T00:00:00Z")];
    const summary = summarizeTokoItems(resent as never, products);
    expect(summary.counts.tidakDipilih).toBe(0);
    expect(summary.counts.pending).toBe(2);
  });

  it("list items kosong -> semua produk masuk belumDikirim", () => {
    const summary = summarizeTokoItems([], products);
    expect(summary.counts.dikirim).toBe(0);
    expect(summary.counts.belumDikirim).toBe(4);
  });
});

describe("STATUS_LABEL", () => {
  it("punya label utk semua status yang dipakai", () => {
    expect(STATUS_LABEL.dipilih).toBe("Dipilih");
    expect(STATUS_LABEL.tidak_dipilih).toBe("Tidak Dipilih");
    expect(STATUS_LABEL.pending).toBe("Menunggu");
  });
});

describe("distinctDaerahList", () => {
  it("daerah unik terurut A-Z, kosong/null diabaikan", () => {
    const toko = [
      { daerah: "Sidoarjo" },
      { daerah: "Surabaya" },
      { daerah: "Sidoarjo" },
      { daerah: null },
      { daerah: "" },
    ];
    expect(distinctDaerahList(toko as never)).toEqual(["Sidoarjo", "Surabaya"]);
  });

  it("list kosong -> []", () => {
    expect(distinctDaerahList([])).toEqual([]);
  });
});

describe("summarizeByDaerah", () => {
  const toko = [
    { daerah: "Sidoarjo", status_approach: "sudah", kesan: "tertarik" },
    { daerah: "Sidoarjo", status_approach: "sudah", kesan: "belum_tertarik" },
    { daerah: "Sidoarjo", status_approach: "belum" },
    { daerah: "Surabaya", status_approach: "sudah", kesan: "tertarik" },
    { daerah: null, status_approach: "belum" },
  ];

  it("grup per daerah dgn hitungan sudahApproach/tertarik/belumTertarik/belumApproach", () => {
    const summary = summarizeByDaerah(toko as never);
    const sidoarjo = summary.find((g) => g.daerah === "Sidoarjo");
    expect(sidoarjo).toEqual({
      daerah: "Sidoarjo",
      total: 3,
      sudahApproach: 2,
      tertarik: 1,
      belumTertarik: 1,
      belumApproach: 1,
    });
  });

  it("toko tanpa daerah masuk grup 'Belum Ditentukan', selalu di akhir", () => {
    const summary = summarizeByDaerah(toko as never);
    expect(summary[summary.length - 1].daerah).toBe("Belum Ditentukan");
  });

  it("list kosong -> []", () => {
    expect(summarizeByDaerah([])).toEqual([]);
  });
});

describe("buildGeocodeQuery", () => {
  it("pakai alamat + daerah + Indonesia kalau semua terisi", () => {
    const q = buildGeocodeQuery({
      nama: "UD Putra Toserba",
      alamat: "Jl. Mawar No. 1",
      daerah: "Sidoarjo",
    });
    expect(q).toBe("Jl. Mawar No. 1, Sidoarjo, Indonesia");
  });

  it("fallback ke nama toko kalau alamat kosong", () => {
    const q = buildGeocodeQuery({ nama: "Hara Boutique", alamat: "", daerah: "Surabaya" });
    expect(q).toBe("Hara Boutique, Surabaya, Indonesia");
  });

  it("tidak duplikasi daerah kalau sudah disebut di alamat", () => {
    const q = buildGeocodeQuery({ nama: "Toko X", alamat: "Jl. A, Sidoarjo", daerah: "Sidoarjo" });
    expect(q).toBe("Jl. A, Sidoarjo, Indonesia");
  });

  it("minimal nama + Indonesia kalau alamat & daerah kosong", () => {
    expect(buildGeocodeQuery({ nama: "Toko Y" })).toBe("Toko Y, Indonesia");
  });
});

describe("tokoWithLocation / tokoNeedingGeocode", () => {
  const toko = [
    { id: "1", lat: -7.2, lng: 112.7, alamat: "A" },
    { id: "2", lat: null, lng: null, alamat: "B" },
    { id: "3", lat: null, lng: null, alamat: "", daerah: "" },
    { id: "4", lat: null, lng: null, daerah: "Sidoarjo" },
  ];

  it("tokoWithLocation hanya toko yg lat+lng terisi", () => {
    expect(tokoWithLocation(toko as never).map((t) => t.id)).toEqual(["1"]);
  });

  it("tokoNeedingGeocode: belum ada lat/lng TAPI punya alamat atau daerah", () => {
    expect(tokoNeedingGeocode(toko as never).map((t) => t.id)).toEqual(["2", "4"]);
  });

  it("list kosong -> []", () => {
    expect(tokoWithLocation([])).toEqual([]);
    expect(tokoNeedingGeocode([])).toEqual([]);
  });
});

import { buildGmapsDirUrl } from "./utils";

describe("buildGmapsDirUrl", () => {
  it("null kalau tidak ada stop", () => {
    expect(buildGmapsDirUrl(null, [])).toBeNull();
  });
  it("1 stop: destination saja; origin opsional", () => {
    const u = new URL(buildGmapsDirUrl(null, [{ lat: 1, lng: 2 }]) as never);
    expect(u.searchParams.get("destination")).toBe("1,2");
    expect(u.searchParams.has("origin")).toBe(false);
    expect(u.searchParams.has("waypoints")).toBe(false);
  });
  it("beberapa stop: terakhir = destination, sisanya waypoints urut", () => {
    const u = new URL(
      buildGmapsDirUrl({ lat: 0, lng: 0 }, [
        { lat: 1, lng: 1 },
        { lat: 2, lng: 2 },
        { lat: 3, lng: 3 },
      ]) as never,
    );
    expect(u.searchParams.get("origin")).toBe("0,0");
    expect(u.searchParams.get("destination")).toBe("3,3");
    expect(u.searchParams.get("waypoints")).toBe("1,1|2,2");
  });
});

import {
  buildTokoPayloadFromPlace,
  clusterPoints,
  guessDaerahFromAddress,
  isDuplicateToko,
} from "./utils";

describe("guessDaerahFromAddress", () => {
  it("ambil kota/kabupaten sebelum provinsi, buang prefix Kota/Kabupaten", () => {
    expect(
      guessDaerahFromAddress(
        "Jl. A No.1, Kec. Tegal Tim., Kota Tegal, Jawa Tengah 52121, Indonesia",
      ),
    ).toBe("Tegal");
    expect(guessDaerahFromAddress("Jl. B, Kabupaten Indramayu, Jawa Barat 45211, Indonesia")).toBe(
      "Indramayu",
    );
  });
  it('"" kalau tidak yakin (kecamatan/jalan/terlalu pendek)', () => {
    expect(guessDaerahFromAddress("Jl. A, Kec. X, Jawa Tengah, Indonesia")).toBe("");
    expect(guessDaerahFromAddress("Tegal")).toBe("");
    expect(guessDaerahFromAddress(null)).toBe("");
  });
});

describe("isDuplicateToko", () => {
  const list = [
    { nama: "UD Putra Toserba", lat: -6.9, lng: 109.1 },
    { nama: "Lain", lat: null, lng: null },
  ];
  it("nama sama (abaikan spasi/tanda baca/huruf besar)", () => {
    expect(isDuplicateToko({ nama: "ud putra-toserba", lat: 0, lng: 0 }, list as never)).toBe(true);
  });
  it("titik < 50 m dianggap duplikat, jauh tidak", () => {
    expect(isDuplicateToko({ nama: "Beda", lat: -6.90001, lng: 109.10001 }, list as never)).toBe(
      true,
    );
    expect(isDuplicateToko({ nama: "Beda", lat: -6.91, lng: 109.1 }, list as never)).toBe(false);
  });
});

describe("buildTokoPayloadFromPlace", () => {
  it("tanpa detail: status belum, catatan sumber saja", () => {
    const p = buildTokoPayloadFromPlace({
      nama: "T",
      alamat: "Jl. A, Kec. B, Kota Tegal, Jawa Tengah, Indonesia",
    });
    expect(p).toMatchObject({
      nama: "T",
      daerah: "Tegal",
      no_hp: "",
      status_approach: "belum",
      catatan: "Dari Google Maps.",
    });
  });
  it("dengan detail: telp, rating, website, jam buka masuk", () => {
    const p = buildTokoPayloadFromPlace(
      { nama: "T", alamat: "x" },
      {
        noHp: "0812",
        rating: 4.5,
        ratingCount: 9,
        website: "https://t.id",
        jamBuka: ["Senin: 08-17"],
      },
    );
    expect(p.no_hp).toBe("0812");
    expect(p.catatan).toContain("Rating Google: 4.5 (9 ulasan)");
    expect(p.catatan).toContain("Website: https://t.id");
    expect(p.catatan).toContain("Jam buka:\nSenin: 08-17");
  });
});

describe("clusterPoints", () => {
  const pts = [
    { id: 1, lat: -6.9, lng: 109.1 },
    { id: 2, lat: -6.9001, lng: 109.1001 },
    { id: 3, lat: -2, lng: 118 },
  ];
  it("zoom rendah: titik berdekatan digabung; jauh tetap terpisah; pusat = rata-rata", () => {
    const c = clusterPoints(pts, 5);
    expect(c).toHaveLength(2);
    const big = c.find((x) => x.items.length === 2);
    expect(big!.lat).toBeCloseTo(-6.90005, 4);
  });
  it("zoom tinggi: semua terpisah; input kosong aman", () => {
    expect(clusterPoints(pts, 20)).toHaveLength(3);
    expect(clusterPoints([], 5)).toEqual([]);
    expect(clusterPoints(null, 5)).toEqual([]);
  });
});

describe("parseSosmed", () => {
  it("IG/TikTok satu handle → dua akun", () => {
    expect(parseSosmed("IG/TikTok @alisha.fancyshop")).toEqual([
      {
        platform: "instagram",
        handle: "alisha.fancyshop",
        url: "https://instagram.com/alisha.fancyshop",
      },
      {
        platform: "tiktok",
        handle: "alisha.fancyshop",
        url: "https://www.tiktok.com/@alisha.fancyshop",
      },
    ]);
  });
  it("IG saja, handle berakhiran titik dibuang", () => {
    expect(parseSosmed("IG @moslemhouse_.")).toEqual([
      { platform: "instagram", handle: "moslemhouse_", url: "https://instagram.com/moslemhouse_" },
    ]);
  });
  it("beberapa akun dipisah koma & link", () => {
    const r = parseSosmed("IG @a_toko, TikTok @b.toko; https://www.tiktok.com/@c_toko");
    expect(r.map((x) => `${x.platform}:${x.handle}`)).toEqual([
      "instagram:a_toko",
      "tiktok:b.toko",
      "tiktok:c_toko",
    ]);
  });
  it("@handle tanpa platform dianggap Instagram; teks tanpa handle diabaikan", () => {
    expect(parseSosmed("@tokoku")[0].platform).toBe("instagram");
    expect(parseSosmed("Aktif di TikTok")).toEqual([]);
    expect(parseSosmed(null)).toEqual([]);
  });
});

describe("mapStyles", () => {
  it("light: hanya sembunyikan poi & transit", () => {
    const s = mapStyles(false);
    expect(s).toHaveLength(2);
    expect(s.every((r) => r.stylers[0].visibility === "off")).toBe(true);
  });

  it("dark: tambah warna gelap dan tetap sembunyikan poi & transit", () => {
    const s = mapStyles(true);
    expect(s.find((r) => !r.featureType && r.elementType === "geometry")!.stylers[0].color).toBe(
      "#1d1e22",
    );
    expect(s.filter((r) => r.stylers[0].visibility === "off").map((r) => r.featureType)).toEqual([
      "poi",
      "transit",
    ]);
  });
});

describe("parseSosmed — Facebook, link, & pencarian", () => {
  it("FB @handle dan link facebook.com", () => {
    const r = parseSosmed("FB @tokoberkah, https://m.facebook.com/hijab.store");
    expect(r).toEqual([
      { platform: "facebook", handle: "tokoberkah", url: "https://www.facebook.com/tokoberkah" },
      { platform: "facebook", handle: "hijab.store", url: "https://www.facebook.com/hijab.store" },
    ]);
  });
  it("link profile.php dipakai apa adanya", () => {
    const [r] = parseSosmed("facebook.com/profile.php?id=1000123");
    expect(r).toEqual({ platform: "facebook", url: "https://facebook.com/profile.php?id=1000123" });
  });
  it("platform tanpa handle → link pencarian pakai nama dalam kurung", () => {
    expect(parseSosmed("TikTok (Gudang Hijab Sukabumi)")).toEqual([
      {
        platform: "tiktok",
        query: "Gudang Hijab Sukabumi",
        url: "https://www.tiktok.com/search/user?q=Gudang%20Hijab%20Sukabumi",
      },
    ]);
  });
  it("platform tanpa handle & nama → cari pakai nama toko", () => {
    const [r] = parseSosmed("Aktif di TikTok", "Toko Amanah");
    expect(r).toMatchObject({ platform: "tiktok", query: "Toko Amanah" });
    expect(parseSosmed("Facebook", "Toko Amanah")[0].url).toBe(
      "https://www.facebook.com/search/pages/?q=Toko%20Amanah",
    );
  });
});

describe("buildGmapsPlaceUrl", () => {
  it("cari pakai nama + alamat", () => {
    expect(buildGmapsPlaceUrl({ nama: "Toko A", alamat: "Jl. Mawar 1, Tegal" })).toBe(
      "https://www.google.com/maps/search/?api=1&query=Toko%20A%2C%20Jl.%20Mawar%201%2C%20Tegal",
    );
  });
  it("tanpa nama/alamat pakai koordinat, tanpa apa-apa null", () => {
    expect(buildGmapsPlaceUrl({ lat: -6.9, lng: 109.1 })).toBe(
      "https://www.google.com/maps/search/?api=1&query=-6.9,109.1",
    );
    expect(buildGmapsPlaceUrl({})).toBeNull();
  });
});

describe("tokoAutoGeocodeQueue", () => {
  it("toko tanpa titik (termasuk yg cuma punya nama), kecuali yg sudah gagal", () => {
    const list = [
      { id: "1", nama: "A", lat: 1, lng: 2 },
      { id: "2", nama: "B", lat: null, lng: null },
      { id: "3", nama: "C", lat: null, lng: null, alamat: "Jl. X", geocode_source: "gagal" },
      { id: "4", nama: "", lat: null, lng: null, daerah: "TEGAL" },
    ];
    expect(tokoAutoGeocodeQueue(list as never).map((t) => t.id)).toEqual(["2", "4"]);
  });
});

describe("filterToko", () => {
  const list = [
    {
      id: "1",
      nama: "Arofah Store",
      alamat: "Jl. Pekarungan",
      daerah: "CIREBON",
      status_approach: "belum",
    },
    { id: "2", nama: "Ismi Klambi", alamat: "Adiwerna", daerah: "TEGAL", status_approach: "sudah" },
  ];
  it("cari di nama/alamat/daerah, case-insensitive", () => {
    expect(filterToko(list as never, { search: "pekarungan" }).map((t) => t.id)).toEqual(["1"]);
    expect(filterToko(list as never, { search: "tegal" }).map((t) => t.id)).toEqual(["2"]);
  });
  it("filter daerah & status approach", () => {
    expect(filterToko(list as never, { daerah: "TEGAL" }).map((t) => t.id)).toEqual(["2"]);
    expect(filterToko(list as never, { approach: "belum" }).map((t) => t.id)).toEqual(["1"]);
    expect(filterToko(list as never)).toHaveLength(2);
  });
});

describe("sortRencana / summarizeRencana / buildRencanaShareText", () => {
  const rows = [
    { id: "a", toko_id: "t1", status: "selesai", created_at: "1", hasil: "Ambil 2 seri" },
    { id: "b", toko_id: "t2", status: "rencana", created_at: "2" },
    { id: "c", toko_id: "t3", status: "berlangsung", created_at: "3", request: "warna maroon" },
  ];
  it("berlangsung dulu, lalu rencana, lalu selesai", () => {
    expect(sortRencana(rows as never).map((r) => r.id)).toEqual(["c", "b", "a"]);
  });
  it("dengan jarak: yang belum selesai diurutkan terdekat, selesai/batal di akhir", () => {
    const jarak = new Map([
      ["t1", { distanceKm: 1 }],
      ["t2", { distanceKm: 9 }],
      ["t3", { distanceKm: 4 }],
    ]);
    const extra = [...rows, { id: "d", toko_id: "t4", status: "rencana", created_at: "4" }];
    expect(sortRencana(extra as never, jarak).map((r) => r.id)).toEqual(["c", "b", "d", "a"]);
  });
  it("fmtJarak", () => {
    expect(fmtJarak({ distanceKm: 2.84, durationMin: 9.6 })).toBe("2.8 km · 10 mnt");
    expect(fmtJarak({ distanceKm: 3, durationMin: null })).toBe("3.0 km");
    expect(fmtJarak(null)).toBe("");
  });
  it("hitung per status", () => {
    expect(summarizeRencana(rows as never)).toEqual({
      total: 3,
      rencana: 1,
      berlangsung: 1,
      selesai: 1,
      batal: 0,
    });
  });
  it("teks WA memuat status, hasil & request", () => {
    const toko = new Map([
      ["t1", { nama: "Toko 1", daerah: "TEGAL" }],
      ["t2", { nama: "Toko 2" }],
      ["t3", { nama: "Toko 3" }],
    ]);
    const text = buildRencanaShareText(rows as never, toko as never);
    expect(text).toContain("1. Toko 3 [Sedang dikunjungi]");
    expect(text).toContain("Request: warna maroon");
    expect(text).toContain("2. Toko 2\n");
    expect(text).toContain("3. Toko 1 - TEGAL [Selesai]");
    expect(text).toContain("Hasil: Ambil 2 seri");
  });
});

describe("isGoogleMapsLink", () => {
  it("true untuk berbagai bentuk link Google Maps", () => {
    expect(isGoogleMapsLink("https://share.google/Sf1aAl24CjQurS8Qd")).toBe(true);
    expect(isGoogleMapsLink("https://maps.app.goo.gl/abc123")).toBe(true);
    expect(isGoogleMapsLink("https://goo.gl/maps/abc123")).toBe(true);
    expect(
      isGoogleMapsLink("https://www.google.com/maps/place/Husna+Boutique/@-6.9,106.9,17z"),
    ).toBe(true);
    expect(isGoogleMapsLink("https://maps.google.com/?cid=123")).toBe(true);
    expect(isGoogleMapsLink("  https://share.google/Sf1aAl24CjQurS8Qd  ")).toBe(true);
  });

  it("false untuk teks biasa atau link lain", () => {
    expect(isGoogleMapsLink("toko gamis Tegal")).toBe(false);
    expect(isGoogleMapsLink("https://instagram.com/tokogamistegal")).toBe(false);
    expect(isGoogleMapsLink("")).toBe(false);
    expect(isGoogleMapsLink(null)).toBe(false);
  });
});

describe("parseGoogleMapsUrlLocal", () => {
  it("baca nama & koordinat dari URL place lengkap (format !3d!4d)", () => {
    expect(
      parseGoogleMapsUrlLocal(
        "https://www.google.com/maps/place/Husna+Boutique/@-6.9177269,106.9204937,17z/data=!3m1!4b1!4m6!3m5!1s0x1:0x2!8m2!3d-6.9177269!4d106.9204937",
      ),
    ).toEqual({ nama: "Husna Boutique", lat: -6.9177269, lng: 106.9204937 });
  });

  it("fallback baca koordinat dari @lat,lng kalau tidak ada data=!3d!4d", () => {
    expect(
      parseGoogleMapsUrlLocal("https://www.google.com/maps/place/Toko+ABC/@-6.9,106.9,17z"),
    ).toEqual({
      nama: "Toko ABC",
      lat: -6.9,
      lng: 106.9,
    });
  });

  it("baca koordinat dari ?q= kalau tidak ada /place/", () => {
    expect(parseGoogleMapsUrlLocal("https://maps.google.com/maps?q=-6.9,106.9")).toEqual({
      nama: null,
      lat: -6.9,
      lng: 106.9,
    });
  });

  it("null untuk short link (belum ter-resolve) atau teks biasa", () => {
    expect(parseGoogleMapsUrlLocal("https://share.google/Sf1aAl24CjQurS8Qd")).toBeNull();
    expect(parseGoogleMapsUrlLocal("toko gamis Tegal")).toBeNull();
    expect(parseGoogleMapsUrlLocal("")).toBeNull();
    expect(parseGoogleMapsUrlLocal(null)).toBeNull();
  });
});

import { STATUS_APPROACH_LABEL } from "./utils";

describe("STATUS_APPROACH_LABEL", () => {
  it("memakai bahasa sehari-hari, bukan di-approach", () => {
    expect(STATUS_APPROACH_LABEL).toEqual({
      belum: "Belum didatangi",
      sudah: "Sudah didatangi",
    });
  });
});
