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
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isNonNegativeNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isPositiveNumber(value) {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isOccurredAt(value) {
  return typeof value === "string" && value.length > 0;
}

function hasTransferableGiftPoints(state) {
  return state.personalBatches.some((batch) => batch.remaining > 0 && batch.expiresOn >= state.asOfDate);
}

function isPersonalBatch(value) {
  return isRecord(value)
    && typeof value.id === "string"
    && isNonNegativeNumber(value.remaining)
    && isDate(value.expiresOn);
}

function isAllocatedBatch(value) {
  return isRecord(value)
    && isPositiveNumber(value.amount)
    && isDate(value.expiresOn);
}

function isTeamGiftBatch(value) {
  return isRecord(value)
    && typeof value.id === "string"
    && isPositiveNumber(value.amount)
    && isDate(value.expiresOn);
}

function isPersonalRecord(value) {
  return isRecord(value)
    && typeof value.transferId === "string"
    && typeof value.label === "string"
    && typeof value.teamId === "string"
    && typeof value.teamName === "string"
    && typeof value.amount === "number"
    && Number.isFinite(value.amount)
    && value.amount < 0
    && isOccurredAt(value.occurredAt)
    && Array.isArray(value.allocatedBatches)
    && value.allocatedBatches.every(isAllocatedBatch);
}

function isTeamRecord(value) {
  return isRecord(value)
    && typeof value.transferId === "string"
    && typeof value.label === "string"
    && typeof value.sourceUserId === "string"
    && typeof value.sourceAccount === "string"
    && typeof value.teamId === "string"
    && typeof value.amount === "number"
    && Number.isFinite(value.amount)
    && value.amount > 0
    && isOccurredAt(value.occurredAt)
    && Array.isArray(value.allocatedBatches)
    && value.allocatedBatches.every(isAllocatedBatch);
}

function isTransfer(value) {
  return isRecord(value)
    && typeof value.transferId === "string"
    && typeof value.teamId === "string"
    && isPositiveNumber(value.amount)
    && isOccurredAt(value.occurredAt);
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
    && state.personalBatches.every(isPersonalBatch)
    && Array.isArray(state.teams)
    && state.teams.every((team) => isRecord(team)
      && typeof team.id === "string"
      && typeof team.name === "string"
      && typeof team.ownerId === "string"
      && (team.status === "active" || team.status === "inactive")
      && Array.isArray(team.giftBatches)
      && team.giftBatches.every(isTeamGiftBatch)
      && Array.isArray(team.records)
      && team.records.every(isTeamRecord))
    && Array.isArray(state.transfers)
    && state.transfers.every(isTransfer)
    && Array.isArray(state.personalRecords)
    && state.personalRecords.every(isPersonalRecord)
    && Array.isArray(state.teamRecords)
    && state.teamRecords.every(isTeamRecord);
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
  try {
    return typeof window !== "undefined" && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function createInitialDemoState() {
  return clone(initialDemoState);
}

export function loadDemoState(storage) {
  try {
    const targetStorage = storage === undefined ? getStorage() : storage;
    if (!targetStorage) return createInitialDemoState();
    const stored = targetStorage.getItem(DEMO_STORAGE_KEY);
    if (!stored) return createInitialDemoState();
    const parsed = parseDemoState(stored);
    return hasTransferableGiftPoints(parsed) ? parsed : resetDemo(targetStorage);
  } catch {
    return createInitialDemoState();
  }
}

export function saveDemoState(state, storage) {
  const nextState = { ...state, schemaVersion: DEMO_SCHEMA_VERSION };
  try {
    const targetStorage = storage === undefined ? getStorage() : storage;
    if (targetStorage) targetStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(nextState));
  } catch {
    // Persistence is optional for this browser-only prototype.
  }
  return nextState;
}

export function resetDemo(storage) {
  return saveDemoState(createInitialDemoState(), storage);
}
