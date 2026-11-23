"use client";

import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../../components/icons";
import { apiJson } from "../../../lib/api";
import { formatDateTime } from "../../../lib/format";

type Totals = { calls: number; cost_micros: number; cost_yuan: number };
type Point = { day: string; calls: number; cost_yuan: number };
type Slice = { target: string; calls: number; cost_yuan: number };
type UserSlice = { app_user_id: string; display_name: string; calls: number; cost_yuan: number };
type Failure = {
  id: string;
  app_user_id: string;
  target: string;
  api: string;
  code: number;
  request_id: string | null;
  created_at: string;
};

type Report = {
  today: Totals;
  month: Totals;
  budget_micros: number;
  budget_used_micros: number;
  budget_ratio: number;
  daily: Point[];
  targets: Slice[];
  top_users: UserSlice[];
  failures: Failure[];
  pending_manual: number;
};

function yuan(value: number): string {
  return `¥${value.toFixed(4)}`;
}

export default function ModerationUsagePage() {
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setReport(await apiJson<Report>("/api/admin/moderation/usage?days=30"));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "加载成本报表失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const peak = Math.max(1, ...(report?.daily.map((point) => point.cost_yuan) ?? [1]));

  return (
    <>
      <div className="vh-actions" style={{ marginBottom: 16 }}>
        <button
          type="button"
          className="vh-btn vh-btn-secondary vh-btn-sm"
          onClick={() => void load()}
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

      {loading && !report ? (
        <div className="vh-card">
          <div className="vh-loading">
            <span className="vh-spinner" />
            正在统计…
          </div>
        </div>
      ) : null}

      {report ? (
        <>
          <div className="vh-stats">
            <div className="vh-stat">
              <div className="vh-stat-head">
                <span className="vh-stat-label">今日调用</span>
              </div>
              <div className="vh-stat-value">{report.today.calls}</div>
              <div className="vh-stat-foot">{yuan(report.today.cost_yuan)}</div>
            </div>
            <div className="vh-stat">
              <div className="vh-stat-head">
                <span className="vh-stat-label">本月调用</span>
              </div>
              <div className="vh-stat-value">{report.month.calls}</div>
              <div className="vh-stat-foot">{yuan(report.month.cost_yuan)}</div>
            </div>
            <div className={`vh-stat ${report.budget_micros > 0 && report.budget_ratio >= 100 ? "is-danger" : ""}`}>
              <div className="vh-stat-head">
                <span className="vh-stat-label">月度预算</span>
              </div>
              <div className="vh-stat-value">
                {report.budget_micros > 0 ? `${report.budget_ratio.toFixed(1)}%` : "未设置"}
              </div>
              <div className="vh-stat-foot">
                {report.budget_micros > 0
                  ? `已用 ${yuan(report.month.cost_yuan)} / 上限 ${yuan(report.budget_micros / 1_000_000)}`
                  : "预算为 0 表示不限制"}
              </div>
            </div>
            <div className="vh-stat">
              <div className="vh-stat-head">
                <span className="vh-stat-label">待人工处理</span>
              </div>
              <div className="vh-stat-value">{report.pending_manual}</div>
              <div className="vh-stat-foot">超过 24 小时未处理会堆积在队列里</div>
            </div>
          </div>

          <div className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">最近 30 天消耗</h2>
                <p className="vh-card-desc">
                  计费按「图片张数 + 文本千字数」在提交时快照，查询接口免费所以不产生费用。
                </p>
              </div>
            </div>
            {report.daily.length === 0 ? (
              <div className="vh-empty">最近 30 天没有调用记录</div>
            ) : (
              <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 160 }}>
                {report.daily.map((point) => (
                  <div
                    key={point.day}
                    title={`${point.day}｜${point.calls} 次｜${yuan(point.cost_yuan)}`}
                    style={{ flex: 1, display: "flex", flexDirection: "column", gap: 4 }}
                  >
                    <div
                      style={{
                        height: Math.max(2, (point.cost_yuan / peak) * 130),
                        background: "var(--vh-accent, #6366f1)",
                        borderRadius: 4,
                      }}
                    />
                    <span className="vh-hint" style={{ fontSize: 10, textAlign: "center" }}>
                      {point.day.slice(5)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">本月按类型</h2>
              </div>
            </div>
            <table className="vh-table">
              <thead>
                <tr>
                  <th>类型</th>
                  <th>次数</th>
                  <th>成本</th>
                </tr>
              </thead>
              <tbody>
                {report.targets.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="vh-empty">
                      本月还没有数据
                    </td>
                  </tr>
                ) : (
                  report.targets.map((slice) => (
                    <tr key={slice.target}>
                      <td>{slice.target === "avatar" ? "头像" : "昵称"}</td>
                      <td>{slice.calls}</td>
                      <td>{yuan(slice.cost_yuan)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">本月调用最多的用户</h2>
                <p className="vh-card-desc">用来发现异常刷量：正常用户一个月最多 3 次头像。</p>
              </div>
            </div>
            <table className="vh-table">
              <thead>
                <tr>
                  <th>用户</th>
                  <th>次数</th>
                  <th>成本</th>
                </tr>
              </thead>
              <tbody>
                {report.top_users.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="vh-empty">
                      没有数据
                    </td>
                  </tr>
                ) : (
                  report.top_users.map((user) => (
                    <tr key={user.app_user_id}>
                      <td>{user.display_name}</td>
                      <td>{user.calls}</td>
                      <td>{yuan(user.cost_yuan)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">失败明细</h2>
                <p className="vh-card-desc">
                  失败会转人工或按不通过处理，不会放行。用 RequestId 可找阿里云侧排查。
                </p>
              </div>
            </div>
            <table className="vh-table">
              <thead>
                <tr>
                  <th>时间</th>
                  <th>接口</th>
                  <th>目标</th>
                  <th>码</th>
                  <th>RequestId</th>
                </tr>
              </thead>
              <tbody>
                {report.failures.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="vh-empty">
                      没有失败记录
                    </td>
                  </tr>
                ) : (
                  report.failures.map((failure) => (
                    <tr key={failure.id}>
                      <td>{formatDateTime(failure.created_at)}</td>
                      <td>{failure.api}</td>
                      <td>{failure.target === "avatar" ? "头像" : "昵称"}</td>
                      <td>{failure.code}</td>
                      <td>{failure.request_id ?? "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </>
  );
}
