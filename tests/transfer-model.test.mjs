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
      { id: "team-inactive", ownerId: "user-current", status: "inactive", giftBatches: [] },
      { id: "team-joined", ownerId: "user-other", status: "active", giftBatches: [] },
    ],
    transfers: [],
  };
}

test("allocates across gift-point batches from earliest expiry", () => {
  const state = fixtureState();
  const next = applyTransfer(state, {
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
  assert.equal(next.personalRecords[0].label, "转入团队");
  assert.equal(next.personalRecords[0].teamId, "team-ducks");
  assert.deepEqual(next.personalRecords[0].allocatedBatches, [
    { amount: 80, expiresOn: "2026-07-30" },
    { amount: 220, expiresOn: "2026-08-31" },
  ]);
  assert.equal(next.teamRecords[0].label, "个人转入");
  assert.equal(next.teamRecords[0].sourceUserId, "user-current");
  assert.deepEqual(next.teams[0].records, [next.teamRecords[0]]);
  assert.equal(next.personalRecords[0].amount + next.teamRecords[0].amount, 0);
});

test("exposes only active teams created by the current user", () => {
  assert.deepEqual(eligibleTeams(fixtureState()).map((team) => team.id), ["team-ducks", "team-studio"]);
  assert.equal(validateTransfer(fixtureState(), "team-inactive", 100).valid, false);
});

test("rejects non-positive, excessive, and ineligible transfers", () => {
  const state = fixtureState();
  const before = structuredClone(state);
  assert.deepEqual(validateTransfer(state, "team-ducks", 0), {
    valid: false,
    message: "请输入大于 0 的转移数量",
  });
  assert.deepEqual(validateTransfer(state, "team-ducks", 1001), {
    valid: false,
    message: "转移数量不能超过可用赠送积分",
  });
  assert.deepEqual(validateTransfer(state, "team-joined", 100), {
    valid: false,
    message: "请选择自己创建的团队",
  });
  for (const transfer of [
    { transferId: "invalid-zero", teamId: "team-ducks", amount: 0 },
    { transferId: "invalid-team", teamId: "team-joined", amount: 100 },
  ]) {
    assert.throws(() => applyTransfer(state, transfer));
  }
  assert.deepEqual(state, before);
});

test("does not apply the same transfer twice", () => {
  const state = fixtureState();
  const once = applyTransfer(state, {
    transferId: "transfer-1",
    teamId: "team-ducks",
    amount: 300,
    occurredAt: "2026-07-18T10:00:00+08:00",
  });
  const beforeDuplicate = structuredClone(once);
  assert.throws(() => applyTransfer(once, {
    transferId: "transfer-1",
    teamId: "team-ducks",
    amount: 300,
    occurredAt: "2026-07-18T10:00:01+08:00",
  }), /请勿重复提交/);
  assert.deepEqual(once, beforeDuplicate);
});

test("writes matching personal and team records while preserving expiry", () => {
  const next = applyTransfer(fixtureState(), {
    transferId: "transfer-records",
    teamId: "team-ducks",
    amount: 300,
    occurredAt: "2026-07-18T10:00:00+08:00",
  });
  assert.equal(next.personalRecords.at(-1).amount, -300);
  assert.equal(next.teams[0].records.at(-1).amount, 300);
  assert.deepEqual(next.teams[0].giftBatches.map((batch) => batch.expiresOn), ["2026-07-30", "2026-08-31"]);
});

test("excludes expired batches from balance and allocation", () => {
  const state = {
    ...fixtureState(),
    asOfDate: "2026-07-18",
    personalBatches: [
      { id: "personal-expired", remaining: 120, expiresOn: "2026-07-17" },
      { id: "personal-active", remaining: 80, expiresOn: "2026-07-30" },
    ],
  };
  assert.equal(availableGiftPoints(state), 80);
  const next = applyTransfer(state, {
    transferId: "transfer-active-only",
    teamId: "team-ducks",
    amount: 80,
    occurredAt: "2026-07-18T10:00:00+08:00",
  });
  assert.equal(next.personalBatches[0].remaining, 120);
  assert.deepEqual(next.teams[0].giftBatches.map(({ amount, expiresOn }) => ({ amount, expiresOn })), [
    { amount: 80, expiresOn: "2026-07-30" },
  ]);
});

test("does not allocate zero-remaining batches", () => {
  const state = {
    ...fixtureState(),
    personalBatches: [
      { id: "personal-empty", remaining: 0, expiresOn: "2026-07-20" },
      { id: "personal-active", remaining: 50, expiresOn: "2026-07-30" },
    ],
  };
  const next = applyTransfer(state, {
    transferId: "transfer-no-zero-batch",
    teamId: "team-ducks",
    amount: 50,
    occurredAt: "2026-07-18T10:00:00+08:00",
  });
  assert.deepEqual(next.teams[0].giftBatches, [{
    id: "transfer-no-zero-batch-0",
    amount: 50,
    expiresOn: "2026-07-30",
  }]);
  assert.deepEqual(next.personalRecords[0].allocatedBatches, [{ amount: 50, expiresOn: "2026-07-30" }]);
});

test("keeps a batch available on its expiry date and excludes it the next day", () => {
  const state = {
    ...fixtureState(),
    personalBatches: [{ id: "personal-boundary", remaining: 80, expiresOn: "2026-07-30" }],
  };
  assert.equal(availableGiftPoints(state, "2026-07-30"), 80);
  assert.equal(availableGiftPoints(state, "2026-07-31"), 0);
  assert.equal(validateTransfer(state, "team-ducks", 80, "2026-07-30").valid, true);
  assert.equal(validateTransfer(state, "team-ducks", 1, "2026-07-31").valid, false);
  assert.throws(() => applyTransfer(state, {
    transferId: "transfer-expired-next-day",
    teamId: "team-ducks",
    amount: 1,
    asOfDate: "2026-07-31",
  }));
});
