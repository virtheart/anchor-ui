"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { adminFetch, readError } from "../lib/api";
import { Icon } from "../components/icons";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function check() {
      try {
        const response = await adminFetch("/api/admin/auth/me");
        if (!cancelled && response.ok) {
          router.replace("/virtheart");
        }
      } catch {
        // keep the login form usable when the API is unavailable
      }
    }
    void check();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setError("请输入邮箱和密码");
      return;
    }

    setPending(true);
    setError("");
    try {
      const response = await adminFetch("/api/admin/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (!response.ok) {
        setError(await readError(response));
        return;
      }
      router.replace("/virtheart");
      router.refresh();
    } catch {
      setError("无法连接后台服务，请确认 API 已启动。");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="vh-login">
      <div className="vh-login-card">
        <div className="vh-login-brand">
          <div className="vh-login-mark">
            <Image src="/virtheart/anchor-logo.png" alt="" width={52} height={52} priority />
          </div>
          <div className="vh-login-brand-text">
            <span className="vh-login-brand-title">Anchor</span>
            <span className="vh-login-brand-sub">管理后台</span>
          </div>
        </div>

        <div className="vh-login-badge">
          <span className="vh-status-dot" />
          内部管理后台
        </div>

        <h1 className="vh-login-title">欢迎回来</h1>
        <p className="vh-login-subtitle">登录 Anchor 管理后台，管理邮件、通知与系统配置。</p>

        <form className="vh-login-form" onSubmit={submit}>
          <div className="vh-field">
            <label className="vh-label" htmlFor="email">
              邮箱
            </label>
            <input
              id="email"
              className="vh-input"
              type="email"
              inputMode="email"
              autoComplete="username"
              spellCheck={false}
              placeholder="admin@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={pending}
              required
              autoFocus
            />
          </div>

          <div className="vh-field">
            <label className="vh-label" htmlFor="password">
              密码
            </label>
            <input
              id="password"
              className="vh-input"
              type="password"
              autoComplete="current-password"
              placeholder="请输入密码"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              disabled={pending}
              required
            />
          </div>

          {error ? (
            <div className="vh-alert is-danger" role="alert" aria-live="polite">
              <span className="vh-alert-icon">
                <Icon name="alert" size={16} />
              </span>
              {error}
            </div>
          ) : null}

          <button className="vh-btn vh-btn-primary vh-btn-block" type="submit" disabled={pending}>
            {pending ? (
              <>
                <span className="vh-spinner is-light" />
                正在登录
              </>
            ) : (
              "登录"
            )}
          </button>
        </form>

        <p className="vh-login-foot">仅限内部使用 · 登录行为会被记录</p>
      </div>
    </div>
  );
}
