"use client";

import { useCallback, useEffect, useState } from "react";

import { useAdmin } from "../../components/admin-context";
import { Icon } from "../../components/icons";
import {
  apiJson,
  type AdminAccount,
  type AdminAccountList,
} from "../../lib/api";
import { formatDateTime, initialOf, roleLabel } from "../../lib/format";

type Notice = { tone: "success" | "danger"; text: string };
type Role = AdminAccount["role"];

const ROLES: Role[] = ["superadmin", "admin", "support", "analyst", "moderator"];

export default function AdminsPage() {
  const { admin, sessionExpiresAt } = useAdmin();
  const isSuperadmin = admin.role === "superadmin";
  const [items, setItems] = useState<AdminAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("admin");

  const load = useCallback(async () => {
    try {
      const data = await apiJson<AdminAccountList>("/api/admin/admins");
      setItems(data.items);
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "加载管理员失败",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiJson<AdminAccountList>("/api/admin/admins")
      .then((data) => {
        if (!cancelled) {
          setItems(data.items);
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          setNotice({
            tone: "danger",
            text: cause instanceof Error ? cause.message : "加载管理员失败",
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

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("create");
    setNotice(null);
    try {
      await apiJson<AdminAccount>("/api/admin/admins", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          display_name: displayName.trim(),
          password,
          role,
        }),
      });
      setNotice({ tone: "success", text: "管理员已创建，可立即登录后台" });
      setEmail("");
      setDisplayName("");
      setPassword("");
      setRole("admin");
      setCreating(false);
      await load();
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "创建管理员失败",
      });
    } finally {
      setBusy("");
    }
  }

  async function update(item: AdminAccount, patch: Record<string, string>) {
    setBusy(item.id);
    setNotice(null);
    try {
      await apiJson<AdminAccount>(`/api/admin/admins/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      await load();
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "更新管理员失败",
      });
    } finally {
      setBusy("");
    }
  }

  async function resetPassword(item: AdminAccount) {
    const next = window.prompt(`为 ${item.display_name} 设置新密码（至少 8 位）`);
    if (!next) {
      return;
    }
    setBusy(item.id);
    setNotice(null);
    try {
      await apiJson<void>(`/api/admin/admins/${item.id}/password`, {
        method: "POST",
        body: JSON.stringify({ password: next }),
      });
      setNotice({
        tone: "success",
        text: `已重置密码，${item.display_name} 的旧会话已失效`,
      });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "重置密码失败",
      });
    } finally {
      setBusy("");
    }
  }

  async function remove(item: AdminAccount) {
    if (!window.confirm(`确认删除管理员 ${item.display_name}（${item.email}）？`)) {
      return;
    }
    setBusy(item.id);
    setNotice(null);
    try {
      await apiJson<void>(`/api/admin/admins/${item.id}`, { method: "DELETE" });
      setNotice({ tone: "success", text: "管理员已删除" });
      await load();
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "删除管理员失败",
      });
    } finally {
      setBusy("");
    }
  }

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">管理员</h1>
          <p className="vh-page-subtitle">
            管理后台账号、角色与启停状态。当前会话有效至{" "}
            {formatDateTime(sessionExpiresAt)}。
          </p>
        </div>
        {isSuperadmin ? (
          <div className="vh-actions">
            <button
              type="button"
              className="vh-btn vh-btn-primary vh-btn-sm"
              onClick={() => {
                setCreating((value) => !value);
                setNotice(null);
              }}
            >
              <Icon name="plus" size={15} />
              新增管理员
            </button>
          </div>
        ) : null}
      </div>

      {notice ? (
        <div
          className={`vh-alert ${notice.tone === "danger" ? "is-danger" : "is-success"} is-page`}
        >
          <span className="vh-alert-icon">
            <Icon name={notice.tone === "danger" ? "alert" : "check"} size={16} />
          </span>
          {notice.text}
        </div>
      ) : null}

      {!isSuperadmin ? (
        <div className="vh-alert is-page">
          <span className="vh-alert-icon">
            <Icon name="shield" size={16} />
          </span>
          只有超级管理员可以新增、改角色或停用账号。
        </div>
      ) : null}

      {creating && isSuperadmin ? (
        <form className="vh-card" onSubmit={create}>
          <div className="vh-card-header">
            <div>
              <h2 className="vh-card-title">新增管理员</h2>
              <p className="vh-card-desc">创建后即可用邮箱与密码登录后台。</p>
            </div>
          </div>
          <div className="vh-form-grid">
            <div className="vh-field">
              <label className="vh-label" htmlFor="admin-email">
                邮箱 <span className="vh-required">*</span>
              </label>
              <input
                id="admin-email"
                className="vh-input"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@virtheart.com"
                required
              />
            </div>
            <div className="vh-field">
              <label className="vh-label" htmlFor="admin-name">
                显示名称 <span className="vh-required">*</span>
              </label>
              <input
                id="admin-name"
                className="vh-input"
                value={displayName}
                maxLength={80}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="例如：运营负责人"
                required
              />
            </div>
            <div className="vh-field">
              <label className="vh-label" htmlFor="admin-password">
                初始密码 <span className="vh-required">*</span>
              </label>
              <input
                id="admin-password"
                className="vh-input"
                type="password"
                value={password}
                minLength={8}
                maxLength={128}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="至少 8 位"
                autoComplete="new-password"
                required
              />
            </div>
            <div className="vh-field">
              <label className="vh-label" htmlFor="admin-role">
                角色
              </label>
              <select
                id="admin-role"
                className="vh-select"
                value={role}
                onChange={(event) => setRole(event.target.value as Role)}
              >
                {ROLES.map((item) => (
                  <option key={item} value={item}>
                    {roleLabel(item)}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="vh-card-footer">
            <span className="vh-hint">超级管理员可管理其他账号。</span>
            <div className="vh-actions">
              <button
                type="button"
                className="vh-btn vh-btn-secondary"
                onClick={() => setCreating(false)}
                disabled={busy === "create"}
              >
                取消
              </button>
              <button
                type="submit"
                className="vh-btn vh-btn-primary"
                disabled={busy === "create"}
              >
                {busy === "create" ? <span className="vh-spinner is-light" /> : null}
                创建管理员
              </button>
            </div>
          </div>
        </form>
      ) : null}

      <section className="vh-card">
        <div className="vh-card-header">
          <div>
            <h2 className="vh-card-title">全部管理员</h2>
            <p className="vh-card-desc">角色变更或停用会立即失效该账号的登录会话。</p>
          </div>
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

        {loading && items.length === 0 ? (
          <div className="vh-loading">
            <span className="vh-spinner" />
            正在加载管理员…
          </div>
        ) : null}

        {items.length > 0 ? (
          <div className="vh-table-wrap">
            <table className="vh-table">
              <thead>
                <tr>
                  <th>管理员</th>
                  <th>角色</th>
                  <th>状态</th>
                  <th className="vh-hide-sm">上次登录</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const self = item.id === admin.id;
                  const rowBusy = busy === item.id;
                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="vh-user-cell">
                          <span className="vh-avatar">
                            {initialOf(item.display_name, item.email)}
                          </span>
                          <span className="vh-user-cell-text">
                            <span className="vh-user-name">
                              {item.display_name}
                              {self ? <span className="vh-muted"> · 当前账号</span> : null}
                            </span>
                            <span className="vh-user-meta">{item.email}</span>
                          </span>
                        </div>
                      </td>
                      <td>
                        {isSuperadmin && !self ? (
                          <select
                            className="vh-select"
                            value={item.role}
                            disabled={rowBusy}
                            onChange={(event) =>
                              void update(item, { role: event.target.value })
                            }
                          >
                            {ROLES.map((option) => (
                              <option key={option} value={option}>
                                {roleLabel(option)}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className={`vh-pill ${item.role === "superadmin" ? "is-accent" : ""}`}>
                            {roleLabel(item.role)}
                          </span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`vh-pill ${item.status === "active" ? "is-success" : "is-danger"}`}
                        >
                          {item.status === "active" ? "启用" : "已停用"}
                        </span>
                      </td>
                      <td className="is-secondary vh-hide-sm">
                        {formatDateTime(item.last_login_at)}
                      </td>
                      <td>
                        {isSuperadmin && !self ? (
                          <div className="vh-actions">
                            <button
                              type="button"
                              className="vh-btn vh-btn-secondary vh-btn-sm"
                              disabled={rowBusy}
                              onClick={() =>
                                void update(item, {
                                  status:
                                    item.status === "active" ? "disabled" : "active",
                                })
                              }
                            >
                              {item.status === "active" ? "停用" : "启用"}
                            </button>
                            <button
                              type="button"
                              className="vh-btn vh-btn-ghost vh-btn-sm"
                              disabled={rowBusy}
                              onClick={() => void resetPassword(item)}
                            >
                              重置密码
                            </button>
                            <button
                              type="button"
                              className="vh-btn vh-btn-danger vh-btn-sm"
                              disabled={rowBusy}
                              onClick={() => void remove(item)}
                            >
                              删除
                            </button>
                          </div>
                        ) : (
                          <span className="vh-muted">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </>
  );
}
