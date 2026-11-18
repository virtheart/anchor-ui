"use client";

import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../components/icons";
import {
  apiJson,
  type BackupRunResult,
  type ReindexResult,
  type SearchStatus,
  type SystemStatus,
} from "../../lib/api";
import { formatDateTime, formatNumber } from "../../lib/format";

type Notice = { tone: "success" | "danger"; text: string };

export default function OpsPage() {
  const [status, setStatus] = useState<SearchStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState<"" | "queue" | "sync">("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [lastResult, setLastResult] = useState<ReindexResult | null>(null);
  const [system, setSystem] = useState<SystemStatus | null>(null);
  const [backupRunning, setBackupRunning] = useState(false);

  const load = useCallback(async () => {
    try {
      const [search, health] = await Promise.all([
        apiJson<SearchStatus>("/api/admin/search/status"),
        apiJson<SystemStatus>("/api/admin/system/status"),
      ]);
      setStatus(search);
      setSystem(health);
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "加载搜索状态失败",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiJson<SearchStatus>("/api/admin/search/status"),
      apiJson<SystemStatus>("/api/admin/system/status"),
    ])
      .then(([search, health]) => {
        if (!cancelled) {
          setStatus(search);
          setSystem(health);
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          setNotice({
            tone: "danger",
            text: cause instanceof Error ? cause.message : "加载搜索状态失败",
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

  async function reindex(mode: "queue" | "sync") {
    if (
      mode === "sync" &&
      !window.confirm("同步重建会在请求内重建全部任务与项目索引，可能耗时较久。继续？")
    ) {
      return;
    }
    setRunning(mode);
    setNotice(null);
    try {
      const result = await apiJson<ReindexResult>("/api/admin/search/reindex", {
        method: "POST",
        body: JSON.stringify({ mode }),
      });
      setLastResult(result);
      setStatus((current) => (current ? { ...current, queue: result.queue } : current));
      setNotice({
        tone: "success",
        text:
          result.mode === "queue"
            ? "重建任务已投递到队列，worker 会异步处理"
            : `同步重建完成：任务 ${formatNumber(result.tasks ?? 0)} 条，项目 ${formatNumber(
                result.projects ?? 0,
              )} 条`,
      });
      void load();
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "重建索引失败",
      });
    } finally {
      setRunning("");
    }
  }

  const meilisearch = status?.meilisearch;
  const queue = status?.queue;

  async function runBackup() {
    if (!window.confirm("立即执行 PostgreSQL 全量备份？会在备份目录生成新的 dump 文件。")) {
      return;
    }
    setBackupRunning(true);
    setNotice(null);
    try {
      const result = await apiJson<BackupRunResult>("/api/admin/system/backups/run", {
        method: "POST",
      });
      setSystem((current) =>
        current ? { ...current, backups: result.backups } : current,
      );
      setNotice({ tone: "success", text: result.message });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "备份失败",
      });
    } finally {
      setBackupRunning(false);
    }
  }

  function formatBytes(value: number): string {
    if (value >= 1024 * 1024) return `${(value / 1024 / 1024).toFixed(1)} MB`;
    if (value >= 1024) return `${(value / 1024).toFixed(0)} KB`;
    return `${value} B`;
  }

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">搜索与运维</h1>
          <p className="vh-page-subtitle">
            依赖健康、任务队列、PostgreSQL 备份与搜索索引重建。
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

      {notice ? (
        <div className={`vh-alert ${notice.tone === "danger" ? "is-danger" : "is-success"} is-page`}>
          <span className="vh-alert-icon">
            <Icon name={notice.tone === "danger" ? "alert" : "check"} size={16} />
          </span>
          {notice.text}
        </div>
      ) : null}

      {loading && !status ? (
        <div className="vh-card">
          <div className="vh-loading">
            <span className="vh-spinner" />
            正在加载服务状态…
          </div>
        </div>
      ) : null}

      {status ? (
        <>
          <div className="vh-grid-2">
            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">Meilisearch</h2>
                  <p className="vh-card-desc">搜索索引可用性与文档数量。</p>
                </div>
                <span className={`vh-pill ${meilisearch?.ok ? "is-success" : "is-danger"}`}>
                  <span className={`vh-status-dot ${meilisearch?.ok ? "" : "is-off"}`} />
                  {meilisearch?.ok ? "在线" : "不可用"}
                </span>
              </div>
              <div className="vh-kv">
                <div className="vh-kv-row">
                  <span className="vh-kv-label">索引开关</span>
                  <span className="vh-kv-value">{meilisearch?.enabled ? "已启用" : "已关闭"}</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">任务索引</span>
                  <span className="vh-kv-value vh-mono">
                    {meilisearch?.tasks_index ?? "—"} ·{" "}
                    {formatNumber(meilisearch?.task_documents ?? 0)} 条
                  </span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">项目索引</span>
                  <span className="vh-kv-value vh-mono">
                    {meilisearch?.projects_index ?? "—"} ·{" "}
                    {formatNumber(meilisearch?.project_documents ?? 0)} 条
                  </span>
                </div>
              </div>
              {meilisearch?.error ? (
                <div className="vh-alert is-danger" style={{ marginTop: 12 }}>
                  <span className="vh-alert-icon">
                    <Icon name="alert" size={16} />
                  </span>
                  {meilisearch.error}
                </div>
              ) : null}
            </section>

            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">任务队列</h2>
                  <p className="vh-card-desc">RabbitMQ 中的搜索索引与后台任务。</p>
                </div>
                <span className={`vh-pill ${queue?.ok ? "is-success" : "is-danger"}`}>
                  <span className={`vh-status-dot ${queue?.ok ? "" : "is-off"}`} />
                  {queue?.ok ? "在线" : "不可用"}
                </span>
              </div>
              <div className="vh-kv">
                <div className="vh-kv-row">
                  <span className="vh-kv-label">队列</span>
                  <span className="vh-kv-value vh-mono">{queue?.queue ?? "—"}</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">待处理消息</span>
                  <span className="vh-kv-value">{formatNumber(queue?.messages ?? 0)}</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">消费者</span>
                  <span className="vh-kv-value">{formatNumber(queue?.consumers ?? 0)}</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">死信</span>
                  <span className="vh-kv-value">{formatNumber(queue?.dead_letters ?? 0)}</span>
                </div>
              </div>
              {queue?.error ? (
                <div className="vh-alert is-danger" style={{ marginTop: 12 }}>
                  <span className="vh-alert-icon">
                    <Icon name="alert" size={16} />
                  </span>
                  {queue.error}
                </div>
              ) : null}
            </section>
          </div>

          {system ? (
            <section className="vh-card" style={{ marginTop: 16 }}>
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">指标告警</h2>
                  <p className="vh-card-desc">
                    后台每两分钟巡检依赖、队列、备份与推送失败情况。
                  </p>
                </div>
                <span
                  className={`vh-pill ${
                    system.alerts.active.length === 0 ? "is-success" : "is-danger"
                  }`}
                >
                  {system.alerts.active.length === 0
                    ? "无活动告警"
                    : `${system.alerts.active.length} 条活动告警`}
                </span>
              </div>
              {system.alerts.active.length === 0 ? (
                <div className="vh-empty">当前没有需要处理的告警</div>
              ) : (
                <div className="vh-stack">
                  {system.alerts.active.map((alert) => (
                    <div
                      key={alert.id}
                      className={`vh-alert ${alert.severity === "critical" ? "is-danger" : ""}`}
                    >
                      <span className="vh-alert-icon">
                        <Icon name="alert" size={16} />
                      </span>
                      <span>
                        <strong>{alert.title}</strong>
                        <span className="vh-muted"> · {alert.detail}</span>
                        {alert.first_seen ? (
                          <span className="vh-muted">
                            {" "}
                            · 始于 {formatDateTime(alert.first_seen)}
                          </span>
                        ) : null}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {system.alerts.history.length > 0 ? (
                <div style={{ marginTop: 14 }}>
                  <div className="vh-label">最近恢复</div>
                  <div className="vh-stack">
                    {system.alerts.history.slice(0, 5).map((alert) => (
                      <div className="vh-spread" key={`${alert.id}-${alert.resolved_at}`}>
                        <span className="vh-secondary">{alert.title}</span>
                        <span className="vh-muted">
                          {formatDateTime(alert.resolved_at)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </section>
          ) : null}

          {system ? (
            <section className="vh-card" style={{ marginTop: 16 }}>
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">服务健康</h2>
                  <p className="vh-card-desc">关键依赖的实时探测结果与延迟。</p>
                </div>
                <span
                  className={`vh-pill ${system.status === "ok" ? "is-success" : "is-danger"}`}
                >
                  <span
                    className={`vh-status-dot ${system.status === "ok" ? "" : "is-off"}`}
                  />
                  {system.status === "ok" ? "全部正常" : "存在异常"}
                </span>
              </div>
              <div className="vh-form-grid">
                {Object.entries(system.checks).map(([name, check]) => (
                  <div className="vh-field" key={name}>
                    <span className="vh-label">{name}</span>
                    <div className="vh-kv-value">
                      <span className={`vh-pill ${check.ok ? "is-success" : "is-danger"}`}>
                        {check.ok ? "正常" : "异常"}
                      </span>
                      {check.ok && check.latency_ms !== undefined ? (
                        <span className="vh-muted" style={{ marginLeft: 8 }}>
                          {check.latency_ms} ms
                        </span>
                      ) : null}
                    </div>
                    {check.error ? (
                      <span className="vh-hint is-danger">{check.error}</span>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {system ? (
            <section className="vh-card" style={{ marginTop: 16 }}>
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">数据库备份</h2>
                  <p className="vh-card-desc">
                    每日自动备份保留 14 天；也可在发布前手动执行一次。
                  </p>
                </div>
                <button
                  type="button"
                  className="vh-btn vh-btn-primary vh-btn-sm"
                  onClick={() => void runBackup()}
                  disabled={backupRunning || !system.backups.available}
                >
                  {backupRunning ? (
                    <>
                      <span className="vh-spinner is-light" />
                      备份中
                    </>
                  ) : (
                    "立即备份"
                  )}
                </button>
              </div>
              {!system.backups.available ? (
                <div className="vh-alert is-danger">
                  <span className="vh-alert-icon">
                    <Icon name="alert" size={16} />
                  </span>
                  备份目录不可用：{system.backups.directory}
                </div>
              ) : system.backups.items.length === 0 ? (
                <div className="vh-empty">还没有备份文件</div>
              ) : (
                <div className="vh-table-wrap">
                  <table className="vh-table">
                    <thead>
                      <tr>
                        <th>文件</th>
                        <th>大小</th>
                        <th>生成时间</th>
                      </tr>
                    </thead>
                    <tbody>
                      {system.backups.items.map((item) => (
                        <tr key={item.name}>
                          <td className="vh-mono">{item.name}</td>
                          <td className="is-secondary">{formatBytes(item.size_bytes)}</td>
                          <td className="is-secondary">{formatDateTime(item.created_at)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ) : null}

          <section className="vh-card" style={{ marginTop: 16 }}>
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">重建索引</h2>
                <p className="vh-card-desc">
                  异步队列适合日常使用；同步重建会占用请求直到全部完成，仅在排障时使用。
                </p>
              </div>
              <Icon name="server" size={20} />
            </div>
            <div className="vh-actions">
              <button
                type="button"
                className="vh-btn vh-btn-primary"
                onClick={() => void reindex("queue")}
                disabled={running !== ""}
              >
                {running === "queue" ? (
                  <>
                    <span className="vh-spinner is-light" />
                    投递中
                  </>
                ) : (
                  "入队重建"
                )}
              </button>
              <button
                type="button"
                className="vh-btn vh-btn-secondary"
                onClick={() => void reindex("sync")}
                disabled={running !== ""}
              >
                {running === "sync" ? (
                  <>
                    <span className="vh-spinner" />
                    重建中
                  </>
                ) : (
                  "同步重建"
                )}
              </button>
            </div>
            {lastResult ? (
              <div className="vh-kv" style={{ marginTop: 16 }}>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">最近模式</span>
                  <span className="vh-kv-value">
                    {lastResult.mode === "queue" ? "队列异步" : "同步"}
                  </span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">重建数量</span>
                  <span className="vh-kv-value">
                    {lastResult.queued
                      ? "已投递"
                      : `任务 ${formatNumber(lastResult.tasks ?? 0)} · 项目 ${formatNumber(
                          lastResult.projects ?? 0,
                        )}`}
                  </span>
                </div>
              </div>
            ) : null}
          </section>
        </>
      ) : null}
    </>
  );
}
