"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { adminFetch, readError, type MeResponse } from "../lib/api";
import { formatDateTime, initialOf, roleLabel } from "../lib/format";
import { AdminProvider } from "./admin-context";
import { Icon, type IconName } from "./icons";

type NavItem = {
  href: string;
  label: string;
  icon: IconName;
};

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "工作台",
    items: [{ href: "/", label: "概览", icon: "overview" }],
  },
  {
    label: "运营",
    items: [
      { href: "/metrics", label: "产品指标", icon: "chart" },
      { href: "/usage", label: "助手用量", icon: "sparkles" },
      { href: "/feedback", label: "意见反馈", icon: "chat" },
      { href: "/membership", label: "会员与兑换码", icon: "card" },
      { href: "/billing", label: "支付订单", icon: "card" },
      { href: "/releases", label: "App 版本", icon: "phone" },
    ],
  },
  {
    label: "管理",
    items: [
      { href: "/users", label: "App 用户", icon: "users" },
      { href: "/moderation", label: "内容审核", icon: "shield" },
      { href: "/push", label: "推送通知", icon: "send" },
      { href: "/settings/push", label: "推送设置", icon: "phone" },
      { href: "/settings/login", label: "登录与第三方", icon: "key" },
      { href: "/settings/email", label: "邮件设置", icon: "mail" },
      { href: "/settings/sms", label: "短信设置", icon: "phone" },
      { href: "/settings/storage", label: "对象存储", icon: "server" },
      { href: "/settings/assistant", label: "AI 助手", icon: "sparkles" },
      { href: "/settings/free-limits", label: "免费权益", icon: "card" },
      { href: "/admins", label: "管理员", icon: "shield" },
      { href: "/audit", label: "审计日志", icon: "audit" },
    ],
  },
  {
    label: "系统",
    items: [{ href: "/ops", label: "搜索与运维", icon: "server" }],
  },
];

const NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items);

const BASE_PATH = "/virtheart";

function routePath(pathname: string): string {
  if (pathname === BASE_PATH) {
    return "/";
  }
  if (pathname.startsWith(`${BASE_PATH}/`)) {
    return pathname.slice(BASE_PATH.length);
  }
  return pathname;
}

function isActive(pathname: string, href: string): boolean {
  const path = routePath(pathname);
  if (href === "/") {
    return path === href;
  }
  if (href === "/users") {
    return path === href || path.startsWith("/users/");
  }
  return path === href || path.startsWith(`${href}/`);
}

function pageTitle(pathname: string): string {
  const path = routePath(pathname);
  if (path.startsWith("/users/")) {
    return "用户详情";
  }
  return NAV_ITEMS.find((item) => isActive(pathname, item.href))?.label ?? "管理后台";
}

