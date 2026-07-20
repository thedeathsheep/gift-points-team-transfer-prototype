import test from "node:test";
import assert from "node:assert/strict";
import { applyTransfer } from "../src/transfer-model.js";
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

test("personal batches require remaining and reject amount-only records", () => {
  const state = createInitialDemoState();
  state.personalBatches = [{ id: "personal-invalid", amount: 80, expiresOn: "2026-07-30" }];
  assert.deepEqual(parseDemoState(JSON.stringify(state)), createInitialDemoState());
});

test("records require numeric signed amounts, occurredAt, and counterparty fields", () => {
  const validState = applyTransfer(createInitialDemoState(), {
    transferId: "transfer-schema-test",
    teamId: "team-ducks",
    amount: 100,
    occurredAt: "2026-07-18T10:00:00+08:00",
  });
  const invalidStates = [];
  const personalAmountString = structuredClone(validState);
  personalAmountString.personalRecords[0].amount = "-100";
  invalidStates.push(personalAmountString);
  const teamAmountBoolean = structuredClone(validState);
  teamAmountBoolean.teamRecords[0].amount = true;
  invalidStates.push(teamAmountBoolean);
  const missingOccurredAt = structuredClone(validState);
  delete missingOccurredAt.teamRecords[0].occurredAt;
  invalidStates.push(missingOccurredAt);
  const missingCounterparty = structuredClone(validState);
  delete missingCounterparty.personalRecords[0].teamName;
  invalidStates.push(missingCounterparty);

  for (const state of invalidStates) {
    assert.deepEqual(parseDemoState(JSON.stringify(state)), createInitialDemoState());
  }
});

test("load and reset recover when the localStorage getter throws", () => {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    get() {
      throw new Error("SecurityError");
    },
  });
  try {
    assert.deepEqual(loadDemoState(), createInitialDemoState());
    assert.deepEqual(resetDemo(), createInitialDemoState());
  } finally {
    if (previousWindow) Object.defineProperty(globalThis, "window", previousWindow);
    else delete globalThis.window;
  }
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

test("a transferred state round-trips through save and parse validation", () => {
  const state = applyTransfer(createInitialDemoState(), {
    transferId: "transfer-round-trip",
    teamId: "team-ducks",
    amount: 300,
    occurredAt: "2026-07-18T10:00:00+08:00",
  });
  const storage = memoryStorage();
  saveDemoState(state, storage);
  const parsed = parseDemoState(storage.value);
  assert.equal(isValidDemoState(parsed), true);
  assert.deepEqual(parsed, state);
});

test("an exhausted persisted demo restores a fresh transferable balance on reload", () => {
  const exhausted = applyTransfer(createInitialDemoState(), {
    transferId: "transfer-exhausted-demo",
    teamId: "team-ducks",
    amount: 1000,
    occurredAt: "2026-07-18T10:00:00+08:00",
  });
  const storage = memoryStorage(JSON.stringify(exhausted));

  assert.deepEqual(loadDemoState(storage), createInitialDemoState());
});

test("reset writes a fresh validated demo state", () => {
  const storage = memoryStorage(JSON.stringify({ ...createInitialDemoState(), points: { subscription: 0, recharge: 0 } }));
  const reset = resetDemo(storage);
  assert.deepEqual(reset, createInitialDemoState());
  assert.deepEqual(loadDemoState(storage), createInitialDemoState());
});
