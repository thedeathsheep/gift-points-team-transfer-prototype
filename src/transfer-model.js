export function availableGiftPoints(state, asOfDate = state.asOfDate) {
  return state.personalBatches.reduce((total, batch) => {
    if (asOfDate && batch.expiresOn < asOfDate) return total;
    return total + batch.remaining;
  }, 0);
}

export function eligibleTeams(state) {
  return state.teams.filter(
    (team) => team.ownerId === state.currentUserId && team.status === "active",
  );
}

export function validateTransfer(state, teamId, amount, asOfDate = state.asOfDate) {
  if (!eligibleTeams(state).some((team) => team.id === teamId)) {
    return { valid: false, message: "请选择自己创建的团队" };
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return { valid: false, message: "请输入大于 0 的转移数量" };
  }
  if (amount > availableGiftPoints(state, asOfDate)) {
    return { valid: false, message: "转移数量不能超过可用赠送积分" };
  }
  return { valid: true, message: "" };
}

export function applyTransfer(state, { transferId, teamId, amount, occurredAt, asOfDate = state.asOfDate }) {
  if ((state.transfers ?? []).some((transfer) => transfer.transferId === transferId)) {
    throw new Error("请勿重复提交");
  }

  const validation = validateTransfer(state, teamId, amount, asOfDate);
  if (!validation.valid) throw new Error(validation.message);

  const next = {
    ...state,
    personalBatches: state.personalBatches.map((batch) => ({ ...batch })),
    teams: state.teams.map((team) => ({
      ...team,
      giftBatches: (team.giftBatches ?? []).map((batch) => ({ ...batch })),
      records: [...(team.records ?? [])],
    })),
    transfers: [...(state.transfers ?? [])],
    personalRecords: [...(state.personalRecords ?? [])],
    teamRecords: [...(state.teamRecords ?? [])],
  };
  const team = next.teams.find((candidate) => candidate.id === teamId);
  let remaining = amount;
  let allocationIndex = 0;
  const allocatedBatches = [];

  [...next.personalBatches]
    .sort((left, right) => left.expiresOn.localeCompare(right.expiresOn))
    .forEach((batch) => {
      if (asOfDate && batch.expiresOn < asOfDate) return;
      if (remaining <= 0 || batch.remaining <= 0) return;
      const allocated = Math.min(batch.remaining, remaining);
      if (allocated <= 0) return;
      const nextBatch = next.personalBatches.find((candidate) => candidate.id === batch.id);
      nextBatch.remaining -= allocated;
      allocatedBatches.push({ amount: allocated, expiresOn: batch.expiresOn });
      team.giftBatches.push({
        id: `${transferId}-${allocationIndex++}`,
        amount: allocated,
        expiresOn: batch.expiresOn,
      });
      remaining -= allocated;
    });

  next.transfers.push({ transferId, teamId, amount, occurredAt });
  const personalRecord = {
    transferId,
    label: "转入团队",
    teamId,
    teamName: team.name,
    amount: -amount,
    occurredAt,
    allocatedBatches,
  };
  const teamRecord = {
    transferId,
    label: "个人转入",
    sourceUserId: state.currentUserId,
    sourceAccount: state.currentUserAccount ?? state.currentUserId,
    teamId,
    amount,
    occurredAt,
    allocatedBatches,
  };
  next.personalRecords.push(personalRecord);
  next.teamRecords.push(teamRecord);
  team.records.push(teamRecord);
  return next;
}
