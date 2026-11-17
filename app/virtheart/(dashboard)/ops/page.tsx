"use client";

import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../components/icons";
import {
  apiJson,
  type ReindexResult,
  type SearchStatus,
} from "../../lib/api";
import { formatNumber } from "../../lib/format";

type Notice = { tone: "success" | "danger"; text: string };

export default function OpsPage() {
  const [status, setStatus] = useState<SearchStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState<"" | "queue" | "sync">("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [lastResult, setLastResult] = useState<ReindexResult | null>(null);

  const load = useCallback(async () => {
    try {
      setStatus(await apiJson<SearchStatus>("/api/admin/search/status"));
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
    apiJson<SearchStatus>("/api/admin/search/status")
      .then((result) => {
        if (!cancelled) {
          setStatus(result);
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

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">搜索与队列</h1>
          <p className="vh-page-subtitle">
            Meilisearch 索引、RabbitMQ 任务队列状态与全量重建入口。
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
