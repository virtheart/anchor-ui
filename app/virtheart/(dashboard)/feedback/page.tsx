"use client";

import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../components/icons";
import {
  apiJson,
  type FeedbackCategory,
  type FeedbackItem,
  type FeedbackList,
  type FeedbackStatus,
} from "../../lib/api";
import {
  feedbackCategoryLabel,
  feedbackStatusLabel,
  formatDateTime,
  initialOf,
} from "../../lib/format";

type Notice = {
  tone: "success" | "danger";
  text: string;
};

const STATUS_OPTIONS: { value: FeedbackStatus; label: string }[] = [
  { value: "open", label: "待处理" },
  { value: "in_progress", label: "处理中" },
  { value: "resolved", label: "已解决" },
  { value: "closed", label: "已关闭" },
];

const CATEGORY_OPTIONS: { value: FeedbackCategory; label: string }[] = [
  { value: "bug", label: "问题反馈" },
  { value: "idea", label: "功能建议" },
  { value: "other", label: "其他" },
];

function userLabel(item: FeedbackItem): string {
  return item.user_display_name ?? item.user_phone ?? item.user_email ?? "未知用户";
}

function statusTone(status: FeedbackStatus): string {
  if (status === "open") {
    return "is-accent";
  }
  if (status === "in_progress") {
    return "is-dark";
  }
  if (status === "resolved") {
    return "is-success";
  }
  return "";
}

