"use client";

import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../components/icons";
import {
  apiJson,
  type FunnelResponse,
  type MetricsResponse,
} from "../../lib/api";
import { formatNumber, formatPercent } from "../../lib/format";

const FUNNEL_LABELS: Record<string, string> = {
  signup: "注册",
  onboarding: "完成引导",
  first_task: "创建首个任务",
  first_completion: "完成首个任务",
  first_focus: "首次专注",
  assistant_used: "使用 AI 助手",
};

export default function MetricsPage() {
  const [days, setDays] = useState(30);
  const [metrics, setMetrics] = useState<MetricsResponse | null>(null);
  const [funnel, setFunnel] = useState<FunnelResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (range: number) => {
    setLoading(true);
    try {
      const [metricsResult, funnelResult] = await Promise.all([
        apiJson<MetricsResponse>(`/api/admin/metrics?days=${range}`),
        apiJson<FunnelResponse>(`/api/admin/metrics/funnel?days=${range}`),
      ]);
      setMetrics(metricsResult);
      setFunnel(funnelResult);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "加载产品指标失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiJson<MetricsResponse>(`/api/admin/metrics?days=${days}`),
      apiJson<FunnelResponse>(`/api/admin/metrics/funnel?days=${days}`),
    ])
      .then(([metricsResult, funnelResult]) => {
        if (!cancelled) {
          setMetrics(metricsResult);
          setFunnel(funnelResult);
          setError("");
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "加载产品指标失败");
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

  const maxFunnel = funnel?.steps[0]?.count || 1;
  const daily = metrics ? [...metrics.daily].reverse() : [];

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">产品指标</h1>
          <p className="vh-page-subtitle">
            活跃、留存、任务与专注趋势，以及新用户激活漏斗（时区 Asia/Shanghai）。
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

      {loading && !metrics ? (
        <div className="vh-card">
          <div className="vh-loading">
            <span className="vh-spinner" />
            正在加载产品指标…
          </div>
        </div>
      ) : null}

      {metrics ? (
        <>
          <div className="vh-stats">
            <div className="vh-stat">
              <div className="vh-stat-head">
                <span className="vh-stat-icon">
                  <Icon name="users" size={18} />
                </span>
                <span className="vh-stat-label">总用户</span>
              </div>
              <div className="vh-stat-value">{formatNumber(metrics.totals.users_total)}</div>
              <div className="vh-stat-foot">
                区间新增 {formatNumber(metrics.totals.new_users)} · 停用{" "}
                {formatNumber(metrics.totals.users_disabled)}
              </div>
            </div>
            <div className="vh-stat is-accent">
              <div className="vh-stat-head">
                <span className="vh-stat-icon">
                  <Icon name="chart" size={18} />
                </span>
                <span className="vh-stat-label">DAU / WAU / MAU</span>
              </div>
              <div className="vh-stat-value">{formatNumber(metrics.totals.dau)}</div>
              <div className="vh-stat-foot">
                WAU {formatNumber(metrics.totals.wau)} · MAU {formatNumber(metrics.totals.mau)}
              </div>
            </div>
            <div className="vh-stat">
              <div className="vh-stat-head">
                <span className="vh-stat-icon">
                  <Icon name="check" size={18} />
                </span>
                <span className="vh-stat-label">任务完成</span>
              </div>
              <div className="vh-stat-value">{formatNumber(metrics.totals.tasks_completed)}</div>
              <div className="vh-stat-foot">
                创建 {formatNumber(metrics.totals.tasks_created)}
              </div>
            </div>
            <div className="vh-stat">
              <div className="vh-stat-head">
                <span className="vh-stat-icon">
                  <Icon name="sparkles" size={18} />
                </span>
                <span className="vh-stat-label">专注分钟</span>
              </div>
              <div className="vh-stat-value">{formatNumber(metrics.totals.focus_minutes)}</div>
              <div className="vh-stat-foot">
                {formatNumber(metrics.totals.focus_sessions)} 次专注
              </div>
            </div>
          </div>

          <div className="vh-grid-2">
            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">留存</h2>
                  <p className="vh-card-desc">按注册日期分组的 D1 / D7 / D30 留存。</p>
                </div>
                <Icon name="chart" size={20} />
              </div>
              <div className="vh-kv">
                {(["d1", "d7", "d30"] as const).map((key) => {
                  const bucket = metrics.retention[key];
                  return (
                    <div className="vh-kv-row" key={key}>
                      <span className="vh-kv-label">{key.toUpperCase()} 留存</span>
                      <span className="vh-kv-value">
                        {formatPercent(bucket.rate)}（{formatNumber(bucket.retained)} /{" "}
                        {formatNumber(bucket.eligible)}）
                      </span>
                    </div>
                  );
                })}
              </div>
              {metrics.cohorts.length > 0 ? (
                <div className="vh-table-wrap" style={{ marginTop: 12 }}>
                  <table className="vh-table">
                    <thead>
                      <tr>
                        <th>注册日期</th>
                        <th>新增</th>
                        <th>D1</th>
                        <th>D7</th>
                        <th>D30</th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.cohorts.slice(-10).reverse().map((row) => (
                        <tr key={row.date}>
                          <td className="is-nowrap">{row.date}</td>
                          <td>{formatNumber(row.size)}</td>
                          <td>{formatNumber(row.d1)}</td>
                          <td>{formatNumber(row.d7)}</td>
                          <td>{formatNumber(row.d30)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </section>

            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">激活漏斗</h2>
                  <p className="vh-card-desc">
                    区间注册 {formatNumber(funnel?.totals.signup ?? 0)} 人，各步骤完成情况。
                  </p>
                </div>
                <Icon name="sparkles" size={20} />
              </div>
              {funnel && funnel.steps.length > 0 ? (
                <div>
                  {funnel.steps.map((step) => (
                    <div className="vh-bar-row" key={step.key}>
                      <span className="vh-bar-label">{FUNNEL_LABELS[step.key] ?? step.key}</span>
                      <span className="vh-bar-track">
                        <span
                          className={`vh-bar-fill ${step.count === 0 ? "is-muted" : ""}`}
                          style={{ width: `${Math.min(100, (step.count / maxFunnel) * 100)}%` }}
                        />
                      </span>
                      <span className="vh-bar-value">
                        {formatNumber(step.count)}
                        {step.rate !== null ? (
                          <span className="vh-role-note"> · {formatPercent(step.rate)}</span>
                        ) : null}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="vh-empty">暂无漏斗数据</div>
              )}
              {funnel ? (
                <div className="vh-kv" style={{ marginTop: 12 }}>
                  <div className="vh-kv-row">
                    <span className="vh-kv-label">统计区间</span>
                    <span className="vh-kv-value">
                      {funnel.range.start} → {funnel.range.end}
                    </span>
                  </div>
                </div>
              ) : null}
            </section>
          </div>

          <section className="vh-card" style={{ marginTop: 16 }}>
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">每日明细</h2>
                <p className="vh-card-desc">近 {metrics.range.days} 天，最新在前。</p>
              </div>
            </div>
            <div className="vh-table-wrap">
              <table className="vh-table">
                <thead>
                  <tr>
                    <th>日期</th>
                    <th>新增</th>
                    <th>活跃</th>
                    <th>任务创建</th>
                    <th>任务完成</th>
                    <th className="vh-hide-sm">专注次数</th>
                    <th className="vh-hide-sm">专注分钟</th>
                  </tr>
                </thead>
                <tbody>
                  {daily.map((row) => (
                    <tr key={row.date}>
                      <td className="is-nowrap">{row.date}</td>
                      <td>{formatNumber(row.new_users)}</td>
                      <td>{formatNumber(row.active_users)}</td>
                      <td>{formatNumber(row.tasks_created)}</td>
                      <td>{formatNumber(row.tasks_completed)}</td>
                      <td className="vh-hide-sm">{formatNumber(row.focus_sessions)}</td>
                      <td className="vh-hide-sm">{formatNumber(row.focus_minutes)}</td>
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
