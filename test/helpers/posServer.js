/**
 * A small stand-in for the Supabase REST and Edge Function endpoints Kasir uses.
 * It keeps the database rules that matter for sending offline sales: a sale needs
 * an existing customer (23503), client_ref is unique, stock moves once per sale.
 * Plug `server.fetch` into global fetch and the real supabase-js client talks to it.
 */
export function memoryStore() {
  const pelanggan = [];
  const sales = [];
  const history = [];
  const stock = { "D-01|Midi|HITAM|cideng": 50 };
  const stockKey = (a) => `${a.kode}|${a.size}|${a.warna}|${a.location}`;
  let seq = 0;
  const serverTime = () => new Date().toISOString().replace("Z", "+00:00");

  return {
    async createSale(sale, applyStok) {
      const known = sales.find((s) => s.client_ref && s.client_ref === sale.client_ref);
      if (known) return { id: known.id, is_new: false };
      if (sale.pelanggan_id && !pelanggan.some((p) => p.id === sale.pelanggan_id)) {
        throw {
          code: "23503",
          message:
            'insert or update on table "sales" violates foreign key constraint "sales_pelanggan_id_fkey"',
          details: 'Key is not present in table "pelanggan".',
        };
      }
      const row = { ...sale, id: `sale-${++seq}` };
      sales.push(row);
      if (applyStok) {
        for (const a of sale.stok_adjustments ?? []) stock[stockKey(a)] += a.delta;
      }
      return { id: row.id, is_new: true };
    },
    async updateSale(id, patch) {
      const row = sales.find((s) => s.id === id);
      for (const a of row.stok_adjustments ?? []) stock[stockKey(a)] -= a.delta;
      for (const a of patch.stok_adjustments ?? []) stock[stockKey(a)] += a.delta;
      Object.assign(row, patch);
      return { id };
    },
    async insertPelanggan(row) {
      const id = row.id ?? crypto.randomUUID();
      if (pelanggan.some((p) => p.id === id)) return null;
      const saved = { ...row, id, created_at: serverTime(), updated_at: serverTime() };
      pelanggan.push(saved);
      return saved;
    },
    async updatePelanggan(id, changes) {
      const row = pelanggan.find((p) => p.id === id);
      if (row) Object.assign(row, changes);
    },
    async deletePelanggan(id) {
      const at = pelanggan.findIndex((p) => p.id === id);
      if (at >= 0) pelanggan.splice(at, 1);
      for (const s of sales) if (s.pelanggan_id === id) s.pelanggan_id = null;
    },
    async logHistory(entry) {
      history.push(entry);
    },
    listPelanggan: async () => pelanggan.map((p) => ({ ...p })),
    listSales: async () => sales.map((s) => ({ ...s })),
    listHistory: async () => [...history],
    stockOf: async (key) => stock[key],
  };
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

export function createPosServer(store = memoryStore()) {
  const state = {
    /** false: requests never leave the phone, whatever navigator.onLine says. */
    reachable: true,
    /** Return true to let a request reach the server but lose its answer. */
    loseAnswer: () => false,
    /** Return a { status, body } to refuse a request. */
    refuse: () => null,
    requests: [],
  };

  async function answer(path, params, method, body) {
    if (path.endsWith("/rpc/create_sale_with_stok")) {
      try {
        return json(await store.createSale(body.p_sale, body.p_apply_stok));
      } catch (err) {
        return json(err, 409);
      }
    }
    if (path.endsWith("/rpc/update_sale_with_stok")) {
      return json(await store.updateSale(body.p_id, body.p_patch));
    }
    if (path.endsWith("/rpc/log_history")) {
      await store.logHistory(body);
      return new Response(null, { status: 204 });
    }
    if (path.endsWith("/functions/v1/pos-pelanggan")) {
      const { action, input } = body;
      const fields = {
        nama: input.nama?.trim(),
        no_hp: input.no_hp?.trim() || null,
        alamat: input.alamat?.trim() || null,
      };
      if (action === "add") return json({ data: await store.insertPelanggan(fields) });
      if (action === "update") {
        await store.updatePelanggan(input.id, fields);
        return json({ data: { id: input.id, ...fields } });
      }
      if (action === "delete") {
        await store.deletePelanggan(input.id);
        return json({ data: { ok: true } });
      }
    }
    if (path.endsWith("/functions/v1/notify-sale")) return json({});
    if (path.endsWith("/rest/v1/pelanggan")) {
      if (method === "POST") {
        const saved = await store.insertPelanggan(body);
        return json(saved ? [saved] : [], 201);
      }
      const id = params.get("id")?.replace(/^eq\./, "");
      const nama = params
        .get("nama")
        ?.replace(/^ilike\./, "")
        .replace(/\\(.)/g, "$1")
        .toLowerCase();
      const rows = (await store.listPelanggan()).filter(
        (p) => (!id || p.id === id) && (!nama || p.nama.toLowerCase() === nama),
      );
      return json(rows);
    }
    if (path.endsWith("/rest/v1/sales")) {
      const date = params.get("date")?.replace(/^eq\./, "");
      return json((await store.listSales()).filter((s) => !date || s.date === date));
    }
    return json([]);
  }

  async function serverFetch(input, init = {}) {
    const url = new URL(typeof input === "string" ? input : (input.url ?? String(input)));
    const method = init.method ?? "GET";
    const body = init.body ? JSON.parse(init.body) : null;
    const request = { path: url.pathname, params: url.searchParams, method, body };
    if (!state.reachable) throw new TypeError("Failed to fetch");
    state.requests.push(request);
    const refused = state.refuse(request);
    if (refused) return json(refused.body, refused.status);
    const response = await answer(url.pathname, url.searchParams, method, body);
    if (state.loseAnswer(request)) throw new TypeError("Failed to fetch");
    return response;
  }

  return { state, store, fetch: serverFetch };
}
