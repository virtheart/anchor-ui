"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../components/icons";
import {
  apiJson,
  type BillingOrderDetail,
  type BillingOrderList,
  type BillingOrderItem,
} from "../../lib/api";
import { formatDateTime } from "../../lib/format";

const STATUS_LABELS: Record<string, string> = {
  pending: "待支付",
  paid: "已支付",
  closed: "已关闭",
  refunded: "已退款",
  failed: "失败",
};

const PRODUCT_LABELS: Record<string, string> = {
  pro_lifetime: "Pro 永久版",
  ai_100: "AI 100 点",
  ai_300: "AI 300 点",
  ai_1000: "AI 1000 点",
};

function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

function statusTone(status: string): string {
  if (status === "paid") return "is-success";
  if (status === "failed" || status === "closed") return "is-danger";
  return "";
}

type Notice = { tone: "success" | "danger"; text: string };

export default function BillingOrdersPage() {
  const [data, setData] = useState<BillingOrderList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);

  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [productCode, setProductCode] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const [syncing, setSyncing] = useState("");

  const load = useCallback(
    async (params: { q: string; status: string; product: string; page: number }) => {
      const search = new URLSearchParams({
        page: String(params.page),
        page_size: String(pageSize),
      });
      if (params.q) search.set("q", params.q);
      if (params.status) search.set("status", params.status);
      if (params.product) search.set("product_code", params.product);
      try {
        setData(await apiJson<BillingOrderList>(`/api/admin/billing/orders?${search.toString()}`));
        setError("");
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "加载支付订单失败");
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    let cancelled = false;
    const search = new URLSearchParams({
      page: String(page),
      page_size: String(pageSize),
    });
    if (query) search.set("q", query);
    if (status) search.set("status", status);
    if (productCode) search.set("product_code", productCode);
    apiJson<BillingOrderList>(`/api/admin/billing/orders?${search.toString()}`)
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError("");
      })
      .catch((cause) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : "加载支付订单失败");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [query, status, productCode, page]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function syncOrder(order: BillingOrderItem) {
    setSyncing(order.id);
    setNotice(null);
    try {
      const updated = await apiJson<BillingOrderDetail>(
        `/api/admin/billing/orders/${order.id}/sync`,
        { method: "POST" },
      );
      setData((current) =>
        current
          ? {
              ...current,
              items: current.items.map((item) => (item.id === updated.id ? updated : item)),
            }
          : current,
      );
      setNotice({
        tone: updated.status === "paid" ? "success" : "danger",
        text:
          updated.status === "paid"
            ? "已确认支付，权益已到账"
            : `查单完成，当前状态：${statusLabel(updated.status)}`,
      });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "查单失败",
      });
    } finally {
      setSyncing("");
    }
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1;

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">支付订单</h1>
          <p className="vh-page-subtitle">
            查看 Pro 永久版与 AI 点数包订单，支持按状态筛选与主动向支付宝查单补偿。
          </p>
        </div>
        <div className="vh-actions">
          <button
            type="button"
            className="vh-btn vh-btn-secondary vh-btn-sm"
            onClick={() => {
              setLoading(true);
              void load({ q: query, status, product: productCode, page });
            }}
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

      {notice ? (
        <div className={`vh-alert ${notice.tone === "danger" ? "is-danger" : "is-success"} is-page`}>
          <span className="vh-alert-icon">
            <Icon name={notice.tone === "danger" ? "alert" : "check"} size={16} />
          </span>
          {notice.text}
        </div>
      ) : null}

      <section className="vh-card">
        <div className="vh-card-header">
          <div>
            <h2 className="vh-card-title">订单列表</h2>
            <p className="vh-card-desc">共 {data?.total ?? 0} 笔订单。</p>
          </div>
        </div>
        <form
          className="vh-toolbar"
          onSubmit={(event) => {
            event.preventDefault();
            setLoading(true);
            setPage(1);
            setQuery(search.trim());
          }}
        >
          <div className="vh-search">
            <input
              className="vh-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="搜索订单号、支付宝交易号、昵称、手机号或邮箱"
              aria-label="搜索支付订单"
            />
          </div>
          <select
            className="vh-select vh-filter"
            value={status}
            onChange={(event) => {
              setLoading(true);
              setStatus(event.target.value);
              setPage(1);
            }}
            aria-label="筛选订单状态"
          >
            <option value="">全部状态</option>
            <option value="pending">待支付</option>
            <option value="paid">已支付</option>
            <option value="closed">已关闭</option>
            <option value="failed">失败</option>
          </select>
          <select
            className="vh-select vh-filter"
            value={productCode}
            onChange={(event) => {
              setLoading(true);
              setProductCode(event.target.value);
              setPage(1);
            }}
            aria-label="筛选商品"
          >
            <option value="">全部商品</option>
            <option value="pro_lifetime">Pro 永久版</option>
            <option value="ai_100">AI 100 点</option>
            <option value="ai_300">AI 300 点</option>
            <option value="ai_1000">AI 1000 点</option>
          </select>
          <button type="submit" className="vh-btn vh-btn-primary vh-btn-sm" disabled={loading}>
            搜索
          </button>
        </form>

        {loading && !data ? (
          <div className="vh-loading">
            <span className="vh-spinner" />
            正在加载订单…
          </div>
        ) : null}
        {data && data.items.length === 0 ? <div className="vh-empty">暂无订单</div> : null}
        {data && data.items.length > 0 ? (
          <div className="vh-table-wrap">
            <table className="vh-table">
              <thead>
                <tr>
                  <th>订单号</th>
                  <th>用户</th>
                  <th>商品</th>
                  <th>金额</th>
                  <th>状态</th>
                  <th className="vh-hide-sm">创建时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <div className="vh-mono">{order.out_trade_no}</div>
                      {order.alipay_trade_no ? (
                        <div className="vh-role-note vh-mono">{order.alipay_trade_no}</div>
                      ) : null}
                    </td>
                    <td>
                      <div className="vh-user-name">
                        {order.user_display_name ?? order.user_phone ?? order.user_email ?? "—"}
                      </div>
                      <div className="vh-role-note">
                        {order.user_phone ?? order.user_email ?? order.app_user_id}
                      </div>
                    </td>
                    <td>
                      <div>{PRODUCT_LABELS[order.product_code] ?? order.product_name}</div>
                      <div className="vh-role-note">{order.product_code}</div>
                    </td>
                    <td className="is-nowrap">¥{order.amount}</td>
                    <td>
                      <span className={`vh-pill ${statusTone(order.status)}`}>
                        <span
                          className={`vh-status-dot ${order.status === "paid" ? "" : "is-off"}`}
                        />
                        {statusLabel(order.status)}
                      </span>
                    </td>
                    <td className="vh-hide-sm is-tertiary is-nowrap">
                      {formatDateTime(order.created_at)}
                    </td>
                    <td>
                      <div className="vh-actions">
                        <Link
                          className="vh-btn vh-btn-secondary vh-btn-sm"
                          href={`/virtheart/billing/${order.id}`}
                        >
                          详情
                        </Link>
                        {order.status === "pending" ? (
                          <button
                            type="button"
                            className="vh-btn vh-btn-secondary vh-btn-sm"
                            onClick={() => void syncOrder(order)}
                            disabled={syncing === order.id}
                          >
                            {syncing === order.id ? "查单中" : "查单"}
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {data && data.total > pageSize ? (
          <div className="vh-card-footer">
            <span className="vh-hint">
              第 {data.page} / {totalPages} 页
            </span>
            <div className="vh-actions">
              <button
                type="button"
                className="vh-btn vh-btn-secondary vh-btn-sm"
                onClick={() => {
                  setLoading(true);
                  setPage((current) => Math.max(1, current - 1));
                }}
                disabled={loading || page <= 1}
              >
                上一页
              </button>
              <button
                type="button"
                className="vh-btn vh-btn-secondary vh-btn-sm"
                onClick={() => {
                  setLoading(true);
                  setPage((current) => Math.min(totalPages, current + 1));
                }}
                disabled={loading || page >= totalPages}
              >
                下一页
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </>
  );
}
