"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../../components/icons";
import { apiJson, type BillingOrderDetail } from "../../../lib/api";
import { formatDateTime } from "../../../lib/format";

const STATUS_LABELS: Record<string, string> = {
  pending: "待支付",
  paid: "已支付",
  closed: "已关闭",
  refunded: "已退款",
  failed: "失败",
};

function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

export default function BillingOrderDetailPage() {
  const params = useParams<{ id: string }>();
  const orderId = params?.id;

  const [order, setOrder] = useState<BillingOrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [syncing, setSyncing] = useState(false);

  const load = useCallback(async () => {
    if (!orderId) return;
    try {
      setOrder(await apiJson<BillingOrderDetail>(`/api/admin/billing/orders/${orderId}`));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "加载订单失败");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    let cancelled = false;
    if (!orderId) return;
    apiJson<BillingOrderDetail>(`/api/admin/billing/orders/${orderId}`)
      .then((result) => {
        if (cancelled) return;
        setOrder(result);
        setError("");
      })
      .catch((cause) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : "加载订单失败");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function sync() {
    if (!orderId) return;
    setSyncing(true);
    setNotice("");
    try {
      const updated = await apiJson<BillingOrderDetail>(
        `/api/admin/billing/orders/${orderId}/sync`,
        { method: "POST" },
      );
      setOrder(updated);
      setNotice(
        updated.status === "paid"
          ? "已确认支付，权益已到账"
          : `查单完成，当前状态：${statusLabel(updated.status)}`,
      );
    } catch (cause) {
      setNotice(cause instanceof Error ? cause.message : "查单失败");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <Link className="vh-link" href="/virtheart/billing">
            ← 返回订单列表
          </Link>
          <h1 className="vh-page-title">订单详情</h1>
          <p className="vh-page-subtitle">订单 {order?.out_trade_no ?? orderId}</p>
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
          {order?.status === "pending" ? (
            <button
              type="button"
              className="vh-btn vh-btn-primary vh-btn-sm"
              onClick={() => void sync()}
              disabled={syncing}
            >
              {syncing ? "查单中…" : "向支付宝查单"}
            </button>
          ) : null}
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
        <div className="vh-alert is-success is-page">
          <span className="vh-alert-icon">
            <Icon name="check" size={16} />
          </span>
          {notice}
        </div>
      ) : null}

      {loading && !order ? (
        <div className="vh-loading">
          <span className="vh-spinner" />
          正在加载订单…
        </div>
      ) : null}

      {order ? (
        <>
          <section className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">订单信息</h2>
                <p className="vh-card-desc">支付结果以支付宝异步通知与主动查单为准。</p>
              </div>
              <Icon name="card" size={20} />
            </div>
            <div className="vh-kv">
              <div className="vh-kv-row">
                <span className="vh-kv-label">状态</span>
                <span className="vh-kv-value">
                  <span
                    className={`vh-pill ${order.status === "paid" ? "is-success" : "is-danger"}`}
                  >
                    <span
                      className={`vh-status-dot ${order.status === "paid" ? "" : "is-off"}`}
                    />
                    {statusLabel(order.status)}
                  </span>
                </span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">商品</span>
                <span className="vh-kv-value">
                  {order.product_name}（{order.product_code}）
                </span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">金额</span>
                <span className="vh-kv-value">¥{order.amount}</span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">AI 点数</span>
                <span className="vh-kv-value">{order.credits} 点</span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">会员时长</span>
                <span className="vh-kv-value">
                  {order.duration_days ? `${order.duration_days} 天` : "—"}
                </span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">订单号</span>
                <span className="vh-kv-value vh-mono">{order.out_trade_no}</span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">支付宝交易号</span>
                <span className="vh-kv-value vh-mono">{order.alipay_trade_no ?? "—"}</span>
              </div>
            </div>
          </section>

          <section className="vh-card" style={{ marginTop: 16 }}>
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">用户与时间</h2>
                <p className="vh-card-desc">订单归属账号与关键时间点。</p>
              </div>
              <Icon name="users" size={20} />
            </div>
            <div className="vh-kv">
              <div className="vh-kv-row">
                <span className="vh-kv-label">用户</span>
                <span className="vh-kv-value">
                  {order.user_display_name ?? "—"}
                </span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">账号</span>
                <span className="vh-kv-value vh-mono">
                  {order.user_phone ?? order.user_email ?? order.app_user_id}
                </span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">创建时间</span>
                <span className="vh-kv-value">{formatDateTime(order.created_at)}</span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">支付时间</span>
                <span className="vh-kv-value">{formatDateTime(order.paid_at)}</span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">订单过期</span>
                <span className="vh-kv-value">{formatDateTime(order.expires_at)}</span>
              </div>
            </div>
          </section>

          <section className="vh-card" style={{ marginTop: 16 }}>
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">支付宝原始通知</h2>
                <p className="vh-card-desc">仅用于排查，包含验签后的异步通知参数。</p>
              </div>
              <Icon name="shield" size={20} />
            </div>
            {order.raw_notify ? (
              <pre className="vh-mono" style={{ overflowX: "auto", whiteSpace: "pre-wrap" }}>
                {JSON.stringify(order.raw_notify, null, 2)}
              </pre>
            ) : (
              <div className="vh-empty">暂无异步通知记录</div>
            )}
          </section>
        </>
      ) : null}
    </>
  );
}
