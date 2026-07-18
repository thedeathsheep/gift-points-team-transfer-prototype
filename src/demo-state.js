export const DEMO_STORAGE_KEY = "gift-points-team-transfer-demo-state";

const initialDemoState = {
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

export function createInitialDemoState() {
  return clone(initialDemoState);
}

export function loadDemoState() {
  if (typeof window === "undefined" || !window.localStorage) {
    return createInitialDemoState();
  }

  try {
    const stored = window.localStorage.getItem(DEMO_STORAGE_KEY);
    return stored ? JSON.parse(stored) : createInitialDemoState();
  } catch {
    return createInitialDemoState();
  }
}

export function saveDemoState(state) {
  if (typeof window !== "undefined" && window.localStorage) {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  }
  return state;
}

export function resetDemo() {
  return saveDemoState(createInitialDemoState());
}
