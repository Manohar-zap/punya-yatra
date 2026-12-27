import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import Module from "node:module";
import ts from "typescript";

const ROOT = process.cwd();

function loadTs(absPath) {
  const transpiled = ts.transpileModule(fs.readFileSync(absPath, "utf8"), {
    fileName: absPath,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  }).outputText;
  const mod = { exports: {} };
  const localRequire = (spec) => Module.createRequire(import.meta.url)(spec);
  new Function("exports", "require", "module", transpiled)(mod.exports, localRequire, mod);
  return mod.exports;
}

const {
  enqueuePendingCheckin,
  loadPendingCheckins,
  removePendingCheckin,
  postCheckinWithTimeout,
  syncPendingCheckins,
} = loadTs(path.join(ROOT, "src/lib/checkinQueue.ts"));

function withMockStorage(fn) {
  const store = new Map();
  const origWindow = globalThis.window;
  globalThis.window = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
    },
  };
  return Promise.resolve()
    .then(() => fn(store))
    .finally(() => {
      globalThis.window = origWindow;
    });
}

test("enqueue/load/remove scopes pending check-ins strictly to signed-in userId", async () => {
  await withMockStorage(() => {
    // Guest user (undefined) cannot queue check-ins
    assert.equal(
      enqueuePendingCheckin(undefined, {
        siteId: "jyo-1",
        siteName: "Somnath",
        lat: 20.888,
        lng: 70.401,
        accuracy: 25,
        distanceKm: 0.2,
        directZone: true,
        capturedAt: "2026-12-27T06:00:00.000Z",
      }).ok,
      false
    );

    const added = enqueuePendingCheckin("user_A", {
      siteId: "jyo-1",
      siteName: "Somnath",
      lat: 20.888,
      lng: 70.401,
      accuracy: 25,
      distanceKm: 0.2,
      directZone: true,
      capturedAt: "2026-12-27T06:00:00.000Z",
    });
    assert.equal(added.ok, true);
    assert.equal(loadPendingCheckins("user_A").length, 1);
    assert.equal(loadPendingCheckins("user_B").length, 0);

    // Deduplicates same siteId cleanly
    enqueuePendingCheckin("user_A", {
      siteId: "jyo-1",
      siteName: "Somnath",
      lat: 20.8881,
      lng: 70.4012,
      accuracy: 15,
      distanceKm: 0.1,
      directZone: true,
      capturedAt: "2026-12-27T06:01:00.000Z",
    });
    assert.equal(loadPendingCheckins("user_A").length, 1);
    assert.equal(loadPendingCheckins("user_A")[0].accuracy, 15);

    removePendingCheckin("user_A", "jyo-1");
    assert.equal(loadPendingCheckins("user_A").length, 0);
  });
});

test("postCheckinWithTimeout classifies network outage, 5xx, 409 alreadyVerified, and 403 rejection accurately", async () => {
  const payload = { siteId: "jyo-1", lat: 20.888, lng: 70.401, accuracy: 20 };

  const netErr = await postCheckinWithTimeout(payload, 200, async () => {
    throw new Error("Offline");
  });
  assert.equal(netErr.kind, "retryable_network");

  const srv503 = await postCheckinWithTimeout(
    payload,
    200,
    async () => new Response(JSON.stringify({ error: "Busy" }), { status: 503 })
  );
  assert.equal(srv503.kind, "retryable_network");

  const dup = await postCheckinWithTimeout(
    payload,
    200,
    async () =>
      new Response(JSON.stringify({ alreadyVerified: true, visitedAt: "2026-12-27T06:00:00Z" }), {
        status: 409,
      })
  );
  assert.equal(dup.kind, "already_verified");

  const rej = await postCheckinWithTimeout(
    payload,
    200,
    async () => new Response(JSON.stringify({ error: "Outside 10 km" }), { status: 403 })
  );
  assert.equal(rej.kind, "rejected");

  const ok = await postCheckinWithTimeout(
    payload,
    200,
    async () =>
      new Response(
        JSON.stringify({ ok: true, distanceKm: 0.3, directZone: true, visitedAt: "2026-12-27T06:05:00Z" }),
        { status: 200 }
      )
  );
  assert.equal(ok.kind, "ok");
});

test("syncPendingCheckins verifies queued items, wipes raw coords on success, retains transient retries, and flags rejections", async () => {
  await withMockStorage(async (store) => {
    enqueuePendingCheckin("user_sync", {
      siteId: "jyo-1",
      siteName: "Somnath",
      lat: 20.888,
      lng: 70.401,
      accuracy: 20,
      distanceKm: 0.2,
      directZone: true,
      capturedAt: "2026-12-27T06:00:00.000Z",
    });
    enqueuePendingCheckin("user_sync", {
      siteId: "jyo-2",
      siteName: "Mallikarjuna",
      lat: 16.073,
      lng: 78.868,
      accuracy: 30,
      distanceKm: 0.4,
      directZone: true,
      capturedAt: "2026-12-27T06:01:00.000Z",
    });
    enqueuePendingCheckin("user_sync", {
      siteId: "jyo-3",
      siteName: "Mahakaleshwar",
      lat: 23.182,
      lng: 75.768,
      accuracy: 100,
      distanceKm: 9.8,
      directZone: false,
      capturedAt: "2026-12-27T06:02:00.000Z",
    });

    const outcome = await syncPendingCheckins("user_sync", async (_url, init) => {
      const body = JSON.parse(init.body);
      if (body.siteId === "jyo-1") {
        return new Response(
          JSON.stringify({ ok: true, distanceKm: 0.2, directZone: true, visitedAt: "2026-12-27T06:10:00.000Z" }),
          { status: 200 }
        );
      }
      if (body.siteId === "jyo-2") {
        throw new Error("Still offline");
      }
      return new Response(JSON.stringify({ error: "Outside 10 km" }), { status: 403 });
    });

    assert.equal(outcome.verified.length, 1);
    assert.equal(outcome.verified[0].siteId, "jyo-1");
    assert.equal(outcome.stillPending.length, 1);
    assert.equal(outcome.stillPending[0].siteId, "jyo-2");
    assert.equal(outcome.failed.length, 1);
    assert.equal(outcome.failed[0].siteId, "jyo-3");

    // Verify jyo-1 raw coords were immediately wiped from localStorage
    const rawSaved = store.get("punya-yatra:pending-checkins:v1:user_sync") || "";
    assert.equal(rawSaved.includes("jyo-1"), false);
    assert.equal(rawSaved.includes("jyo-2"), true);
    assert.equal(rawSaved.includes("jyo-3"), true);
  });
});