export default function FeedbackPage() {
  const [data, setData] = useState<FeedbackList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState({ q: "", status: "" as FeedbackStatus | "", category: "" as FeedbackCategory | "" });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{
    id: string;
    status: FeedbackStatus;
    note: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const params = new URLSearchParams({ limit: "50" });
    if (filters.q) {
      params.set("q", filters.q);
    }
    if (filters.status) {
      params.set("status", filters.status);
    }
    if (filters.category) {
      params.set("category", filters.category);
    }
    try {
      const result = await apiJson<FeedbackList>(`/api/admin/feedback?${params.toString()}`);
      setData(result);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "加载反馈失败");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ limit: "50" });
    if (filters.q) {
      params.set("q", filters.q);
    }
    if (filters.status) {
      params.set("status", filters.status);
    }
    if (filters.category) {
      params.set("category", filters.category);
    }
    apiJson<FeedbackList>(`/api/admin/feedback?${params.toString()}`)
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError("");
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "加载反馈失败");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [filters]);

  const selected = data?.items.find((item) => item.id === selectedId) ?? null;
  const activeDraft =
    selected && draft && draft.id === selected.id
      ? draft
      : selected
        ? { id: selected.id, status: selected.status, note: selected.admin_note ?? "" }
        : null;

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !activeDraft) {
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const updated = await apiJson<FeedbackItem>(`/api/admin/feedback/${selected.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: activeDraft.status,
          admin_note: activeDraft.note.trim() || null,
        }),
      });
      setData((current) =>
        current
          ? {
              ...current,
              items: current.items.map((item) => (item.id === updated.id ? updated : item)),
            }
          : current,
      );
      setNotice({ tone: "success", text: "反馈已更新" });
      void load();
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "更新反馈失败",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">意见反馈</h1>
          <p className="vh-page-subtitle">
            处理 App 内提交的问题与建议，更新状态后用户可在「我的反馈」看到处理结果。
          </p>
        </div>
        <div className="vh-actions">
          <button
            type="button"
            className="vh-btn vh-btn-secondary vh-btn-sm"
            onClick={() => {
              setLoading(true);
              void load();
            }}
            disabled={loading}
          >
            <Icon name="refresh" size={15} />
            刷新
          </button>
        </div>
      </div>

      {error ? (
        <div className="vh-alert is-danger is-page" role="alert">
          <span className="vh-alert-icon">
            <Icon name="alert" size={16} />
          </span>
          {error}
        </div>
      ) : null}

      {notice ? (
        <div className={`vh-alert ${notice.tone === "danger" ? "is-danger" : "is-success"} is-page`}>
          <span className="vh-alert-icon">
            <Icon name={notice.tone === "danger" ? "alert" : "check"} size={16} />
          </span>
          {notice.text}
        </div>
      ) : null}

      <div className="vh-stats">
        {STATUS_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`vh-stat ${option.value === "open" && (data?.counts.open ?? 0) > 0 ? "is-accent" : ""}`}
            style={{ textAlign: "left", cursor: "pointer", border: 0, width: "100%" }}
            onClick={() => {
              setLoading(true);
              setFilters((current) => ({
                ...current,
                status: current.status === option.value ? "" : option.value,
              }));
            }}
          >
            <div className="vh-stat-head">
              <span className="vh-stat-icon">
                <Icon name="chat" size={18} />
              </span>
              <span className="vh-stat-label">{option.label}</span>
            </div>
            <div className="vh-stat-value">{data?.counts[option.value] ?? 0}</div>
            <div className="vh-stat-foot">
              {filters.status === option.value ? "已按此状态筛选" : "点击筛选"}
            </div>
          </button>
        ))}
      </div>

      <section className="vh-card">
        <form
          className="vh-toolbar"
          onSubmit={(event) => {
            event.preventDefault();
            setLoading(true);
            setNotice(null);
            setFilters((current) => ({ ...current, q: search.trim() }));
          }}
        >
          <div className="vh-search">
            <input
              className="vh-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="搜索内容、联系方式或用户"
              aria-label="搜索反馈"
            />
          </div>
          <select
            className="vh-select vh-filter"
            value={filters.category}
            onChange={(event) => {
              setLoading(true);
              setFilters((current) => ({
                ...current,
                category: event.target.value as FeedbackCategory | "",
              }));
            }}
            aria-label="按类型筛选"
          >
            <option value="">全部类型</option>
            {CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <button type="submit" className="vh-btn vh-btn-primary vh-btn-sm" disabled={loading}>
            搜索
          </button>
        </form>
      </section>

      <div className="vh-grid-detail">
        <section className="vh-card">
          <div className="vh-card-header">
            <div>
              <h2 className="vh-card-title">反馈列表</h2>
              <p className="vh-card-desc">
                共 {data?.total ?? 0} 条{filters.status ? `（${feedbackStatusLabel(filters.status)}）` : ""}
              </p>
            </div>
          </div>

          {loading && !data ? (
            <div className="vh-loading">
              <span className="vh-spinner" />
              正在加载反馈…
            </div>
          ) : null}

          {data && data.items.length === 0 ? <div className="vh-empty">暂无反馈</div> : null}

          {data && data.items.length > 0 ? (
            <div className="vh-table-wrap">
              <table className="vh-table">
                <thead>
                  <tr>
                    <th>用户</th>
                    <th>内容</th>
                    <th>状态</th>
                    <th className="vh-hide-sm">提交时间</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      style={{ cursor: "pointer" }}
                    >
                      <td>
                        <div className="vh-user-cell">
                          <span className="vh-avatar">{initialOf(userLabel(item), item.id)}</span>
                          <div className="vh-user-cell-text">
                            <div className="vh-user-name">{userLabel(item)}</div>
                            <div className="vh-user-meta">
                              {feedbackCategoryLabel(item.category)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div className="vh-truncate" style={{ maxWidth: 260 }}>
                          {item.content}
                        </div>
                      </td>
                      <td>
                        <span className={`vh-pill ${statusTone(item.status)}`}>
                          {feedbackStatusLabel(item.status)}
                        </span>
                      </td>
                      <td className="vh-hide-sm is-tertiary is-nowrap">
                        {formatDateTime(item.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>

        <section className="vh-card">
          {!selected ? (
            <div className="vh-empty">选择左侧反馈查看详情与处理</div>
          ) : (
            <>
              <div className="vh-card-header">
                <div className="vh-user-cell">
                  <span className="vh-avatar">{initialOf(userLabel(selected), selected.id)}</span>
                  <div className="vh-user-cell-text">
                    <div className="vh-user-name">{userLabel(selected)}</div>
                    <div className="vh-user-meta">
                      <span className="vh-mono">
                        {selected.user_phone ?? selected.user_email ?? selected.app_user_id}
                      </span>
                    </div>
                  </div>
                </div>
                <span className={`vh-pill ${statusTone(selected.status)}`}>
                  {feedbackStatusLabel(selected.status)}
                </span>
              </div>

              <div className="vh-feedback-content">{selected.content}</div>

              <div className="vh-kv">
                <div className="vh-kv-row">
                  <span className="vh-kv-label">类型</span>
                  <span className="vh-kv-value">{feedbackCategoryLabel(selected.category)}</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">页面</span>
                  <span className="vh-kv-value">{selected.page ?? "—"}</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">版本 / 平台</span>
                  <span className="vh-kv-value">
                    {selected.app_version ?? "—"} · {selected.platform ?? "—"}
                  </span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">联系方式</span>
                  <span className="vh-kv-value">{selected.contact ?? "—"}</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">提交时间</span>
                  <span className="vh-kv-value">{formatDateTime(selected.created_at)}</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">解决时间</span>
                  <span className="vh-kv-value">{formatDateTime(selected.resolved_at)}</span>
                </div>
              </div>

              <form onSubmit={save} style={{ marginTop: 16 }}>
                <div className="vh-form-grid">
                  <div className="vh-field is-wide">
                    <label className="vh-label" htmlFor="feedback-status">
                      处理状态
                    </label>
                    <select
                      id="feedback-status"
                      className="vh-select"
                      value={activeDraft?.status ?? "open"}
                      onChange={(event) =>
                        setDraft({
                          id: selected.id,
                          status: event.target.value as FeedbackStatus,
                          note: activeDraft?.note ?? "",
                        })
                      }
                      disabled={saving}
                    >
                      {STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="vh-field is-wide">
                    <label className="vh-label" htmlFor="feedback-note">
                      处理备注
                    </label>
                    <textarea
                      id="feedback-note"
                      className="vh-textarea"
                      value={activeDraft?.note ?? ""}
                      onChange={(event) =>
                        setDraft({
                          id: selected.id,
                          status: activeDraft?.status ?? selected.status,
                          note: event.target.value,
                        })
                      }
                      placeholder="给用户看的处理说明，最多 2000 字"
                      rows={4}
                      maxLength={2000}
                      disabled={saving}
                    />
                  </div>
                </div>
                <div className="vh-card-footer">
                  <span className="vh-hint">保存后会同步到 App「我的反馈」</span>
                  <button type="submit" className="vh-btn vh-btn-primary" disabled={saving}>
                    {saving ? (
                      <>
                        <span className="vh-spinner is-light" />
                        保存中
                      </>
                    ) : (
                      "保存处理结果"
                    )}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>
    </>
  );
}
