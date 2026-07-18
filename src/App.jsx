import { useMemo, useRef, useState } from "react";
import { CreditCard, Gem, List, ReceiptText, Settings, Star, UserRound } from "lucide-react";
import {
  applyTransfer,
  availableGiftPoints,
  eligibleTeams,
  validateTransfer,
} from "./transfer-model.js";
import { loadDemoState, resetDemo as resetStoredDemo, saveDemoState } from "./demo-state.js";

const navItems = [
  { label: "个人信息", icon: UserRound },
  { label: "会员信息", icon: Star },
  { label: "账单管理", icon: CreditCard },
  { label: "开票信息", icon: ReceiptText },
  { label: "积分明细", icon: List },
  { label: "偏好设置", icon: Settings },
];

function formatPoints(value) {
  return new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 2 }).format(value);
}

function createTransferId() {
  return globalThis.crypto?.randomUUID?.() ?? `transfer-${Date.now()}`;
}

function formDialog(teamOptions, state, form, setForm, onCancel, onNext) {
  const balance = availableGiftPoints(state);
  const hasTeams = teamOptions.length > 0;

  return (
    <div className="dialog-backdrop" role="presentation">
      <section className="transfer-dialog" role="dialog" aria-modal="true" aria-labelledby="transfer-title">
        <div className="dialog-heading">
          <div>
            <span className="dialog-eyebrow">赠送积分</span>
            <h2 id="transfer-title">转入团队</h2>
          </div>
          <button className="icon-button" type="button" aria-label="关闭" onClick={onCancel}>×</button>
        </div>

        <div className="transfer-fields">
          <div className="balance-strip">
            <span>可转赠送积分</span>
            <strong>{formatPoints(balance)}</strong>
          </div>

          <label className="field">
            <span>转入团队</span>
            <select
              value={form.teamId}
              disabled={!hasTeams}
              onChange={(event) => setForm({ ...form, teamId: event.target.value, error: "" })}
            >
              {hasTeams ? teamOptions.map((team) => <option key={team.id} value={team.id}>{team.name}</option>) : <option value="">暂无可转入的团队</option>}
            </select>
            {!hasTeams && <small className="field-error">暂无可转入的团队，请先创建团队</small>}
          </label>

          <label className="field">
            <span>转移数量</span>
            <div className="amount-control">
              <input
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={form.amount}
                placeholder="请输入数量"
                onChange={(event) => setForm({ ...form, amount: event.target.value, error: "" })}
              />
              <button className="all-button" type="button" disabled={balance <= 0} onClick={() => setForm({ ...form, amount: String(balance), error: "" })}>全部转入</button>
            </div>
            {form.error && <small className="field-error">{form.error}</small>}
          </label>
        </div>

        <div className="dialog-actions">
          <button className="button button-quiet" type="button" onClick={onCancel}>取消</button>
          <button className="button button-primary" type="button" disabled={!hasTeams} onClick={onNext}>下一步</button>
        </div>
      </section>
    </div>
  );
}

