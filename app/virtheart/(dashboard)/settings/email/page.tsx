"use client";

import { useCallback, useEffect, useState } from "react";

import { useAdmin } from "../../../components/admin-context";
import { Icon } from "../../../components/icons";
import {
  apiJson,
  type EmailSettings,
  type EmailSettingsPayload,
  type EmailTestResult,
} from "../../../lib/api";
import { formatDateTime } from "../../../lib/format";

type Security = "ssl" | "starttls" | "none";

type FormState = {
  enabled: boolean;
  host: string;
  port: string;
  security: Security;
  username: string;
  from_name: string;
  from_address: string;
  reply_to: string;
  timeout_seconds: string;
  feedback_recipient: string;
};

type Notice = {
  tone: "success" | "danger";
  text: string;
};

const SECURITY_DEFAULT_PORT: Record<Security, string> = {
  ssl: "465",
  starttls: "587",
  none: "25",
};

function toForm(settings: EmailSettings): FormState {
  return {
    enabled: settings.enabled,
    host: settings.host,
    port: String(settings.port),
    security: settings.security,
    username: settings.username,
    from_name: settings.from_name,
    from_address: settings.from_address,
    reply_to: settings.reply_to ?? "",
    timeout_seconds: String(settings.timeout_seconds),
    feedback_recipient: settings.feedback_recipient ?? "",
  };
}

