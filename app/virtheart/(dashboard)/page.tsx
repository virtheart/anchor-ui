"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { useAdmin } from "../components/admin-context";
import { Icon } from "../components/icons";
import { apiJson, type Overview } from "../lib/api";
import { actionLabel, formatDateTime, isFailedAction } from "../lib/format";

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 6) {
    return "夜深了";
  }
  if (hour < 12) {
    return "早上好";
  }
  if (hour < 18) {
    return "下午好";
  }
  return "晚上好";
}

export default function OverviewPage() {
  const { admin } = useAdmin();
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const result = await apiJson<Overview>("/api/admin/overview");
      setData(result);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "加载概览失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiJson<Overview>("/api/admin/overview")
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError("");
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "加载概览失败");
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

  const queueCount = data ? data.email.pending + data.email.sending : 0;

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">
            {greeting()}，{admin.display_name}
          </h1>
          <p className="vh-page-subtitle">这是 HostBox 后台今天的运行概况。</p>
        </div>
        <div className="vh-actions">
          <button
            type="button"
            className="vh-btn vh-btn-secondary vh-btn-sm"
            onClick={() => {
              setLoading(true);
              setError("");
              void load();
            }}
            disabled={loading}
          >
            <Icon name="refresh" size={15} />
            {loading ? "刷新中…" : "刷新"}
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

      {!data && loading ? (
        <div className="vh-card">
          <div className="vh-loading">
            <span className="vh-spinner" />
            正在加载概览…
          </div>
        </div>
      ) : null}

      {data ? (
        <>
          <div className="vh-stats">
            <div className="vh-stat">
              <div className="vh-stat-head">
                <span className="vh-stat-icon">
                  <Icon name="users" size={18} />
                </span>
                <span className="vh-stat-label">管理员</span>
              </div>
              <div className="vh-stat-value">{data.active_admin_count}</div>
              <div className="vh-stat-foot">共 {data.admin_count} 个账号</div>
            </div>
            <div className="vh-stat is-accent">
              <div className="vh-stat-head">
                <span className="vh-stat-icon">
                  <Icon name="mail" size={18} />
                </span>
                <span className="vh-stat-label">邮件已发送</span>
              </div>
              <div className="vh-stat-value">{data.email.sent}</div>
              <div className="vh-stat-foot">累计成功发送</div>
            </div>
            <div className="vh-stat">
              <div className="vh-stat-head">
                <span className="vh-stat-icon">
                  <Icon name="send" size={18} />
                </span>
                <span className="vh-stat-label">待发送</span>
              </div>
              <div className="vh-stat-value">{queueCount}</div>
              <div className="vh-stat-foot">队列中的邮件</div>
            </div>
            <div className={`vh-stat ${data.email.failed > 0 ? "is-danger" : ""}`}>
              <div className="vh-stat-head">
                <span className="vh-stat-icon">
                  <Icon name="alert" size={18} />
                </span>
                <span className="vh-stat-label">发送失败</span>
              </div>
              <div className="vh-stat-value">{data.email.failed}</div>
              <div className="vh-stat-foot">
                {data.email.failed > 0 ? "需要关注" : "暂无失败记录"}
              </div>
            </div>
          </div>

          <div className="vh-grid-2">
            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">邮件服务</h2>
                  <p className="vh-card-desc">当前 SMTP 发件配置与近况。</p>
                </div>
                <span
                  className={`vh-pill ${data.email_configured ? "is-success" : "is-accent"}`}
                >
                  <span
                    className={`vh-status-dot ${data.email_configured ? "" : "is-off"}`}
                  />
                  {data.email_configured ? "已配置" : "待配置"}
                </span>
              </div>
              <div className="vh-email-hero">
                <span className="vh-email-hero-icon">
                  <Icon name="mail" size={22} />
                </span>
                <div className="vh-email-hero-main">
                  <span className="vh-email-hero-label">当前发件服务</span>
                  <span className="vh-email-hero-host">{data.email_host}</span>
                  <span className="vh-email-hero-from">{data.email_from_address}</span>
                </div>
              </div>
              <div className="vh-kv">
                <div className="vh-kv-row">
                  <span className="vh-kv-label">队列中邮件</span>
                  <span className="vh-kv-value">{queueCount} 封</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">最近 7 天操作</span>
                  <span className="vh-kv-value">{data.audit_events_7d} 条</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">测试邮件</span>
                  <span className="vh-kv-value">
                    {data.email.sent > 0 ? "已成功发送" : "尚未发送"}
                  </span>
                </div>
              </div>
              <div className="vh-card-footer">
                <span className="vh-hint">密码不会在后台回显</span>
                <Link className="vh-link" href="/virtheart/settings/email">
                  管理邮件设置
                  <Icon name="arrow" size={14} />
                </Link>
              </div>
            </section>

            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">最近操作</h2>
                  <p className="vh-card-desc">后台最近 8 条审计记录。</p>
                </div>
                <Link className="vh-link" href="/virtheart/audit">
                  查看全部
                  <Icon name="arrow" size={14} />
                </Link>
              </div>

              {data.recent_audits.length === 0 ? (
                <div className="vh-empty">暂无操作记录</div>
              ) : (
                <div className="vh-table-wrap">
                  <table className="vh-table">
                    <thead>
                      <tr>
                        <th>操作</th>
                        <th className="vh-hide-sm">操作者</th>
                        <th className="vh-hide-sm">时间</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.recent_audits.map((log) => (
                        <tr key={log.id}>
                          <td>
                            <span
                              className={`vh-pill ${
                                isFailedAction(log.action) ? "is-danger" : ""
                              }`}
                            >
                              {actionLabel(log.action)}
                            </span>
                          </td>
                          <td className="vh-hide-sm is-secondary">
                            {log.admin_email ? (
                              <span>{log.admin_email}</span>
                            ) : (
                              "系统"
                            )}
                          </td>
                          <td className="vh-hide-sm is-tertiary is-nowrap">
                            {formatDateTime(log.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        </>
      ) : null}
    </>
  );
}
