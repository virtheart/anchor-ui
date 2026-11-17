"use client";

import { useAdmin } from "../../components/admin-context";
import { Icon } from "../../components/icons";
import { formatDateTime, initialOf, roleLabel } from "../../lib/format";

export default function AdminsPage() {
  const { admin, sessionExpiresAt } = useAdmin();

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">管理员</h1>
          <p className="vh-page-subtitle">当前登录账号与权限信息。</p>
        </div>
      </div>

      <div className="vh-grid-2">
        <section className="vh-card">
          <div className="vh-card-header">
            <div>
              <h2 className="vh-card-title">当前账号</h2>
              <p className="vh-card-desc">本次会话使用的管理员身份。</p>
            </div>
            <span className={`vh-pill ${admin.role === "superadmin" ? "is-accent" : ""}`}>
              {roleLabel(admin.role)}
            </span>
          </div>

          <div className="vh-profile">
            <span className="vh-avatar is-lg">{initialOf(admin.display_name, admin.email)}</span>
            <div className="vh-profile-text">
              <div className="vh-profile-name">{admin.display_name}</div>
              <div className="vh-profile-email">{admin.email}</div>
            </div>
          </div>

          <div className="vh-kv">
            <div className="vh-kv-row">
              <span className="vh-kv-label">账号 ID</span>
              <span className="vh-kv-value vh-mono">{admin.id}</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">角色</span>
              <span className="vh-kv-value">{roleLabel(admin.role)}</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">上次登录</span>
              <span className="vh-kv-value">{formatDateTime(admin.last_login_at)}</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">会话有效期至</span>
              <span className="vh-kv-value">{formatDateTime(sessionExpiresAt)}</span>
            </div>
          </div>
        </section>

        <div className="vh-stack-lg">
          <section className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">权限范围</h2>
                <p className="vh-card-desc">当前版本的管理员能力。</p>
              </div>
              <Icon name="users" size={20} />
            </div>
            <div className="vh-kv">
              <div className="vh-kv-row">
                <span className="vh-kv-label">邮件配置</span>
                <span className="vh-kv-value">
                  {admin.role === "superadmin" || admin.role === "admin" ? "可读写" : "只读"}
                </span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">测试邮件</span>
                <span className="vh-kv-value">
                  {admin.role === "superadmin" || admin.role === "admin" ? "可发送" : "只读"}
                </span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">审计日志</span>
                <span className="vh-kv-value">可查看</span>
              </div>
            </div>
          </section>

          <section className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">后续能力</h2>
                <p className="vh-card-desc">管理员模块将逐步补齐。</p>
              </div>
            </div>
            <div className="vh-stack">
              <div className="vh-spread">
                <span className="vh-secondary">邀请与禁用管理员</span>
                <span className="vh-pill">待开放</span>
              </div>
              <div className="vh-spread">
                <span className="vh-secondary">角色与权限调整</span>
                <span className="vh-pill">待开放</span>
              </div>
              <div className="vh-spread">
                <span className="vh-secondary">在线修改密码</span>
                <span className="vh-pill">待开放</span>
              </div>
            </div>
            <div className="vh-card-footer">
              <span className="vh-hint">当前可通过 CLI 创建管理员或重置密码。</span>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
