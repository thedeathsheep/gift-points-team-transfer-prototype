import test from "node:test";
import assert from "node:assert/strict";
import {
  applyTransfer,
  availableGiftPoints,
  eligibleTeams,
  validateTransfer,
} from "../src/transfer-model.js";

function fixtureState() {
  return {
    currentUserId: "user-current",
    personalBatches: [
      { id: "personal-early", remaining: 80, expiresOn: "2026-07-30" },
      { id: "personal-late", remaining: 920, expiresOn: "2026-08-31" },
    ],
    teams: [
      { id: "team-ducks", ownerId: "user-current", status: "active", giftBatches: [] },
      { id: "team-studio", ownerId: "user-current", status: "active", giftBatches: [] },
      { id: "team-joined", ownerId: "user-other", status: "active", giftBatches: [] },
    ],
    transfers: [],
  };
}

test("allocates across gift-point batches from earliest expiry", () => {
  const next = applyTransfer(fixtureState(), {
    transferId: "transfer-1",
    teamId: "team-ducks",
    amount: 300,
    occurredAt: "2026-07-18T10:00:00+08:00",
  });
  assert.equal(next.personalBatches[0].remaining, 0);
  assert.equal(next.personalBatches[1].remaining, 700);
  assert.deepEqual(next.teams[0].giftBatches.map(({ amount, expiresOn }) => ({ amount, expiresOn })), [
    { amount: 80, expiresOn: "2026-07-30" },
    { amount: 220, expiresOn: "2026-08-31" },
  ]);
});

test("exposes only active teams created by the current user", () => {
  assert.deepEqual(eligibleTeams(fixtureState()).map((team) => team.id), ["team-ducks", "team-studio"]);
});

test("rejects non-positive, excessive, and ineligible transfers", () => {
  assert.equal(validateTransfer(fixtureState(), "team-ducks", 0).valid, false);
  assert.equal(validateTransfer(fixtureState(), "team-ducks", 1001).valid, false);
  assert.equal(validateTransfer(fixtureState(), "team-joined", 100).valid, false);
});

test("does not apply the same transfer twice", () => {
  const once = applyTransfer(fixtureState(), {
    transferId: "transfer-1",
    teamId: "team-ducks",
    amount: 300,
    occurredAt: "2026-07-18T10:00:00+08:00",
  });
  assert.throws(() => applyTransfer(once, {
    transferId: "transfer-1",
    teamId: "team-ducks",
    amount: 300,
    occurredAt: "2026-07-18T10:00:01+08:00",
  }), /璇峰嬁閲嶅鎻愪氦/);
});
