import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import Module from "node:module";
import ts from "typescript";

const ROOT = process.cwd();
const cache = new Map();

function loadTs(absPath) {
  if (cache.has(absPath)) return cache.get(absPath).exports;
  const transpiled = ts.transpileModule(fs.readFileSync(absPath, "utf8"), {
    fileName: absPath,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;

  const mod = { exports: {} };
  cache.set(absPath, mod);

  const localRequire = (spec) => {
    if (spec.startsWith("@/")) {
      const target = path.join(ROOT, "src", spec.slice(2));
      for (const candidate of [target + ".ts", target + ".tsx"]) {
        if (fs.existsSync(candidate)) return loadTs(candidate);
      }
    }
    return Module.createRequire(import.meta.url)(spec);
  };

  new Function("exports", "require", "module", transpiled)(mod.exports, localRequire, mod);
  return mod.exports;
}

const { checkDistributedRateLimit } = loadTs(path.join(ROOT, "src/lib/rateLimit.ts"));
const { withUserLock } = loadTs(path.join(ROOT, "src/lib/userLock.ts"));
const { getDatabaseUrl, isDatabaseConfigured } = loadTs(path.join(ROOT, "src/lib/db.ts"));

test("rateLimit and userLock accept Vercel Marketplace KV_REST_API_* env vars", async () => {
  const saved = {
    uUrl: process.env.UPSTASH_REDIS_REST_URL,
    uTok: process.env.UPSTASH_REDIS_REST_TOKEN,
    kUrl: process.env.KV_REST_API_URL,
    kTok: process.env.KV_REST_API_TOKEN,
  };
  const origFetch = globalThis.fetch;

  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  process.env.KV_REST_API_URL = "https://mock-kv.upstash.io";
  process.env.KV_REST_API_TOKEN = "mock-kv-token";

  const hits = [];
  globalThis.fetch = async (url, init) => {
    hits.push(String(url));
    const body = JSON.parse(init.body);
    if (String(url).endsWith("/pipeline")) {
      return new Response(
        JSON.stringify([{ result: 1 }, { result: 1 }, { result: 60000 }]),
        { status: 200 }
      );
    }
    if (body[0] === "SET") return new Response(JSON.stringify({ result: "OK" }), { status: 200 });
    return new Response(JSON.stringify({ result: 1 }), { status: 200 });
  };

  try {
    const rl = await checkDistributedRateLimit("py:test:kv", 5, 60_000);
    assert.equal(rl.backend, "upstash");
    assert.equal(rl.allowed, true);

    const out = await withUserLock("u_kv_test", async () => "ok-kv");
    assert.equal(out, "ok-kv");
    assert.ok(hits.some((u) => u.includes("mock-kv.upstash.io/pipeline")));
  } finally {
    globalThis.fetch = origFetch;
    for (const [k, v] of [
      ["UPSTASH_REDIS_REST_URL", saved.uUrl],
      ["UPSTASH_REDIS_REST_TOKEN", saved.uTok],
      ["KV_REST_API_URL", saved.kUrl],
      ["KV_REST_API_TOKEN", saved.kTok],
    ]) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});

test("db helpers safely return null/false when DATABASE_URL is absent (build-time safe)", () => {
  const saved = {
    d: process.env.DATABASE_URL,
    p: process.env.POSTGRES_URL,
    pr: process.env.POSTGRES_PRISMA_URL,
  };
  delete process.env.DATABASE_URL;
  delete process.env.POSTGRES_URL;
  delete process.env.POSTGRES_PRISMA_URL;
  try {
    assert.equal(getDatabaseUrl(), null);
    assert.equal(isDatabaseConfigured(), false);
    process.env.DATABASE_URL = "postgres://example:pass@host/db";
    assert.equal(isDatabaseConfigured(), true);
  } finally {
    for (const [k, v] of [
      ["DATABASE_URL", saved.d],
      ["POSTGRES_URL", saved.p],
      ["POSTGRES_PRISMA_URL", saved.pr],
    ]) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
});
