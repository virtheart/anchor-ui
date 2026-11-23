"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../components/icons";
import { apiJson, type AppUser, type AppUserList } from "../../lib/api";
import { formatDateTime, initialOf } from "../../lib/format";

type StatusFilter = "" | "active" | "disabled";
type CohortFilter = "" | "standard" | "beta";

type Notice = {
  tone: "success" | "danger";
  text: string;
};

function displayIdentifier(user: AppUser): string {
  return user.phone ?? user.email ?? "—";
}

function displayKind(user: AppUser): string {
  if (user.phone) {
    return "手机号";
  }
  if (user.email) {
    return "邮箱";
  }
  return "未知";
}

export default function UsersPage() {
  const [data, setData] = useState<AppUserList | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("");
  const [cohortFilter, setCohortFilter] = useState<CohortFilter>("");
  const [applied, setApplied] = useState({
    query: "",
    status: "" as StatusFilter,
    cohort: "" as CohortFilter,
  });
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);

  const load = useCallback(async () => {
    const params = new URLSearchParams({ limit: "100" });
    if (applied.query.trim()) {
      params.set("query", applied.query.trim());
    }
    if (applied.status) {
      params.set("status", applied.status);
    }
    if (applied.cohort) {
      params.set("cohort", applied.cohort);
    }
    try {
      setData(await apiJson<AppUserList>(`/api/admin/app-users?${params.toString()}`));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "加载用户列表失败");
    } finally {
      setLoading(false);
    }
  }, [applied]);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ limit: "100" });
    if (applied.query.trim()) {
      params.set("query", applied.query.trim());
    }
    if (applied.status) {
      params.set("status", applied.status);
    }
    if (applied.cohort) {
      params.set("cohort", applied.cohort);
    }
    apiJson<AppUserList>(`/api/admin/app-users?${params.toString()}`)
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError("");
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "加载用户列表失败");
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
  }, [applied]);

  async function toggleStatus(user: AppUser) {
    const nextStatus = user.status === "active" ? "disabled" : "active";
    setUpdating(user.id);
    setNotice(null);
    try {
      const updated = await apiJson<AppUser>(`/api/admin/app-users/${user.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setData((current) =>
        current
          ? {
              ...current,
              items: current.items.map((item) => (item.id === updated.id ? updated : item)),
            }
          : current,
      );
      setNotice({
        tone: "success",
        text: nextStatus === "disabled" ? "账号已停用，登录会话已撤销" : "账号已恢复",
      });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "更新账号状态失败",
      });
    } finally {
      setUpdating("");
    }
  }

  async function toggleCohort(user: AppUser) {
    const nextCohort = user.cohort === "beta" ? "standard" : "beta";
    setUpdating(user.id);
    setNotice(null);
    try {
      const updated = await apiJson<AppUser>(`/api/admin/app-users/${user.id}`, {
        method: "PATCH",
        body: JSON.stringify({ cohort: nextCohort }),
      });
      setData((current) =>
        current
          ? {
              ...current,
              items: current.items.map((item) => (item.id === updated.id ? updated : item)),
            }
          : current,
      );
      setNotice({
        tone: "success",
        text:
          nextCohort === "beta"
            ? "已加入内测分组，App 将显示 AI 入口"
            : "已移出内测分组，App 将隐藏 AI 入口",
      });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "更新用户分组失败",
      });
    } finally {
      setUpdating("");
    }
  }

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">App 用户</h1>
          <p className="vh-page-subtitle">查看手机号与邮箱验证码登录的 HostBox 用户。</p>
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
            <h2 className="vh-card-title">用户列表</h2>
            <p className="vh-card-desc">
              共 {data?.total ?? 0} 个账号，当前展示最近活跃的 {data?.items.length ?? 0} 个。
            </p>
          </div>
          <span className="vh-pill">
            <Icon name="users" size={13} />
            {data?.total ?? 0}
          </span>
        </div>

        <form
          className="vh-toolbar"
          onSubmit={(event) => {
            event.preventDefault();
            setLoading(true);
            setNotice(null);
            setApplied({ query: search, status: statusFilter, cohort: cohortFilter });
          }}
        >
          <div className="vh-search">
            <input
              className="vh-input"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="搜索手机号、邮箱或昵称"
              aria-label="搜索用户"
            />
          </div>
          <select
            className="vh-select vh-filter"
            value={statusFilter}
            onChange={(event) => {
              const next = event.target.value as StatusFilter;
              setStatusFilter(next);
              setLoading(true);
              setNotice(null);
              setApplied({ query: search, status: next, cohort: cohortFilter });
            }}
            aria-label="筛选账号状态"
          >
            <option value="">全部状态</option>
            <option value="active">正常</option>
            <option value="disabled">已停用</option>
          </select>
          <select
            className="vh-select vh-filter"
            value={cohortFilter}
            onChange={(event) => {
              const next = event.target.value as CohortFilter;
              setCohortFilter(next);
              setLoading(true);
              setNotice(null);
              setApplied({ query: search, status: statusFilter, cohort: next });
            }}
            aria-label="筛选用户分组"
          >
            <option value="">全部分组</option>
            <option value="standard">普通用户</option>
            <option value="beta">内测分组</option>
          </select>
          <button type="submit" className="vh-btn vh-btn-primary vh-btn-sm" disabled={loading}>
            搜索
          </button>
        </form>

        {loading && !data ? (
          <div className="vh-loading">
            <span className="vh-spinner" />
            正在加载用户…
          </div>
        ) : null}

        {data && data.items.length === 0 ? (
          <div className="vh-empty">没有符合条件的用户</div>
        ) : null}

        {data && data.items.length > 0 ? (
          <div className="vh-table-wrap">
            <table className="vh-table">
              <thead>
                <tr>
                  <th>用户</th>
                  <th>状态</th>
                  <th>分组</th>
                  <th className="vh-hide-sm">登录设备</th>
                  <th className="vh-hide-sm">最近登录</th>
                  <th className="vh-hide-sm">注册时间</th>
                  <th className="vh-hide-sm">注册 IP</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="vh-user-cell">
                        <span className="vh-avatar">{initialOf(user.display_name, user.id)}</span>
                        <div className="vh-user-cell-text">
                          <div className="vh-user-name">{user.display_name}</div>
                          <div className="vh-user-meta">
                            <span className="vh-mono">{displayIdentifier(user)}</span>
                            <span>·</span>
                            <span>{displayKind(user)}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span
                        className={`vh-pill ${user.status === "active" ? "is-success" : "is-danger"}`}
                      >
                        <span className={`vh-status-dot ${user.status === "active" ? "" : "is-off"}`} />
                        {user.status === "active" ? "正常" : "已停用"}
                      </span>
                    </td>
                    <td>
                      <span className={`vh-pill ${user.cohort === "beta" ? "is-accent" : ""}`}>
                        {user.cohort === "beta" ? "内测" : "普通"}
                      </span>
                    </td>
                    <td className="vh-hide-sm is-secondary">{user.active_sessions}</td>
                    <td className="vh-hide-sm is-tertiary is-nowrap">
                      {formatDateTime(user.last_login_at)}
                    </td>
                    <td className="vh-hide-sm is-tertiary is-nowrap">
                      {formatDateTime(user.created_at)}
                    </td>
                    <td className="vh-hide-sm is-tertiary is-nowrap">
                      <span className="vh-mono">{user.registration_ip ?? "—"}</span>
                    </td>
                    <td>
                      <div className="vh-actions">
                        <Link
                          className="vh-btn vh-btn-secondary vh-btn-sm"
                          href={`/virtheart/users/${user.id}`}
                        >
                          详情
                        </Link>
                        <button
                          type="button"
                          className="vh-btn vh-btn-secondary vh-btn-sm"
                          onClick={() => void toggleCohort(user)}
                          disabled={updating === user.id}
                        >
                          {user.cohort === "beta" ? "移出内测" : "设为内测"}
                        </button>
                        <button
                          type="button"
                          className={`vh-btn vh-btn-sm ${
                            user.status === "active" ? "vh-btn-danger" : "vh-btn-secondary"
                          }`}
                          onClick={() => void toggleStatus(user)}
                          disabled={updating === user.id}
                        >
                          {updating === user.id
                            ? "处理中"
                            : user.status === "active"
                              ? "停用"
                              : "恢复"}
                        </button>
                      </div>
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
