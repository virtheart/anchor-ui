"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../components/icons";
import { apiJson } from "../../lib/api";
import { formatDateTime } from "../../lib/format";

type ReviewItem = {
  id: string;
  app_user_id: string;
  display_name: string;
  avatar_url: string | null;
  target: "display_name" | "avatar";
  status: "pending" | "approved" | "rejected" | "cancelled";
  stage: "keyword" | "aliyun" | "manual" | "done";
  payload: { text?: string; version?: string };
  baseline: { text?: string; version?: string | null } | null;
  aliyun_result: {
    risk_level?: string;
    labels?: { label: string; description?: string }[];
    skipped?: string;
    fallback?: string;
    polls?: number;
  } | null;
  keyword_result: Record<string, unknown> | null;
  submit_ip: string | null;
  created_at: string;
  decided_at: string | null;
  manual_result: { approved?: boolean; reason?: string } | null;
};

type ReviewPage = { total: number; items: ReviewItem[] };

const STATUS_TABS: { value: string; label: string }[] = [
  { value: "pending", label: "待处理" },
  { value: "approved", label: "已通过" },
  { value: "rejected", label: "已拒绝" },
  { value: "all", label: "全部" },
];

const STAGE_LABEL: Record<string, string> = {
  keyword: "规则",
  aliyun: "阿里云",
  manual: "人工",
  done: "完成",
};

const SKIP_LABEL: Record<string, string> = {
  not_configured: "未配置密钥",
  budget_exceeded: "超预算降级",
  budget_rejected: "超预算拒绝",
  storage_not_public: "存储不可公网访问",
  image_unavailable: "审核配图获取失败",
};

const RISK_TONE: Record<string, string> = {
  high: "is-danger",
  medium: "is-warning",
  low: "is-accent",
  none: "is-accent",
};

export default function ModerationQueuePage() {
  const [status, setStatus] = useState("pending");
  const [data, setData] = useState<ReviewPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (nextStatus: string) => {
    setLoading(true);
    setError("");
    try {
      const page = await apiJson<ReviewPage>(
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

  async function decide(item: ReviewItem, approved: boolean, note: string) {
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
        const newLabel = isAvatar
          ? "新头像"
          : (item.payload.text ?? "—");
        const oldLabel = isAvatar
          ? item.baseline?.version
            ? "当前头像"
            : "无头像"
          : (item.baseline?.text ?? "—");
        const risk = item.aliyun_result?.risk_level ?? "";
        return (
          <div className="vh-card" key={item.id}>
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">
                  {item.display_name}
                  <span className={`vh-pill ${isAvatar ? "" : "is-accent"}`} style={{ marginLeft: 8 }}>
                    {isAvatar ? "头像" : "昵称"}
                  </span>
                  <span className="vh-pill" style={{ marginLeft: 6 }}>
                    {STAGE_LABEL[item.stage] ?? item.stage}
                  </span>
                  {risk ? (
                    <span className={`vh-pill ${RISK_TONE[risk] ?? ""}`} style={{ marginLeft: 6 }}>
                      阿里云 {risk}
                    </span>
                  ) : null}
                </h2>
                <p className="vh-card-desc">
                  提交于 {formatDateTime(item.created_at)}
                  {item.submit_ip ? ` · IP ${item.submit_ip}` : ""}
                  {item.decided_at ? ` · 处理于 ${formatDateTime(item.decided_at)}` : ""}
                </p>
              </div>
              <Link
                className="vh-btn vh-btn-secondary vh-btn-sm"
                href={`/virtheart/users/${item.app_user_id}`}
              >
                用户详情
              </Link>
            </div>

            <div className="vh-form-grid">
              <div className="vh-field">
                <span className="vh-label">{isAvatar ? "当前头像" : "当前昵称"}</span>
                {isAvatar ? (
                  item.display_name ? (
                    <Image
                      src={`/api/app/avatars/${item.app_user_id}`}
                      alt="当前头像"
                      width={96}
                      height={96}
                      unoptimized
                      style={{ borderRadius: 12 }}
                    />
                  ) : (
                    <span className="vh-hint">无头像</span>
                  )
                ) : (
                  <div className="vh-input" style={{ background: "transparent" }}>
                    {oldLabel}
                  </div>
                )}
              </div>

              <div className="vh-field">
                <span className="vh-label">{isAvatar ? "待审头像" : "待审昵称"}</span>
                {isAvatar && item.payload.version ? (
                  <Image
                    src={`/api/app/avatars/${item.app_user_id}?v=${item.payload.version}`}
                    alt="待审头像"
                    width={96}
                    height={96}
                    unoptimized
                    style={{ borderRadius: 12, border: "2px solid var(--vh-accent, #6366f1)" }}
                  />
                ) : (
                  <div className="vh-input" style={{ background: "transparent" }}>
                    {newLabel}
                  </div>
                )}
              </div>

              <div className="vh-field">
                <span className="vh-label">审核轨迹</span>
                <span className="vh-hint">
                  {item.aliyun_result?.skipped
                    ? `阿里云已跳过：${SKIP_LABEL[item.aliyun_result.skipped] ?? item.aliyun_result.skipped}`
                    : null}
                  {item.aliyun_result?.fallback
                    ? `转人工原因：${item.aliyun_result.fallback}`
                    : null}
                  {item.aliyun_result?.labels?.length
                    ? `命中标签：${item.aliyun_result.labels.map((l) => l.label).join("、")}`
                    : null}
                  {!item.aliyun_result?.skipped && !item.aliyun_result?.labels?.length
                    ? `已轮询 ${item.aliyun_result?.polls ?? 0} 次`
                    : null}
                  {item.manual_result?.reason ? ` · 人工意见：${item.manual_result.reason}` : null}
                </span>
              </div>
            </div>

            {item.status === "pending" ? (
              <div className="vh-card-footer">
                <span className="vh-hint">
                  {item.stage === "aliyun" ? "等待阿里云结果，通常 1 分钟内自动落定" : "需要人工判断"}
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
          </div>
        );
      })}
    </>
  );
}