export default function EmailSettingsPage() {
  const { admin } = useAdmin();
  const [settings, setSettings] = useState<EmailSettings | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [password, setPassword] = useState("");
  const [clearPassword, setClearPassword] = useState(false);
  const [testTo, setTestTo] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [testNotice, setTestNotice] = useState<Notice | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiJson<EmailSettings>("/api/admin/settings/email");
      setSettings(data);
      setForm(toForm(data));
      setTestTo((current) => current || admin.email);
      setPassword("");
      setClearPassword(false);
      setNotice(null);
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "加载邮件配置失败",
      });
    } finally {
      setLoading(false);
    }
  }, [admin.email]);

  useEffect(() => {
    let cancelled = false;
    apiJson<EmailSettings>("/api/admin/settings/email")
      .then((data) => {
        if (cancelled) {
          return;
        }
        setSettings(data);
        setForm(toForm(data));
        setTestTo((current) => current || admin.email);
        setPassword("");
        setClearPassword(false);
        setNotice(null);
      })
      .catch((cause) => {
        if (!cancelled) {
          setNotice({
            tone: "danger",
            text: cause instanceof Error ? cause.message : "加载邮件配置失败",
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
  }, [admin.email]);

  function patch<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => (current ? { ...current, [key]: value } : current));
    setNotice(null);
  }

  function changeSecurity(value: Security) {
    setForm((current) => {
      if (!current) {
        return current;
      }
      const port =
        current.port === SECURITY_DEFAULT_PORT[current.security]
          ? SECURITY_DEFAULT_PORT[value]
          : current.port;
      return { ...current, security: value, port };
    });
    setNotice(null);
  }

  function resetForm() {
    if (!settings) {
      return;
    }
    setForm(toForm(settings));
    setPassword("");
    setClearPassword(false);
    setNotice(null);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) {
      return;
    }
    const port = Number(form.port);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      setNotice({ tone: "danger", text: "端口需为 1 到 65535 之间的整数" });
      return;
    }
    const timeout = Number(form.timeout_seconds);
    if (!Number.isInteger(timeout) || timeout < 3 || timeout > 120) {
      setNotice({ tone: "danger", text: "超时时间需为 3 到 120 秒之间的整数" });
      return;
    }
    if (clearPassword && password) {
      setNotice({ tone: "danger", text: "不能同时设置新密码和清除密码" });
      return;
    }

    const payload: EmailSettingsPayload = {
      enabled: form.enabled,
      host: form.host.trim(),
      port,
      security: form.security,
      username: form.username.trim(),
      from_name: form.from_name.trim(),
      from_address: form.from_address.trim(),
      reply_to: form.reply_to.trim() || null,
      timeout_seconds: timeout,
      feedback_recipient: form.feedback_recipient.trim() || null,
      clear_password: clearPassword || undefined,
      password: !clearPassword && password ? password : undefined,
    };

    setSaving(true);
    setNotice(null);
    try {
      const data = await apiJson<EmailSettings>("/api/admin/settings/email", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setSettings(data);
      setForm(toForm(data));
      setPassword("");
      setClearPassword(false);
      setNotice({ tone: "success", text: "邮件配置已保存" });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "保存邮件配置失败",
      });
    } finally {
      setSaving(false);
    }
  }

  async function sendTest() {
    setTesting(true);
    setTestNotice(null);
    try {
      const result = await apiJson<EmailTestResult>("/api/admin/settings/email/test", {
        method: "POST",
        body: JSON.stringify({ to: testTo.trim() || null }),
      });
      setTestNotice({ tone: "success", text: `测试邮件已发送至 ${result.to}` });
    } catch (cause) {
      setTestNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "测试邮件发送失败",
      });
    } finally {
      setTesting(false);
    }
  }

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">邮件设置</h1>
          <p className="vh-page-subtitle">配置 SMTP 发件服务并发送测试邮件。</p>
        </div>
        <div className="vh-actions">
          <button
            type="button"
            className="vh-btn vh-btn-secondary vh-btn-sm"
            onClick={() => {
              setLoading(true);
              setNotice(null);
              void load();
            }}
            disabled={loading || saving}
          >
            <Icon name="refresh" size={15} />
            刷新
          </button>
        </div>
      </div>

      {loading && !form ? (
        <div className="vh-card">
          <div className="vh-loading">
            <span className="vh-spinner" />
            正在加载邮件配置…
          </div>
        </div>
      ) : null}

      {!form && !loading ? (
        <div className="vh-card">
          <div className="vh-alert is-danger">
            <span className="vh-alert-icon">
              <Icon name="alert" size={16} />
            </span>
            {notice?.text ?? "加载邮件配置失败"}
          </div>
          <div style={{ marginTop: 16 }}>
            <button
              type="button"
              className="vh-btn vh-btn-primary"
              onClick={() => {
                setLoading(true);
                setNotice(null);
                void load();
              }}
            >
              重新加载
            </button>
          </div>
        </div>
      ) : null}

      {form ? (
        <div className="vh-grid-2">
          <form className="vh-card" onSubmit={save}>
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">SMTP 连接</h2>
                <p className="vh-card-desc">发件服务器、账号与默认发件人。</p>
              </div>
              <label className="vh-switch">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(event) => patch("enabled", event.target.checked)}
                  disabled={saving}
                />
                <span className="vh-switch-track" />
                <span className="vh-switch-text">{form.enabled ? "已启用" : "已停用"}</span>
              </label>
            </div>

            <div className="vh-form-grid">
              <div className="vh-field">
                <label className="vh-label" htmlFor="smtp-host">
                  SMTP 主机 <span className="vh-required">*</span>
                </label>
                <input
                  id="smtp-host"
                  className="vh-input"
                  value={form.host}
                  onChange={(event) => patch("host", event.target.value)}
                  placeholder="smtp.feishu.cn"
                  disabled={saving}
                  required
                />
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="smtp-port">
                  端口 <span className="vh-required">*</span>
                </label>
                <input
                  id="smtp-port"
                  className="vh-input"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={65535}
                  value={form.port}
                  onChange={(event) => patch("port", event.target.value)}
                  disabled={saving}
                  required
                />
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="smtp-security">
                  加密方式
                </label>
                <select
                  id="smtp-security"
                  className="vh-select"
                  value={form.security}
                  onChange={(event) => changeSecurity(event.target.value as Security)}
                  disabled={saving}
                >
                  <option value="ssl">SSL / TLS</option>
                  <option value="starttls">STARTTLS</option>
                  <option value="none">不加密</option>
                </select>
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="smtp-username">
                  用户名
                </label>
                <input
                  id="smtp-username"
                  className="vh-input"
                  value={form.username}
                  onChange={(event) => patch("username", event.target.value)}
                  placeholder="notify@virtheart.com"
                  autoComplete="off"
                  disabled={saving}
                />
              </div>

              <div className="vh-field is-wide">
                <label className="vh-label" htmlFor="smtp-password">
                  SMTP 密码
                </label>
                <input
                  id="smtp-password"
                  className="vh-input"
                  type="password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (event.target.value) {
                      setClearPassword(false);
                    }
                    setNotice(null);
                  }}
                  placeholder={
                    settings?.password_set
                      ? "已配置，留空则保持不变"
                      : "尚未配置 SMTP 密码"
                  }
                  autoComplete="new-password"
                  disabled={saving || clearPassword}
                />
                <div className="vh-spread">
                  <span className="vh-hint">密码加密保存，接口不会回显。</span>
                  {settings?.password_set ? (
                    <label className="vh-check">
                      <input
                        type="checkbox"
                        checked={clearPassword}
                        onChange={(event) => {
                          setClearPassword(event.target.checked);
                          if (event.target.checked) {
                            setPassword("");
                          }
                          setNotice(null);
                        }}
                        disabled={saving}
                      />
                      清除已保存密码
                    </label>
                  ) : null}
                </div>
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="smtp-from-name">
                  发件人名称 <span className="vh-required">*</span>
                </label>
                <input
                  id="smtp-from-name"
                  className="vh-input"
                  value={form.from_name}
                  onChange={(event) => patch("from_name", event.target.value)}
                  placeholder="通知邮箱"
                  disabled={saving}
                  required
                />
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="smtp-from-address">
                  发件地址 <span className="vh-required">*</span>
                </label>
                <input
                  id="smtp-from-address"
                  className="vh-input"
                  type="email"
                  value={form.from_address}
                  onChange={(event) => patch("from_address", event.target.value)}
                  placeholder="notify@virtheart.com"
                  disabled={saving}
                  required
                />
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="smtp-reply-to">
                  回复地址
                </label>
                <input
                  id="smtp-reply-to"
                  className="vh-input"
                  type="email"
                  value={form.reply_to}
                  onChange={(event) => patch("reply_to", event.target.value)}
                  placeholder="可选"
                  disabled={saving}
                />
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="smtp-feedback-recipient">
                  意见反馈接收邮箱
                </label>
                <input
                  id="smtp-feedback-recipient"
                  className="vh-input"
                  type="email"
                  value={form.feedback_recipient}
                  onChange={(event) => patch("feedback_recipient", event.target.value)}
                  placeholder="chenchun@virtheart.com"
                  disabled={saving}
                />
                <span className="vh-hint">收到 App 意见反馈时发送通知，留空则不发送。</span>
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="smtp-timeout">
                  超时时间（秒）
                </label>
                <input
                  id="smtp-timeout"
                  className="vh-input"
                  type="number"
                  inputMode="numeric"
                  min={3}
                  max={120}
                  value={form.timeout_seconds}
                  onChange={(event) => patch("timeout_seconds", event.target.value)}
                  disabled={saving}
                />
              </div>
            </div>

            {notice ? (
              <div
                className={`vh-alert ${notice.tone === "danger" ? "is-danger" : "is-success"}`}
                role="status"
                style={{ marginTop: 18 }}
              >
                <span className="vh-alert-icon">
                  <Icon name={notice.tone === "danger" ? "alert" : "check"} size={16} />
                </span>
                {notice.text}
              </div>
            ) : null}

            <div className="vh-card-footer">
              <span className="vh-hint">
                最近更新：{formatDateTime(settings?.updated_at)}
              </span>
              <div className="vh-actions">
                <button
                  type="button"
                  className="vh-btn vh-btn-secondary"
                  onClick={resetForm}
                  disabled={saving}
                >
                  撤销修改
                </button>
                <button type="submit" className="vh-btn vh-btn-primary" disabled={saving}>
                  {saving ? (
                    <>
                      <span className="vh-spinner is-light" />
                      保存中
                    </>
                  ) : (
                    "保存配置"
                  )}
                </button>
              </div>
            </div>
          </form>

          <div className="vh-stack-lg">
            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">当前状态</h2>
                  <p className="vh-card-desc">已保存配置的即时摘要。</p>
                </div>
                <Icon name="server" size={20} />
              </div>
              <div className="vh-kv">
                <div className="vh-kv-row">
                  <span className="vh-kv-label">服务状态</span>
                  <span
                    className={`vh-pill ${settings?.enabled ? "is-success" : ""}`}
                  >
                    <span className={`vh-status-dot ${settings?.enabled ? "" : "is-off"}`} />
                    {settings?.enabled ? "已启用" : "已停用"}
                  </span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">SMTP 密码</span>
                  <span className="vh-kv-value">
                    {settings?.password_set ? "已配置" : "未配置"}
                  </span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">发件人</span>
                  <span className="vh-kv-value">{settings?.from_address ?? "—"}</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">反馈通知</span>
                  <span className="vh-kv-value">
                    {settings?.feedback_recipient ?? "未设置"}
                  </span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">最近更新</span>
                  <span className="vh-kv-value">{formatDateTime(settings?.updated_at)}</span>
                </div>
              </div>
            </section>

            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">发送测试邮件</h2>
                  <p className="vh-card-desc">使用当前已保存的配置发送一封真实邮件。</p>
                </div>
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="test-to">
                  收件地址
                </label>
                <input
                  id="test-to"
                  className="vh-input"
                  type="email"
                  value={testTo}
                  onChange={(event) => {
                    setTestTo(event.target.value);
                    setTestNotice(null);
                  }}
                  placeholder={admin.email}
                  disabled={testing}
                />
                <span className="vh-hint">留空则发送到当前管理员邮箱。</span>
              </div>

              {testNotice ? (
                <div
                  className={`vh-alert ${
                    testNotice.tone === "danger" ? "is-danger" : "is-success"
                  }`}
                  role="status"
                  style={{ marginTop: 14 }}
                >
                  <span className="vh-alert-icon">
                    <Icon name={testNotice.tone === "danger" ? "alert" : "check"} size={16} />
                  </span>
                  {testNotice.text}
                </div>
              ) : null}

              <div className="vh-card-footer">
                <span className="vh-hint">发送前请先保存配置</span>
                <button
                  type="button"
                  className="vh-btn vh-btn-primary"
                  onClick={() => void sendTest()}
                  disabled={testing}
                >
                  {testing ? (
                    <>
                      <span className="vh-spinner is-light" />
                      发送中
                    </>
                  ) : (
                    <>
                      <Icon name="send" size={16} />
                      发送测试
                    </>
                  )}
                </button>
              </div>
            </section>
          </div>
        </div>
      ) : null}
    </>
  );
}
