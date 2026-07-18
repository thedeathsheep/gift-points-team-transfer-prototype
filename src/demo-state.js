export const DEMO_STORAGE_KEY = "gift-points-team-transfer-demo-state";
export const DEMO_SCHEMA_VERSION = 1;

const initialDemoState = {
  schemaVersion: DEMO_SCHEMA_VERSION,
  currentUserId: "user-current",
  currentUserAccount: "当前个人账号",
  asOfDate: "2026-07-18",
  membership: {
    tier: "当前会员 · 尊享版",
    totalCapacity: "3,072 GB",
    usedCapacity: "1.3 GB",
    remainingCapacity: "3,070.7 GB",
  },
  points: {
    subscription: 1000,
    recharge: 990.45,
  },
  personalBatches: [
    { id: "personal-early", remaining: 80, expiresOn: "2026-07-30" },
    { id: "personal-late", remaining: 920, expiresOn: "2026-08-31" },
  ],
  teams: [
    {
      id: "team-ducks",
      name: "两只鸭创作团队",
      ownerId: "user-current",
      status: "active",
      giftBatches: [],
      records: [],
    },
    {
      id: "team-studio",
      name: "内容工作室",
      ownerId: "user-current",
      status: "active",
      giftBatches: [],
      records: [],
    },
    {
      id: "team-joined",
      name: "合作项目组",
      ownerId: "user-other",
      status: "active",
      giftBatches: [],
      records: [],
    },
  ],
  transfers: [],
  personalRecords: [],
  teamRecords: [],
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function isNonNegativeNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isBatch(value) {
  return isRecord(value)
    && typeof value.id === "string"
    && isNonNegativeNumber(value.remaining ?? value.amount)
    && isDate(value.expiresOn);
}

function isTransferRecord(value) {
  return isRecord(value)
    && typeof value.transferId === "string"
    && typeof value.teamId === "string"
    && isNonNegativeNumber(Math.abs(value.amount))
    && Array.isArray(value.allocatedBatches)
    && value.allocatedBatches.every((batch) => isRecord(batch) && isNonNegativeNumber(batch.amount) && isDate(batch.expiresOn));
}

export function isValidDemoState(state) {
  return isRecord(state)
    && state.schemaVersion === DEMO_SCHEMA_VERSION
    && typeof state.currentUserId === "string"
    && typeof state.currentUserAccount === "string"
    && isDate(state.asOfDate)
    && isRecord(state.membership)
    && typeof state.membership.tier === "string"
    && typeof state.membership.totalCapacity === "string"
    && typeof state.membership.usedCapacity === "string"
    && typeof state.membership.remainingCapacity === "string"
    && isRecord(state.points)
    && isNonNegativeNumber(state.points.subscription)
    && isNonNegativeNumber(state.points.recharge)
    && Array.isArray(state.personalBatches)
    && state.personalBatches.every(isBatch)
    && Array.isArray(state.teams)
    && state.teams.every((team) => isRecord(team)
      && typeof team.id === "string"
      && typeof team.name === "string"
      && typeof team.ownerId === "string"
      && (team.status === "active" || team.status === "inactive")
      && Array.isArray(team.giftBatches)
      && team.giftBatches.every((batch) => isRecord(batch)
        && typeof batch.id === "string"
        && isNonNegativeNumber(batch.amount)
        && isDate(batch.expiresOn))
      && Array.isArray(team.records)
      && team.records.every(isTransferRecord))
    && Array.isArray(state.transfers)
    && state.transfers.every((transfer) => isRecord(transfer)
      && typeof transfer.transferId === "string"
      && typeof transfer.teamId === "string"
      && isNonNegativeNumber(transfer.amount))
    && Array.isArray(state.personalRecords)
    && state.personalRecords.every(isTransferRecord)
    && Array.isArray(state.teamRecords)
    && state.teamRecords.every(isTransferRecord);
}

export function parseDemoState(serialized) {
  try {
    const parsed = JSON.parse(serialized);
    return isValidDemoState(parsed) ? parsed : createInitialDemoState();
  } catch {
    return createInitialDemoState();
  }
}

function getStorage() {
  return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
}

export function createInitialDemoState() {
  return clone(initialDemoState);
}

export function loadDemoState(storage = getStorage()) {
  if (!storage) {
    return createInitialDemoState();
  }

  try {
    const stored = storage.getItem(DEMO_STORAGE_KEY);
    return stored ? parseDemoState(stored) : createInitialDemoState();
  } catch {
    return createInitialDemoState();
  }
}

export function saveDemoState(state, storage = getStorage()) {
  const nextState = { ...state, schemaVersion: DEMO_SCHEMA_VERSION };
  if (storage) {
    storage.setItem(DEMO_STORAGE_KEY, JSON.stringify(nextState));
  }
  return nextState;
}

export function resetDemo(storage = getStorage()) {
  return saveDemoState(createInitialDemoState(), storage);
}
