"use client";

import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../components/icons";
import { apiJson, type AssistantUsage } from "../../lib/api";
import { formatDateTime, formatNumber } from "../../lib/format";

const KIND_LABELS: Record<string, string> = {
  plan: "每日计划",
  morning_brief: "早报",
  evening_review: "晚间回顾",
  chat: "对话",
  capture: "快速记录",
  breakdown: "任务拆解",
  prioritize: "优先级建议",
  rebalance: "节奏重排",
};

export default function UsagePage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<AssistantUsage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (range: number) => {
    setLoading(true);
    try {
      setData(await apiJson<AssistantUsage>(`/api/admin/assistant-usage?days=${range}`));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "加载助手用量失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiJson<AssistantUsage>(`/api/admin/assistant-usage?days=${days}`)
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError("");
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "加载助手用量失败");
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
  }, [days]);

  const daily = data ? [...data.daily].reverse() : [];

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">助手用量</h1>
          <p className="vh-page-subtitle">
            AI 助手调用量、DeepSeek 与规则降级比例、Token 消耗与高频用户。
          </p>
        </div>
        <div className="vh-actions">
          <select
            className="vh-select vh-filter"
            value={days}
            onChange={(event) => {
              setDays(Number(event.target.value));
              void load(Number(event.target.value));
            }}
            aria-label="选择统计区间"
          >
            <option value={7}>近 7 天</option>
            <option value={30}>近 30 天</option>
            <option value={90}>近 90 天</option>
          </select>
          <button
            type="button"
            className="vh-btn vh-btn-secondary vh-btn-sm"
            onClick={() => void load(days)}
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

      {loading && !data ? (
        <div className="vh-card">
          <div className="vh-loading">
            <span className="vh-spinner" />
            正在加载助手用量…
          </div>
        </div>
      ) : null}

      {data ? (
        <>
          <div className="vh-stats">
            <div className="vh-stat is-accent">
              <div className="vh-stat-head">
                <span className="vh-stat-icon">
                  <Icon name="sparkles" size={18} />
                </span>
                <span className="vh-stat-label">总调用</span>
              </div>
              <div className="vh-stat-value">{formatNumber(data.totals.calls)}</div>
              <div className="vh-stat-foot">{formatNumber(data.totals.users)} 位用户使用</div>
            </div>
            <div className="vh-stat">
              <div className="vh-stat-head">
                <span className="vh-stat-icon">
                  <Icon name="server" size={18} />
                </span>
                <span className="vh-stat-label">DeepSeek</span>
              </div>
              <div className="vh-stat-value">{formatNumber(data.totals.deepseek_calls)}</div>
              <div className="vh-stat-foot">
                规则降级 {formatNumber(data.totals.heuristic_calls)}
              </div>
            </div>
            <div className="vh-stat">
              <div className="vh-stat-head">
                <span className="vh-stat-icon">
                  <Icon name="chart" size={18} />
                </span>
                <span className="vh-stat-label">Token</span>
              </div>
              <div className="vh-stat-value">
                {formatNumber(data.totals.prompt_tokens + data.totals.completion_tokens)}
              </div>
              <div className="vh-stat-foot">
                输入 {formatNumber(data.totals.prompt_tokens)} · 输出{" "}
                {formatNumber(data.totals.completion_tokens)}
              </div>
            </div>
            <div className="vh-stat">
              <div className="vh-stat-head">
                <span className="vh-stat-icon">
                  <Icon name="refresh" size={18} />
                </span>
                <span className="vh-stat-label">平均耗时</span>
              </div>
              <div className="vh-stat-value">
                {formatNumber(data.totals.avg_duration_ms)}
                <span className="vh-stat-unit">ms</span>
              </div>
              <div className="vh-stat-foot">单用户每日上限 {formatNumber(data.daily_limit)} 次</div>
            </div>
          </div>

          <div className="vh-grid-2">
            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">按场景</h2>
                  <p className="vh-card-desc">各能力的调用量与模型来源。</p>
                </div>
              </div>
              {data.by_kind.length === 0 ? (
                <div className="vh-empty">当前区间没有调用</div>
              ) : (
                <div className="vh-table-wrap">
                  <table className="vh-table">
                    <thead>
                      <tr>
                        <th>场景</th>
                        <th>调用</th>
                        <th>DeepSeek</th>
                        <th>规则</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.by_kind.map((row) => (
                        <tr key={row.kind}>
                          <td>{KIND_LABELS[row.kind] ?? row.kind}</td>
                          <td>{formatNumber(row.calls)}</td>
                          <td className="is-secondary">{formatNumber(row.deepseek)}</td>
                          <td className="is-tertiary">{formatNumber(row.heuristic)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">高频用户</h2>
                  <p className="vh-card-desc">区间内调用最多的账号。</p>
                </div>
              </div>
              {data.top_users.length === 0 ? (
                <div className="vh-empty">暂无用户调用</div>
              ) : (
                <div className="vh-table-wrap">
                  <table className="vh-table">
                    <thead>
                      <tr>
                        <th>用户</th>
                        <th>调用</th>
                        <th className="vh-hide-sm">最近调用</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.top_users.map((row) => (
                        <tr key={row.app_user_id}>
                          <td>{row.display_name ?? row.app_user_id.slice(0, 8)}</td>
                          <td>{formatNumber(row.calls)}</td>
                          <td className="vh-hide-sm is-tertiary is-nowrap">
                            {formatDateTime(row.last_call_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          <section className="vh-card" style={{ marginTop: 16 }}>
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">每日调用</h2>
                <p className="vh-card-desc">
                  {data.range.start} → {data.range.end}
                </p>
              </div>
            </div>
            <div className="vh-table-wrap">
              <table className="vh-table">
                <thead>
                  <tr>
                    <th>日期</th>
                    <th>总调用</th>
                    <th>DeepSeek</th>
                    <th>规则降级</th>
                  </tr>
                </thead>
                <tbody>
                  {daily.map((row) => (
                    <tr key={row.date}>
                      <td className="is-nowrap">{row.date}</td>
                      <td>{formatNumber(row.calls)}</td>
                      <td>{formatNumber(row.deepseek)}</td>
                      <td>{formatNumber(row.heuristic)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </>
  );
}
