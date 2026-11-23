"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { useAdmin } from "../components/admin-context";
import { Icon, type IconName } from "../components/icons";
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

function money(cents: number): string {
  return `¥${(cents / 100).toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function shortMoney(cents: number): string {
  if (cents >= 1000000) {
    return `¥${(cents / 1000000).toFixed(1)}万`;
  }
  if (cents >= 10000) {
    return `¥${(cents / 10000).toFixed(1)}k`;
  }
  return `¥${Math.round(cents / 100)}`;
}

function count(value: number): string {
  return value.toLocaleString("zh-CN");
}

function dayLabel(iso: string): string {
  const date = new Date(`${iso}T00:00:00+08:00`);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

const SERVICE_ITEMS: {
  key: keyof Overview["services"];
  label: string;
  desc: string;
  href: string;
  icon: IconName;
}[] = [
  {
    key: "alipay_payment",
    label: "支付宝支付",
    desc: "App 内 Pro / AI 点数购买",
    href: "/virtheart/settings/login",
    icon: "card",
  },
  {
    key: "email",
    label: "邮件服务",
    desc: "验证码与通知邮件",
    href: "/virtheart/settings/email",
    icon: "mail",
  },
  {
    key: "storage",
    label: "对象存储",
    desc: "头像、附件与安装包",
    href: "/virtheart/settings/storage",
    icon: "server",
  },
  {
    key: "assistant",
    label: "AI 助手",
    desc: "DeepSeek 模型调用",
    href: "/virtheart/settings/assistant",
    icon: "sparkles",
  },
  {
    key: "push",
    label: "推送通知",
    desc: "个推消息下发",
    href: "/virtheart/settings/push",
    icon: "send",
  },
];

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

  const todoItems = data
    ? [
        {
          label: "待处理意见反馈",
          count: data.feedback.open,
          href: "/virtheart/feedback",
          tone: data.feedback.open > 0 ? "is-accent" : "",
        },
        {
          label: "处理中的反馈",
          count: data.feedback.in_progress,
          href: "/virtheart/feedback",
          tone: "",
        },
        {
          label: "待支付订单",
          count: data.billing.pending_orders,
          href: "/virtheart/billing",
          tone: "",
        },
        {
          label: "支付失败订单",
          count: data.billing.failed_orders,
          href: "/virtheart/billing",
          tone: data.billing.failed_orders > 0 ? "is-danger" : "",
        },
        {
          label: "邮件发送失败",
          count: data.email.failed,
          href: "/virtheart/settings/email",
          tone: data.email.failed > 0 ? "is-danger" : "",
        },
      ]
    : [];

  const pendingTodo = todoItems.filter((item) => item.count > 0).length;
  const maxRevenue = data
    ? Math.max(1, ...data.billing.trend.map((day) => day.amount_cents))
    : 1;
  const maxOrders = data
    ? Math.max(1, ...data.billing.products.map((product) => product.orders))
    : 1;
  const androidRelease = data?.releases.find((item) => item.platform === "android");
  const iosRelease = data?.releases.find((item) => item.platform === "ios");

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">
            {greeting()}，{admin.display_name}
          </h1>
          <p className="vh-page-subtitle">
            用户、收入、AI 用量与服务状态一屏掌握。
          </p>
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
                <span className="vh-stat-label">App 用户</span>
              </div>
              <div className="vh-stat-value">{count(data.users.total)}</div>
              <div className="vh-stat-foot">
                今日 +{count(data.users.new_today)} · 近 7 天 +
                {count(data.users.new_7d)}
              </div>
            </div>
            <div className="vh-stat is-accent">
              <div className="vh-stat-head">
                <span className="vh-stat-icon">
                  <Icon name="card" size={18} />
                </span>
                <span className="vh-stat-label">Pro 会员</span>
              </div>
              <div className="vh-stat-value">{count(data.users.pro)}</div>
              <div className="vh-stat-foot">
                永久会员 {count(data.users.pro_lifetime)} 位
              </div>
            </div>
            <div className="vh-stat">
              <div className="vh-stat-head">
                <span className="vh-stat-icon">
                  <Icon name="chart" size={18} />
                </span>
                <span className="vh-stat-label">今日收入</span>
              </div>
              <div className="vh-stat-value">
                {money(data.billing.today_amount_cents)}
              </div>
              <div className="vh-stat-foot">
                {count(data.billing.today_orders)} 笔订单 · 累计{" "}
                {money(data.billing.paid_amount_cents)}
              </div>
            </div>
            <div className="vh-stat">
              <div className="vh-stat-head">
                <span className="vh-stat-icon">
                  <Icon name="sparkles" size={18} />
                </span>
                <span className="vh-stat-label">今日 AI 调用</span>
              </div>
              <div className="vh-stat-value">{count(data.assistant.calls_today)}</div>
              <div className="vh-stat-foot">
                {count(data.assistant.users_today)} 位用户 · 近 7 天{" "}
                {count(data.assistant.calls_7d)} 次
              </div>
            </div>
          </div>

          <div className="vh-grid-2">
            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">近 7 天收入</h2>
                  <p className="vh-card-desc">
                    按支付时间统计，已支付订单 {count(data.billing.paid_orders)} 笔。
                  </p>
                </div>
                <Link className="vh-link" href="/virtheart/billing">
                  查看订单
                  <Icon name="arrow" size={14} />
                </Link>
              </div>
              <div className="vh-overview-metrics">
                <div className="vh-overview-metric">
                  <span className="vh-overview-metric-label">今日收入</span>
                  <span className="vh-overview-metric-value">
                    {money(data.billing.today_amount_cents)}
                  </span>
                </div>
                <div className="vh-overview-metric">
                  <span className="vh-overview-metric-label">今日订单</span>
                  <span className="vh-overview-metric-value">
                    {count(data.billing.today_orders)}
                  </span>
                </div>
                <div className="vh-overview-metric">
                  <span className="vh-overview-metric-label">累计收入</span>
                  <span className="vh-overview-metric-value">
                    {money(data.billing.paid_amount_cents)}
                  </span>
                </div>
              </div>
              <div className="vh-bar-chart">
                {data.billing.trend.map((day) => (
                  <div className="vh-bar-col" key={day.date}>
                    <span className="vh-bar-value">
                      {day.amount_cents > 0 ? shortMoney(day.amount_cents) : "—"}
                    </span>
                    <div
                      className="vh-bar-track"
                      title={`${dayLabel(day.date)} · ${money(day.amount_cents)} · ${day.orders} 笔`}
                    >
                      <div
                        className={`vh-bar-fill ${day.amount_cents > 0 ? "" : "is-empty"}`}
                        style={{
                          height: `${
                            day.amount_cents > 0
                              ? Math.max(6, (day.amount_cents / maxRevenue) * 100)
                              : 2
                          }%`,
                        }}
                      />
                    </div>
                    <span className="vh-bar-label">{dayLabel(day.date)}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">商品构成</h2>
                  <p className="vh-card-desc">按累计实收金额排序。</p>
                </div>
                <Link className="vh-link" href="/virtheart/membership">
                  会员与兑换码
                  <Icon name="arrow" size={14} />
                </Link>
              </div>
              {data.billing.products.length === 0 ? (
                <div className="vh-empty">暂无已支付订单</div>
              ) : (
                <div className="vh-product-list">
                  {data.billing.products.map((product) => (
                    <div className="vh-product-row" key={product.product_code}>
                      <div className="vh-product-head">
                        <span className="vh-product-name">{product.product_name}</span>
                        <span className="vh-product-amount">
                          {money(product.amount_cents)}
                        </span>
                      </div>
                      <div className="vh-progress">
                        <div
                          className="vh-progress-fill"
                          style={{
                            width: `${Math.max(4, (product.orders / maxOrders) * 100)}%`,
                          }}
                        />
                      </div>
                      <div className="vh-product-foot">
                        <span className="vh-mono">{product.product_code}</span>
                        <span>{count(product.orders)} 笔</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <div className="vh-card-footer">
                <span className="vh-hint">
                  待支付 {count(data.billing.pending_orders)} 笔
                </span>
                <Link className="vh-link" href="/virtheart/billing?status=pending">
                  去处理
                  <Icon name="arrow" size={14} />
                </Link>
              </div>
            </section>
          </div>

          <div className="vh-grid-2">
            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">服务状态</h2>
                  <p className="vh-card-desc">第三方与基础服务配置自检。</p>
                </div>
                <Link className="vh-link" href="/virtheart/ops">
                  搜索与运维
                  <Icon name="arrow" size={14} />
                </Link>
              </div>
              <div className="vh-service-list">
                {SERVICE_ITEMS.map((service) => {
                  const ready = data.services[service.key];
                  return (
                    <Link
                      className="vh-service-row"
                      href={service.href}
                      key={service.key}
                    >
                      <span className="vh-service-icon">
                        <Icon name={service.icon} size={16} />
                      </span>
                      <span className="vh-service-main">
                        <span className="vh-service-name">{service.label}</span>
                        <span className="vh-service-desc">{service.desc}</span>
                      </span>
                      <span className={`vh-pill ${ready ? "is-success" : "is-accent"}`}>
                        <span className={`vh-status-dot ${ready ? "" : "is-off"}`} />
                        {ready ? "已配置" : "待配置"}
                      </span>
                    </Link>
                  );
                })}
              </div>
              <div className="vh-card-footer">
                <span className="vh-hint">
                  邮件队列 {count(data.email.pending + data.email.sending)} 封
                </span>
                <span className="vh-hint">
                  近 7 天审计 {count(data.audit_events_7d)} 条
                </span>
              </div>
            </section>

            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">待办提醒</h2>
                  <p className="vh-card-desc">
                    {pendingTodo > 0
                      ? `${pendingTodo} 项需要关注。`
                      : "当前没有积压事项。"}
                  </p>
                </div>
                <Icon name="alert" size={20} />
              </div>
              {pendingTodo === 0 ? (
                <div className="vh-empty">一切正常，暂无待办</div>
              ) : (
                <div className="vh-todo-list">
                  {todoItems
                    .filter((item) => item.count > 0)
                    .map((item) => (
                      <Link className="vh-todo-row" href={item.href} key={item.label}>
                        <span className="vh-todo-label">{item.label}</span>
                        <span className={`vh-pill ${item.tone}`}>
                          {count(item.count)}
                        </span>
                      </Link>
                    ))}
                </div>
              )}
              <div className="vh-card-footer">
                <span className="vh-hint">
                  近 7 天已解决反馈 {count(data.feedback.resolved_7d)} 条
                </span>
                <Link className="vh-link" href="/virtheart/feedback">
                  处理反馈
                  <Icon name="arrow" size={14} />
                </Link>
              </div>
            </section>
          </div>

          <div className="vh-grid-2">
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

            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">App 版本</h2>
                  <p className="vh-card-desc">已发布版本与官网下载次数。</p>
                </div>
                <Link className="vh-link" href="/virtheart/releases">
                  管理版本
                  <Icon name="arrow" size={14} />
                </Link>
              </div>
              <div className="vh-release-list">
                <div className="vh-release-row">
                  <span className="vh-service-icon">
                    <Icon name="phone" size={16} />
                  </span>
                  <span className="vh-service-main">
                    <span className="vh-service-name">Android</span>
                    <span className="vh-service-desc">
                      {androidRelease
                        ? `发布于 ${formatDateTime(androidRelease.created_at)}`
                        : "尚未上传安装包"}
                    </span>
                  </span>
                  <span className="vh-release-version vh-mono">
                    {androidRelease ? androidRelease.version_label : "—"}
                  </span>
                </div>
                <div className="vh-release-row">
                  <span className="vh-service-icon">
                    <Icon name="phone" size={16} />
                  </span>
                  <span className="vh-service-main">
                    <span className="vh-service-name">iOS</span>
                    <span className="vh-service-desc">
                      {iosRelease
                        ? `发布于 ${formatDateTime(iosRelease.created_at)}`
                        : "等待上架 App Store"}
                    </span>
                  </span>
                  <span className="vh-release-version vh-mono">
                    {iosRelease ? iosRelease.version_label : "待发布"}
                  </span>
                </div>
              </div>
              <div className="vh-card-footer">
                <span className="vh-hint">
                  累计下载{" "}
                  {count(
                    (androidRelease?.download_count ?? 0) +
                      (iosRelease?.download_count ?? 0),
                  )}{" "}
                  次
                </span>
                <Link className="vh-link" href="/virtheart/releases">
                  上传新版本
                  <Icon name="arrow" size={14} />
                </Link>
              </div>
            </section>
          </div>

          <div className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">AI 助手用量</h2>
                <p className="vh-card-desc">
                  免费用户每日 {data.assistant.free_daily_limit} 次，Pro 用户每日{" "}
                  {data.assistant.pro_daily_limit} 次。
                </p>
              </div>
              <Link className="vh-link" href="/virtheart/usage">
                查看明细
                <Icon name="arrow" size={14} />
              </Link>
            </div>
            <div className="vh-overview-metrics">
              <div className="vh-overview-metric">
                <span className="vh-overview-metric-label">今日调用</span>
                <span className="vh-overview-metric-value">
                  {count(data.assistant.calls_today)}
                </span>
              </div>
              <div className="vh-overview-metric">
                <span className="vh-overview-metric-label">今日用户</span>
                <span className="vh-overview-metric-value">
                  {count(data.assistant.users_today)}
                </span>
              </div>
              <div className="vh-overview-metric">
                <span className="vh-overview-metric-label">近 7 天调用</span>
                <span className="vh-overview-metric-value">
                  {count(data.assistant.calls_7d)}
                </span>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </>
  );
}
