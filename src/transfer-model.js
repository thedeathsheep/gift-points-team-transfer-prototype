export function availableGiftPoints(state) {
  return state.personalBatches.reduce((total, batch) => total + batch.remaining, 0);
}

export function eligibleTeams(state) {
  return state.teams.filter(
    (team) => team.ownerId === state.currentUserId && team.status === "active",
  );
}

export function validateTransfer(state, teamId, amount) {
  if (!eligibleTeams(state).some((team) => team.id === teamId)) {
    return { valid: false, message: "璇烽€夋嫨鑷繁鍒涘缓鐨勫洟闃?" };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { valid: false, message: "璇疯緭鍏ュぇ浜?0 鐨勮浆绉绘暟閲?" };
  }
  if (amount > availableGiftPoints(state)) {
    return { valid: false, message: "杞Щ鏁伴噺涓嶈兘瓒呰繃鍙敤璧犻€佺Н鍒?" };
  }
  return { valid: true, message: "" };
}

export function applyTransfer(state, { transferId, teamId, amount, occurredAt }) {
  if ((state.transfers ?? []).some((transfer) => transfer.transferId === transferId)) {
    throw new Error("璇峰嬁閲嶅鎻愪氦");
  }

  const validation = validateTransfer(state, teamId, amount);
  if (!validation.valid) throw new Error(validation.message);

  const next = {
    ...state,
    personalBatches: state.personalBatches.map((batch) => ({ ...batch })),
    teams: state.teams.map((team) => ({
      ...team,
      giftBatches: (team.giftBatches ?? []).map((batch) => ({ ...batch })),
    })),
    transfers: [...(state.transfers ?? [])],
    personalRecords: [...(state.personalRecords ?? [])],
    teamRecords: [...(state.teamRecords ?? [])],
  };
  const team = next.teams.find((candidate) => candidate.id === teamId);
  let remaining = amount;
  let allocationIndex = 0;

  [...next.personalBatches]
    .sort((left, right) => left.expiresOn.localeCompare(right.expiresOn))
    .forEach((batch) => {
      if (remaining === 0) return;
      const allocated = Math.min(batch.remaining, remaining);
      const nextBatch = next.personalBatches.find((candidate) => candidate.id === batch.id);
      nextBatch.remaining -= allocated;
      team.giftBatches.push({
        id: `${transferId}-${allocationIndex++}`,
        amount: allocated,
        expiresOn: batch.expiresOn,
      });
      remaining -= allocated;
    });

  next.transfers.push({ transferId, teamId, amount, occurredAt });
  next.personalRecords.push({ transferId, teamId, amount: -amount, occurredAt });
  next.teamRecords.push({ transferId, teamId, amount, occurredAt });
  return next;
}
