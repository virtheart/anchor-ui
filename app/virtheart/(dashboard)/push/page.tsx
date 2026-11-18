"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../components/icons";
import {
  apiJson,
  type AppUser,
  type AppUserList,
  type PushCampaign,
  type PushCampaignList,
  type PushTargets,
} from "../../lib/api";
import { formatDateTime, formatNumber, initialOf } from "../../lib/format";

type Notice = { tone: "success" | "danger"; text: string };
type Target = "all" | "users";

const STATUS_LABEL: Record<PushCampaign["status"], string> = {
  pending: "处理中",
  sent: "已送达",
  partial: "部分送达",
  failed: "失败",
};

const STATUS_TONE: Record<PushCampaign["status"], string> = {
  pending: "",
  sent: "is-success",
  partial: "is-accent",
  failed: "is-danger",
};

function userLabel(user: AppUser): string {
  return user.display_name || user.email || user.phone || user.id.slice(0, 8);
}

export default function PushPage() {
  const [targets, setTargets] = useState<PushTargets | null>(null);
  const [campaigns, setCampaigns] = useState<PushCampaign[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [target, setTarget] = useState<Target>("all");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<AppUser[]>([]);
  const [selected, setSelected] = useState<AppUser[]>([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const load = useCallback(async () => {
    try {
      const [targetData, campaignData] = await Promise.all([
        apiJson<PushTargets>("/api/admin/push/targets"),
        apiJson<PushCampaignList>("/api/admin/push/campaigns"),
      ]);
      setTargets(targetData);
      setCampaigns(campaignData.items);
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "加载推送数据失败",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiJson<PushTargets>("/api/admin/push/targets"),
      apiJson<PushCampaignList>("/api/admin/push/campaigns"),
    ])
      .then(([targetData, campaignData]) => {
        if (!cancelled) {
          setTargets(targetData);
          setCampaigns(campaignData.items);
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          setNotice({
            tone: "danger",
            text: cause instanceof Error ? cause.message : "加载推送数据失败",
          });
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
  }, []);

  useEffect(() => {
    if (target !== "users") {
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setSearching(true);
      apiJson<AppUserList>(
        `/api/admin/app-users?status=active&limit=20${query.trim() ? `&query=${encodeURIComponent(query.trim())}` : ""}`,
      )
        .then((data) => {
          if (!cancelled) {
            setResults(data.items);
          }
        })
        .catch(() => {
          if (!cancelled) {
            setResults([]);
          }
        })
        .finally(() => {
          if (!cancelled) {
            setSearching(false);
          }
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [target, query]);

  function toggleUser(user: AppUser) {
    setSelected((current) =>
      current.some((item) => item.id === user.id)
        ? current.filter((item) => item.id !== user.id)
        : [...current, user],
    );
    setNotice(null);
  }

  async function send(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim() || !body.trim()) {
      setNotice({ tone: "danger", text: "请填写标题与正文" });
      return;
    }
    if (target === "users" && selected.length === 0) {
      setNotice({ tone: "danger", text: "请选择至少一位目标用户" });
      return;
    }
    const scope =
      target === "all" ? "全部活跃用户" : `${selected.length} 位用户`;
    if (!window.confirm(`确认向${scope}发送「${title.trim()}」？站内通知与系统推送会同时发出。`)) {
      return;
    }

    setSending(true);
    setNotice(null);
    try {
      const campaign = await apiJson<PushCampaign>("/api/admin/push/campaigns", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          body: body.trim(),
          target,
          user_ids: target === "users" ? selected.map((item) => item.id) : [],
        }),
      });
      setCampaigns((current) => [campaign, ...current]);
      setNotice({
        tone: campaign.status === "failed" ? "danger" : "success",
        text:
          campaign.status === "failed"
            ? campaign.error ?? "推送失败，请检查个推配置与设备注册情况"
            : `已发送：站内 ${campaign.user_count} 人，受理 ${campaign.sent_count} 台设备${
                campaign.failed_count > 0 ? `，失败 ${campaign.failed_count} 台` : ""
              }`,
      });
      setTitle("");
      setBody("");
      setSelected([]);
      setQuery("");
      void load();
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "发送推送失败",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">推送通知</h1>
          <p className="vh-page-subtitle">
            编辑公告并同时下发站内通知与个推系统通知。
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

      {targets && !targets.getui_configured ? (
        <div className="vh-alert is-danger is-page">
          <span className="vh-alert-icon">
            <Icon name="alert" size={16} />
          </span>
          <span>
            个推尚未配置，发送后只会产生站内通知。先去{" "}
            <Link href="/virtheart/settings/push" style={{ textDecoration: "underline" }}>
              推送设置
            </Link>{" "}
            填写凭证。
          </span>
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

      <div className="vh-grid-2">
        <form className="vh-card" onSubmit={send}>
          <div className="vh-card-header">
            <div>
              <h2 className="vh-card-title">编辑公告</h2>
              <p className="vh-card-desc">标题与正文会原样出现在通知栏。</p>
            </div>
          </div>

          <div className="vh-form-grid">
            <div className="vh-field is-wide">
              <label className="vh-label" htmlFor="push-title">
                标题 <span className="vh-required">*</span>
              </label>
              <input
                id="push-title"
                className="vh-input"
                value={title}
                maxLength={100}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setNotice(null);
                }}
                placeholder="例如：本周更新已上线"
                disabled={sending}
                required
              />
            </div>
            <div className="vh-field is-wide">
              <label className="vh-label" htmlFor="push-body">
                正文 <span className="vh-required">*</span>
              </label>
              <textarea
                id="push-body"
                className="vh-textarea"
                value={body}
                maxLength={500}
                rows={4}
                onChange={(event) => {
                  setBody(event.target.value);
                  setNotice(null);
                }}
                placeholder="一句话说明这次更新或公告内容。"
                disabled={sending}
                required
              />
              <span className="vh-hint">{body.length} / 500</span>
            </div>
            <div className="vh-field">
              <label className="vh-label" htmlFor="push-target">
                发送范围
              </label>
              <select
                id="push-target"
                className="vh-select"
                value={target}
                onChange={(event) => {
                  setTarget(event.target.value as Target);
                  setNotice(null);
                }}
                disabled={sending}
              >
                <option value="all">
                  全部活跃用户（{formatNumber(targets?.active_users ?? 0)}）
                </option>
                <option value="users">指定用户</option>
              </select>
            </div>
            <div className="vh-field">
              <span className="vh-label">推送覆盖</span>
              <div className="vh-kv-value" style={{ paddingTop: 10 }}>
                {formatNumber(targets?.push_users ?? 0)} 位用户 ·{" "}
                {formatNumber(targets?.devices ?? 0)} 台设备
              </div>
            </div>
          </div>

          {target === "users" ? (
            <div style={{ marginTop: 18 }}>
              <label className="vh-label" htmlFor="push-user-search">
                选择用户
              </label>
              <input
                id="push-user-search"
                className="vh-input"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索昵称、邮箱或手机号"
                autoComplete="off"
                disabled={sending}
              />
              {selected.length > 0 ? (
                <div className="vh-spread" style={{ marginTop: 8 }}>
                  <span className="vh-hint">已选 {selected.length} 位</span>
                  <button
                    type="button"
                    className="vh-btn vh-btn-secondary vh-btn-sm"
                    onClick={() => setSelected([])}
                    disabled={sending}
                  >
                    清空
                  </button>
                </div>
              ) : null}
              <div
                style={{
                  marginTop: 10,
                  maxHeight: 260,
                  overflowY: "auto",
                  border: "1px solid var(--vh-border)",
                  borderRadius: 12,
                }}
              >
                {searching ? (
                  <div className="vh-loading" style={{ padding: 16 }}>
                    <span className="vh-spinner" />
                    搜索中
                  </div>
                ) : results.length === 0 ? (
                  <div className="vh-empty">没有匹配的用户</div>
                ) : (
                  results.map((user) => (
                    <label
                      key={user.id}
                      className="vh-check"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        padding: "10px 12px",
                        borderBottom: "1px solid var(--vh-border)",
                        width: "100%",
                        cursor: sending ? "default" : "pointer",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selected.some((item) => item.id === user.id)}
                        onChange={() => toggleUser(user)}
                        disabled={sending}
                      />
                      <span className="vh-avatar">{initialOf(userLabel(user), user.id)}</span>
                      <span className="vh-user-cell-text">
                        <span className="vh-user-name">{userLabel(user)}</span>
                        <span className="vh-user-meta">
                          {user.email ?? user.phone ?? user.id}
                        </span>
                      </span>
                    </label>
                  ))
                )}
              </div>
            </div>
          ) : null}

          <div className="vh-card-footer">
            <span className="vh-hint">公告同时写入通知中心，离线设备由个推送达。</span>
            <button
              type="submit"
              className="vh-btn vh-btn-primary"
              disabled={sending || loading || (target === "users" && selected.length === 0)}
            >
              {sending ? (
                <>
                  <span className="vh-spinner is-light" />
                  发送中
                </>
              ) : (
                <>
                  <Icon name="send" size={15} />
                  发送推送
                </>
              )}
            </button>
          </div>
        </form>

        <div className="vh-stack-lg">
          <section className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">通知预览</h2>
                <p className="vh-card-desc">系统通知栏中的大致效果。</p>
              </div>
            </div>
            <div
              style={{
                border: "1px solid var(--vh-border)",
                borderRadius: 16,
                padding: 16,
                background: "var(--vh-surface)",
              }}
            >
              <span className="vh-pill is-accent">Anchor 待办</span>
              <div style={{ marginTop: 10, fontWeight: 600, fontSize: 15 }}>
                {title.trim() || "通知标题"}
              </div>
              <div
                className="vh-secondary"
                style={{ marginTop: 4, fontSize: 13, lineHeight: 1.6, whiteSpace: "pre-wrap" }}
              >
                {body.trim() || "这里显示通知正文，建议一句话讲清重点。"}
              </div>
            </div>
          </section>

          <section className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">发送记录</h2>
                <p className="vh-card-desc">最近发送的公告与个推受理结果。</p>
              </div>
            </div>

            {loading && campaigns.length === 0 ? (
              <div className="vh-loading">
                <span className="vh-spinner" />
                正在加载记录…
              </div>
            ) : null}

            {!loading && campaigns.length === 0 ? (
              <div className="vh-empty">还没有发送过公告</div>
            ) : null}

            {campaigns.length > 0 ? (
              <div className="vh-table-wrap">
                <table className="vh-table">
                  <thead>
                    <tr>
                      <th>标题</th>
                      <th>范围</th>
                      <th>受理</th>
                      <th className="vh-hide-sm">时间</th>
                      <th>状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {campaigns.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="vh-user-name">{item.title}</div>
                          {item.error ? (
                            <div className="vh-user-meta is-danger">{item.error}</div>
                          ) : null}
                        </td>
                        <td className="is-secondary">
                          {item.target === "all" ? "全部" : "指定"} ·{" "}
                          {formatNumber(item.user_count)} 人
                        </td>
                        <td className="is-secondary">
                          {formatNumber(item.sent_count)} / {formatNumber(item.cid_count)} 台
                          {item.failed_count > 0 ? (
                            <span className="vh-muted"> · 失败 {item.failed_count}</span>
                          ) : null}
                        </td>
                        <td className="is-secondary vh-hide-sm">
                          {formatDateTime(item.sent_at ?? item.created_at)}
                        </td>
                        <td>
                          <span className={`vh-pill ${STATUS_TONE[item.status]}`}>
                            {STATUS_LABEL[item.status]}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </>
  );
}
