import test from "node:test";
import assert from "node:assert/strict";
import {
  DEMO_SCHEMA_VERSION,
  DEMO_STORAGE_KEY,
  createInitialDemoState,
  isValidDemoState,
  loadDemoState,
  parseDemoState,
  resetDemo,
  saveDemoState,
} from "../src/demo-state.js";

function memoryStorage(value) {
  let lastKey;
  return {
    getItem() {
      return value;
    },
    setItem(key, nextValue) {
      lastKey = key;
      value = nextValue;
    },
    get value() {
      return value;
    },
    get key() {
      return lastKey;
    },
  };
}

test("initial demo state has a supported schema and validates", () => {
  const state = createInitialDemoState();
  assert.equal(state.schemaVersion, DEMO_SCHEMA_VERSION);
  assert.equal(isValidDemoState(state), true);
});

test("invalid, empty, old, and corrupt storage payloads fall back to demo data", () => {
  const invalidPayloads = ["null", "{}", JSON.stringify({ ...createInitialDemoState(), schemaVersion: 0 }), "not-json"];
  for (const payload of invalidPayloads) {
    const loaded = loadDemoState(memoryStorage(payload));
    assert.deepEqual(loaded, createInitialDemoState());
  }

  const corrupted = createInitialDemoState();
  corrupted.points.subscription = "1000";
  assert.deepEqual(parseDemoState(JSON.stringify(corrupted)), createInitialDemoState());
});

test("valid persisted state round-trips without requiring window", () => {
  const storage = memoryStorage(JSON.stringify(createInitialDemoState()));
  const loaded = loadDemoState(storage);
  assert.equal(loaded.schemaVersion, DEMO_SCHEMA_VERSION);
  loaded.points.subscription = 900;
  const saved = saveDemoState(loaded, storage);
  assert.equal(saved.schemaVersion, DEMO_SCHEMA_VERSION);
  assert.deepEqual(loadDemoState(storage), saved);
  assert.equal(JSON.parse(storage.value).schemaVersion, DEMO_SCHEMA_VERSION);
  assert.equal(storage.key, DEMO_STORAGE_KEY);
});

test("reset writes a fresh validated demo state", () => {
  const storage = memoryStorage(JSON.stringify({ ...createInitialDemoState(), points: { subscription: 0, recharge: 0 } }));
  const reset = resetDemo(storage);
  assert.deepEqual(reset, createInitialDemoState());
  assert.deepEqual(loadDemoState(storage), createInitialDemoState());
});
