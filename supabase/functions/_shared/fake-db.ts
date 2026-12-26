import { vi } from "vitest";

export type FakeResult = { data?: unknown; error?: unknown; count?: number | null };
export type FakeCall = { table: string; ops: [string, unknown[]][] };

const CHAIN_OPS = [
  "select",
  "insert",
  "update",
  "upsert",
  "delete",
  "eq",
  "gt",
  "gte",
  "lte",
  "order",
  "range",
  "in",
  "contains",
  "single",
  "maybeSingle",
  "limit",
  "neq",
  "lt",
  "is",
  "not",
  "or",
  "ilike",
];

export function fakeDb(results: FakeResult[], user: Record<string, unknown> | null = null) {
  const calls: FakeCall[] = [];
  const queue = [...results];
  const db = {
    auth: { getUser: vi.fn().mockResolvedValue({ data: { user } }) },
    functions: { invoke: vi.fn().mockResolvedValue({ data: null, error: null }) },
    rpc: vi.fn(() => Promise.resolve(queue.shift() ?? { data: null, error: null })),
    from(table: string) {
      const entry: FakeCall = { table, ops: [] };
      calls.push(entry);
      const result = queue.shift() ?? { data: null, error: null };
      const chain: Record<string, unknown> = {
        then: (resolve: (r: FakeResult) => unknown) => resolve(result),
      };
      for (const name of CHAIN_OPS) {
        chain[name] = (...args: unknown[]) => {
          entry.ops.push([name, args]);
          return chain;
        };
      }
      return chain;
    },
  };
  return { db: db as never, raw: db, calls };
}

export function opArgs(call: FakeCall | undefined, name: string) {
  return (call?.ops ?? []).filter(([n]) => n === name).map(([, args]) => args);
}
