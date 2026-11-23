"use client";

import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../components/icons";
import { apiJson, type AuditLogList } from "../../lib/api";
import {
  actionLabel,
  auditTargetLabel,
  formatDateTime,
  isFailedAction,
  targetTypeLabel,
} from "../../lib/format";

/** 把 after 里的关键字段拼成一行摘要，让日志不用点开也能看懂改了什么。 */
function summarizeChange(after: Record<string, unknown> | null): string {
  if (!after) {
    return "";
  }
  const interesting = ["status", "approved", "reason", "role", "plan", "result", "message", "ok"];
  const parts: string[] = [];
  for (const key of interesting) {
    const value = after[key];
    if (value === null || value === undefined || value === "") {
      continue;
    }
    const shown = typeof value === "object" ? JSON.stringify(value) : String(value);
    parts.push(`${key}: ${shown.slice(0, 40)}`);
  }
  return parts.join(" · ");
}

export default function AuditPage() {
  const [data, setData] = useState<AuditLogList | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setData(await apiJson<AuditLogList>("/api/admin/audit-logs?limit=100"));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "加载审计日志失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiJson<AuditLogList>("/api/admin/audit-logs?limit=100")
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError("");
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "加载审计日志失败");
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

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">审计日志</h1>
          <p className="vh-page-subtitle">登录、配置变更与测试邮件都会被记录。</p>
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

      <section className="vh-card">
        <div className="vh-card-header">
          <div>
            <h2 className="vh-card-title">最近记录</h2>
            <p className="vh-card-desc">
              共 {data?.total ?? 0} 条审计记录，当前显示最近 100 条。
            </p>
          </div>
          <span className="vh-pill">
            <Icon name="audit" size={13} />
            只读
          </span>
        </div>

        {loading && !data ? (
          <div className="vh-loading">
            <span className="vh-spinner" />
            正在加载审计日志…
          </div>
        ) : null}

        {data && data.items.length === 0 ? <div className="vh-empty">暂无审计记录</div> : null}

        {data && data.items.length > 0 ? (
          <div className="vh-table-wrap">
            <table className="vh-table">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>操作</th>
                  <th className="vh-hide-sm">操作者</th>
                  <th>对象</th>
                  <th className="vh-hide-sm">IP</th>
                  <th className="vh-hide-sm">详情</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((log) => (
                  <tr key={log.id}>
                    <td className="is-tertiary is-nowrap">{formatDateTime(log.created_at)}</td>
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
                      {log.admin_email ?? "系统 / CLI"}
                    </td>
                    <td className="is-target">
                      <div className="vh-truncate" title={log.target_id ?? ""}>
                        {auditTargetLabel(log.action, log.target_type, log.target_id)}
                      </div>
                      <div className="vh-role-note">{targetTypeLabel(log.target_type)}</div>
                    </td>
                    <td className="vh-hide-sm is-tertiary vh-mono">{log.ip ?? "—"}</td>
                    <td className="vh-hide-sm is-tertiary">
                      <span className="vh-truncate" title={summarizeChange(log.after)}>
                        {summarizeChange(log.after) || "—"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </>
  );
}
