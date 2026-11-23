"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../components/icons";
import { ImagePreview } from "../../components/image-preview";
import { ModerationProgress } from "../../components/moderation-progress";
import { apiJson } from "../../lib/api";
import { formatDateTime } from "../../lib/format";
import {
  type ModerationReview,
  type ModerationReviewPage,
  REVIEW_STATUS_LABEL,
  STATUS_TONE,
  TARGET_LABEL,
  reviewProgressText,
  reviewSteps,
} from "../../lib/moderation";

const STATUS_TABS: { value: string; label: string }[] = [
  { value: "pending", label: "待处理" },
  { value: "approved", label: "已通过" },
  { value: "rejected", label: "已拒绝" },
  { value: "all", label: "全部" },
];

export default function ModerationQueuePage() {
  const [status, setStatus] = useState("pending");
  const [data, setData] = useState<ModerationReviewPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (nextStatus: string) => {
    setLoading(true);
    setError("");
    try {
      const page = await apiJson<ModerationReviewPage>(
        `/api/admin/moderation/reviews?status=${nextStatus}&limit=50`,
      );
      setData(page);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "加载审核队列失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(status);
  }, [load, status]);

  async function decide(item: ModerationReview, approved: boolean, note: string) {
    if (!approved && !note.trim()) {
      setError("拒绝时必须填写理由");
      return;
    }
    setBusy(item.id);
    setError("");
    try {
      await apiJson(`/api/admin/moderation/reviews/${item.id}/decide`, {
        method: "POST",
        body: JSON.stringify({ approved, reason: note.trim() }),
      });
      setRejecting(null);
      setReason("");
      await load(status);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "提交审核决定失败");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <div className="vh-actions" style={{ marginBottom: 16 }}>
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            className={`vh-btn vh-btn-sm ${status === tab.value ? "vh-btn-primary" : "vh-btn-secondary"}`}
            onClick={() => setStatus(tab.value)}
          >
            {tab.label}
          </button>
        ))}
        <button
          type="button"
          className="vh-btn vh-btn-secondary vh-btn-sm"
          onClick={() => void load(status)}
          disabled={loading}
        >
          <Icon name="refresh" size={15} />
          刷新
        </button>
      </div>

      {error ? (
        <div className="vh-alert is-danger">
          <span className="vh-alert-icon">
            <Icon name="alert" size={16} />
          </span>
          {error}
        </div>
      ) : null}

      {loading && !data ? (
        <div className="vh-card">
          <div className="vh-loading">
            <span className="vh-spinner" />
            正在加载…
          </div>
        </div>
      ) : null}

      {data && data.items.length === 0 ? (
        <div className="vh-card">
          <div className="vh-empty">
            {status === "pending" ? "没有待处理的审核" : "没有符合条件的记录"}
          </div>
        </div>
      ) : null}

      {data?.items.map((item) => {
        const isAvatar = item.target === "avatar";
        const targetLabel = TARGET_LABEL[item.target];
        const newValue = isAvatar ? "—" : (item.payload.text ?? "—");
        const oldValue = isAvatar ? "—" : (item.baseline?.text ?? "—");
        const baselineVersion = item.baseline?.version ?? null;
        const pendingVersion = item.payload.version ?? null;
        // 审核单里存的是提交时的快照：左图固定取 baseline 版本，不能再读实时头像，
        // 否则通过后用户指针已切到新图，左右会显示成同一张。
        const baselineAvatarSrc = baselineVersion
          ? `/api/app/avatars/${item.app_user_id}?v=${baselineVersion}`
          : `/api/app/avatars/${item.app_user_id}?v=legacy`;
        const hasBaselineAvatar = Boolean(baselineVersion || item.baseline?.url);
        const pendingLabel = item.status === "pending" ? "待审" : "审核后";
        const steps = reviewSteps(item);

        return (
          <article className="vh-card vh-review" key={item.id}>
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">
                  {item.display_name}
                  <span
                    className={`vh-pill ${isAvatar ? "" : "is-accent"}`}
                    style={{ marginLeft: 8 }}
                  >
                    {targetLabel}
                  </span>
                  <span
                    className={`vh-pill ${STATUS_TONE[item.status]}`}
                    style={{ marginLeft: 6 }}
                  >
                    {REVIEW_STATUS_LABEL[item.status]}
                  </span>
                </h2>
                <p className="vh-card-desc">
                  提交于 {formatDateTime(item.created_at)}
                  {item.submit_ip ? ` · IP ${item.submit_ip}` : ""}
                  {item.decided_at ? ` · 落定于 ${formatDateTime(item.decided_at)}` : ""}
                  {item.reviewer_email ? ` · 审核人 ${item.reviewer_email}` : ""}
                </p>
              </div>
              <Link
                className="vh-btn vh-btn-secondary vh-btn-sm"
                href={`/virtheart/users/${item.app_user_id}`}
              >
                用户详情
              </Link>
            </div>

            <div className="vh-review-body">
              <div className="vh-review-compare">
                <div className="vh-review-side">
                  <span className="vh-label">审核前{targetLabel}</span>
                  {isAvatar ? (
                    hasBaselineAvatar ? (
                      <ImagePreview
                        src={baselineAvatarSrc}
                        alt="审核前头像"
                        label="审核前生效头像"
                      />
                    ) : (
                      <span className="vh-hint">无头像</span>
                    )
                  ) : (
                    <div className="vh-value-box">{oldValue}</div>
                  )}
                </div>

                <div className="vh-review-arrow" aria-hidden="true">
                  →
                </div>

                <div className="vh-review-side">
                  <span className="vh-label">
                    {pendingLabel}{targetLabel}
                    {item.status === "pending" ? (
                      <span className="vh-hint"> · 尚未生效</span>
                    ) : null}
                  </span>
                  {isAvatar ? (
                    pendingVersion ? (
                      <ImagePreview
                        src={`/api/app/avatars/${item.app_user_id}?v=${pendingVersion}`}
                        alt={`${pendingLabel}头像`}
                        label={`${pendingLabel}头像（点击图片可放大）`}
                        highlighted
                      />
                    ) : (
                      <span className="vh-hint">—</span>
                    )
                  ) : (
                    <div className="vh-value-box is-strong">{newValue}</div>
                  )}
                </div>
              </div>

              <div className="vh-review-progress">
                <div className="vh-review-progress-head">
                  <span className="vh-label">审核进度</span>
                  <span className="vh-hint">{reviewProgressText(item)}</span>
                </div>
                <ModerationProgress steps={steps} />
              </div>
            </div>

            {item.status === "pending" ? (
              <div className="vh-card-footer">
                <span className="vh-hint">
                  {item.stage === "manual"
                    ? "确认内容合规后点「通过并生效」，会立刻替换用户看到的值"
                    : "等待自动审核落定，也可以直接人工判定"}
                </span>
                <div className="vh-actions">
                  <button
                    type="button"
                    className="vh-btn vh-btn-secondary"
                    onClick={() => {
                      setRejecting(rejecting === item.id ? null : item.id);
                      setReason("");
                    }}
                    disabled={busy === item.id}
                  >
                    拒绝
                  </button>
                  <button
                    type="button"
                    className="vh-btn vh-btn-primary"
                    onClick={() => void decide(item, true, "")}
                    disabled={busy === item.id}
                  >
                    {busy === item.id ? "提交中…" : "通过并生效"}
                  </button>
                </div>
              </div>
            ) : null}

            {rejecting === item.id ? (
              <div className="vh-field" style={{ marginTop: 12 }}>
                <label className="vh-label" htmlFor={`reason-${item.id}`}>
                  拒绝理由（会发给用户）
                </label>
                <input
                  id={`reason-${item.id}`}
                  className="vh-input"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="例如：昵称包含违规内容"
                />
                <div className="vh-actions" style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    className="vh-btn vh-btn-secondary vh-btn-sm"
                    onClick={() => setRejecting(null)}
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    className="vh-btn vh-btn-primary vh-btn-sm"
                    onClick={() => void decide(item, false, reason)}
                    disabled={busy === item.id}
                  >
                    确认拒绝
                  </button>
                </div>
              </div>
            ) : null}
          </article>
        );
      })}
    </>
  );
}