function pageGroup(pathname: string): string {
  return (
    NAV_GROUPS.find((group) => group.items.some((item) => isActive(pathname, item.href)))
      ?.label ?? "工作台"
  );
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "ready" | "error">("checking");
  const [auth, setAuth] = useState<MeResponse | null>(null);
  const [error, setError] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function check() {
      try {
        const response = await adminFetch("/api/admin/auth/me");
        if (cancelled) {
          return;
        }
        if (response.status === 401) {
          router.replace(`${BASE_PATH}/login`);
          return;
        }
        if (!response.ok) {
          setError(await readError(response));
          setStatus("error");
          return;
        }
        const data = (await response.json()) as MeResponse;
        setAuth(data);
        setStatus("ready");
      } catch {
        if (!cancelled) {
          setError("无法连接后台服务，请确认 API 已启动。");
          setStatus("error");
        }
      }
    }

    void check();
    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    const handleUnauthorized = () => router.replace(`${BASE_PATH}/login`);
    window.addEventListener("anchor:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("anchor:unauthorized", handleUnauthorized);
  }, [router]);

  async function logout() {
    setLoggingOut(true);
    setError("");
    try {
      const response = await adminFetch("/api/admin/auth/logout", { method: "POST" });
      if (!response.ok) {
        setError(await readError(response));
        setLoggingOut(false);
        return;
      }
      router.replace(`${BASE_PATH}/login`);
      router.refresh();
    } catch {
      setError("退出失败，请检查网络连接后重试。");
      setLoggingOut(false);
    }
  }

  if (status === "checking") {
    return (
      <div className="vh-boot">
        <div className="vh-boot-mark">
          <Image src="/anchor-logo.png" alt="" width={48} height={48} priority />
        </div>
        <div className="vh-boot-title">正在验证登录状态</div>
        <div className="vh-spinner" />
      </div>
    );
  }

  if (status === "error" || !auth) {
    return (
      <div className="vh-boot">
        <div className="vh-boot-mark">
          <Image src="/anchor-logo.png" alt="" width={48} height={48} priority />
        </div>
        <div className="vh-boot-title">无法加载后台</div>
        <div className="vh-boot-desc">{error || "请稍后重试。"}</div>
        <button type="button" className="vh-btn vh-btn-primary" onClick={() => window.location.reload()}>
          <Icon name="refresh" size={16} />
          重新加载
        </button>
        <Link className="vh-btn vh-btn-secondary" href={`${BASE_PATH}/login`}>
          前往登录
        </Link>
      </div>
    );
  }

  return (
    <AdminProvider
      value={{ admin: auth.admin, sessionExpiresAt: auth.session_expires_at }}
    >
      <div className="vh-shell">
        {menuOpen ? (
          <button
            type="button"
            className="vh-overlay"
            aria-label="关闭菜单"
            onClick={() => setMenuOpen(false)}
          />
        ) : null}

        <aside className={`vh-sidebar ${menuOpen ? "is-open" : ""}`}>
          <div className="vh-brand">
            <div className="vh-brand-mark">
              <Image src="/anchor-logo.png" alt="" width={34} height={34} priority />
            </div>
            <div className="vh-brand-text">
              <span className="vh-brand-title">HostBox</span>
              <span className="vh-brand-sub">管理后台</span>
            </div>
          </div>

          <nav className="vh-nav" aria-label="后台导航">
            {NAV_GROUPS.map((group) => (
              <div className="vh-nav-group" key={group.label}>
                <div className="vh-nav-label">{group.label}</div>
                {group.items.map((item) => {
                  const active = isActive(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={`${BASE_PATH}${item.href}`}
                      className={`vh-nav-item ${active ? "is-active" : ""}`}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMenuOpen(false)}
                    >
                      <span className="vh-nav-icon">
                        <Icon name={item.icon} size={18} />
                      </span>
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="vh-sidebar-footer">
            <div className="vh-session-card">
              <div className="vh-session-top">
                <span className="vh-session-label">当前会话</span>
                <span className="vh-pill is-accent">{roleLabel(auth.admin.role)}</span>
              </div>
              <div className="vh-session-meta">
                有效至 {formatDateTime(auth.session_expires_at)}
              </div>
            </div>
            <div className="vh-admin-card">
              <span className="vh-avatar">
                {initialOf(auth.admin.display_name, auth.admin.email)}
              </span>
              <span className="vh-admin-meta">
                <span className="vh-admin-name">{auth.admin.display_name}</span>
                <span className="vh-admin-email">{auth.admin.email}</span>
              </span>
              <button
                type="button"
                className="vh-icon-btn vh-logout-btn"
                onClick={() => void logout()}
                disabled={loggingOut}
                aria-label="退出登录"
                title="退出登录"
              >
                {loggingOut ? <span className="vh-spinner" /> : <Icon name="logout" size={16} />}
              </button>
            </div>
          </div>
        </aside>

        <div className="vh-content">
          <header className="vh-mobilebar">
            <div className="vh-mobilebar-left">
              <button
                type="button"
                className="vh-icon-btn vh-menu-btn"
                aria-label="打开菜单"
                onClick={() => setMenuOpen(true)}
              >
                <Icon name="menu" />
              </button>
              <span className="vh-mobilebar-brand">
                <span className="vh-mobilebar-title">HostBox</span>
                <span className="vh-mobilebar-sub">管理后台</span>
              </span>
            </div>
            <span className="vh-avatar">
              {initialOf(auth.admin.display_name, auth.admin.email)}
            </span>
          </header>

          <main className="vh-main">
            <div className="vh-main-inner">
              <div className="vh-breadcrumb" aria-label="当前位置">
                <span>{pageGroup(pathname)}</span>
                <span className="vh-breadcrumb-sep">/</span>
                <span className="vh-breadcrumb-current">{pageTitle(pathname)}</span>
              </div>
              {error ? (
                <div className="vh-alert is-danger is-page" role="alert">
                  <span className="vh-alert-icon">
                    <Icon name="alert" size={16} />
                  </span>
                  {error}
                </div>
              ) : null}
              {children}
            </div>
          </main>
        </div>
      </div>
    </AdminProvider>
  );
}