export function App({ initialState }) {
  const [state, setState] = useState(() => initialState ?? loadDemoState());
  const [dialog, setDialog] = useState(null);
  const submittingRef = useRef(false);
  const giftPoints = availableGiftPoints(state);
  const teamOptions = useMemo(() => eligibleTeams(state), [state]);

  const openTransferDialog = () => {
    setDialog({
      step: "form",
      teamId: teamOptions[0]?.id ?? "",
      amount: "",
      error: giftPoints > 0 ? "" : "暂无可转赠送积分",
    });
  };

  const closeDialog = () => {
    submittingRef.current = false;
    setDialog(null);
  };

  const showConfirmStep = () => {
    const amount = Number(dialog.amount);
    const result = validateTransfer(state, dialog.teamId, amount);
    if (!result.valid) {
      setDialog({ ...dialog, error: result.message });
      return;
    }
    setDialog({ ...dialog, step: "confirm", amount: String(amount), error: "" });
  };

  const confirmTransfer = () => {
    if (submittingRef.current || dialog?.step !== "confirm") return;
    submittingRef.current = true;
    const teamId = dialog.teamId;
    const amount = Number(dialog.amount);
    const latestState = loadDemoState();
    setState(latestState);
    try {
      const next = applyTransfer(latestState, {
        transferId: createTransferId(),
        teamId,
        amount,
        occurredAt: new Date().toISOString(),
      });
      saveDemoState(next);
      setState(next);
      setDialog({ step: "success", teamId, amount });
    } catch (error) {
      const validation = validateTransfer(latestState, teamId, amount);
      submittingRef.current = false;
      setState(latestState);
      setDialog({
        ...dialog,
        step: "form",
        error: validation.valid ? (error.message || "转移失败，请稍后重试") : validation.message,
      });
    }
  };

  const resetDemo = () => {
    setState(resetStoredDemo());
    closeDialog();
  };

  const selectedTeam = state.teams.find((team) => team.id === dialog?.teamId);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-title"><UserRound className="sidebar-mark" aria-hidden="true" size={16} strokeWidth={1.7} />个人信息</div>
        <nav aria-label="个人中心">
          {navItems.map(({ label, icon: Icon }) => (
            <button className={`nav-item ${label === "会员信息" ? "selected" : ""}`} key={label} type="button">
              <Icon className="nav-icon" aria-hidden="true" size={16} strokeWidth={1.7} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="content">
        <section className="membership-summary" aria-labelledby="membership-title">
          <div className="summary-title"><span className="summary-icon" aria-hidden="true"><Gem size={12} strokeWidth={2} /></span><h1 id="membership-title">当前会员 · 尊享版</h1></div>
          <div className="capacity-grid">
            <div><span>总容量</span><strong>{state.membership.totalCapacity}</strong></div>
            <div><span>已使用</span><strong>{state.membership.usedCapacity}</strong></div>
            <div><span>剩余</span><strong>{state.membership.remainingCapacity}</strong></div>
          </div>
        </section>

        <section className="points-panel" aria-label="积分信息">
          <div className="notice"><span>温馨提示：您的订阅积分将于2026-07-30到期，充值积分有效期2年，赠送积分分2026-07-30到期，请记得及时使用</span><button type="button" aria-label="关闭提示">×</button></div>
          <div className="formula">
            <div className="formula-item"><span>剩余积分</span><strong>{formatPoints(state.points.subscription + state.points.recharge + giftPoints)}</strong></div>
            <b>=</b>
            <div className="formula-item"><span>订阅积分</span><strong>{formatPoints(state.points.subscription)}</strong></div>
            <b>+</b>
            <div className="formula-item"><span>充值积分</span><strong>{formatPoints(state.points.recharge)}</strong></div>
            <b>+</b>
            <div className="formula-item gift-points"><span>赠送积分</span><div><strong>{formatPoints(giftPoints)}</strong><button className="transfer-link" type="button" disabled={giftPoints <= 0} title={giftPoints <= 0 ? "余额不足" : "转入团队"} onClick={openTransferDialog}>转入团队</button></div></div>
          </div>
          <div className="details-list">
            <div><span>项目创建上限</span><strong>19/300 个</strong></div>
            <div><span>真人项目上限</span><strong>2/300 个</strong></div>
            <div><span>版本积分</span><strong>80/月</strong></div>
            <div><span>订阅方式</span><strong>年付，¥ 2/年</strong></div>
          </div>
        </section>
      </main>

      <div className="prototype-controls"><button type="button" onClick={resetDemo}>重置演示数据</button></div>

      {dialog?.step === "form" && formDialog(teamOptions, state, dialog, setDialog, closeDialog, showConfirmStep)}

      {dialog?.step === "confirm" && (
        <div className="dialog-backdrop" role="presentation">
          <section className="transfer-dialog" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
            <div className="dialog-heading"><div><span className="dialog-eyebrow">转入团队</span><h2 id="confirm-title">确认转入</h2></div><button className="icon-button" type="button" aria-label="关闭" onClick={closeDialog}>×</button></div>
            <div className="confirm-summary"><div><span>目标团队</span><strong>{selectedTeam?.name}</strong></div><div><span>转移数量</span><strong>{formatPoints(Number(dialog.amount))}</strong></div></div>
            <p className="irreversible">转入后成为团队公共赠送积分，且不可撤回</p>
            <div className="dialog-actions"><button className="button button-quiet" type="button" onClick={() => setDialog({ ...dialog, step: "form" })}>返回修改</button><button className="button button-primary" type="button" onClick={confirmTransfer}>确认转入</button></div>
          </section>
        </div>
      )}

      {dialog?.step === "success" && (
        <div className="dialog-backdrop" role="presentation">
          <section className="transfer-dialog success-dialog" role="dialog" aria-modal="true" aria-labelledby="success-title">
            <div className="success-mark" aria-hidden="true">✓</div><h2 id="success-title">转入成功</h2><p><strong>{selectedTeam?.name}</strong><span>{formatPoints(dialog.amount)} 赠送积分</span></p><button className="button button-primary full-width" type="button" onClick={closeDialog}>完成</button>
          </section>
        </div>
      )}
    </div>
  );
}
