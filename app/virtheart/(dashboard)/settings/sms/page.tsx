"use client";

import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../../components/icons";
import {
  apiJson,
  type SmsSettings,
  type SmsSettingsPayload,
  type SmsTestResult,
} from "../../../lib/api";
import { formatDateTime } from "../../../lib/format";

type FormState = {
  enabled: boolean;
  endpoint: string;
  access_key_id: string;
  sign_name: string;
  templates: Record<string, string>;
};

type Notice = {
  tone: "success" | "danger";
  text: string;
};

function toForm(settings: SmsSettings): FormState {
  return {
    enabled: settings.enabled,
    endpoint: settings.endpoint,
    access_key_id: settings.access_key_id,
    sign_name: settings.sign_name,
    templates: Object.fromEntries(
      settings.templates.map((item) => [item.key, item.code]),
    ),
  };
}

export default function SmsSettingsPage() {
  const [settings, setSettings] = useState<SmsSettings | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [secret, setSecret] = useState("");
  const [clearSecret, setClearSecret] = useState(false);
  const [testTo, setTestTo] = useState("19288304637");
  const [testTemplate, setTestTemplate] = useState("login");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [testNotice, setTestNotice] = useState<Notice | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiJson<SmsSettings>("/api/admin/settings/sms");
      setSettings(data);
      setForm(toForm(data));
      setSecret("");
      setClearSecret(false);
      setNotice(null);
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "加载短信配置失败",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiJson<SmsSettings>("/api/admin/settings/sms")
      .then((data) => {
        if (cancelled) {
          return;
        }
        setSettings(data);
        setForm(toForm(data));
        setSecret("");
        setClearSecret(false);
        setNotice(null);
      })
      .catch((cause) => {
        if (!cancelled) {
          setNotice({
            tone: "danger",
            text: cause instanceof Error ? cause.message : "加载短信配置失败",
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

  function patch<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => (current ? { ...current, [key]: value } : current));
    setNotice(null);
  }

  function patchTemplate(key: string, code: string) {
    setForm((current) =>
      current
        ? { ...current, templates: { ...current.templates, [key]: code } }
        : current,
    );
    setNotice(null);
  }

  function resetForm() {
    if (!settings) {
      return;
    }
    setForm(toForm(settings));
    setSecret("");
    setClearSecret(false);
    setNotice(null);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) {
      return;
    }
    if (clearSecret && secret) {
      setNotice({ tone: "danger", text: "不能同时设置新密钥和清除密钥" });
      return;
    }

    const payload: SmsSettingsPayload = {
      enabled: form.enabled,
      endpoint: form.endpoint.trim(),
      access_key_id: form.access_key_id.trim(),
      sign_name: form.sign_name.trim(),
      templates: Object.fromEntries(
        Object.entries(form.templates).map(([key, code]) => [key, code.trim()]),
      ),
      clear_access_key_secret: clearSecret || undefined,
      access_key_secret: !clearSecret && secret ? secret : undefined,
    };

    setSaving(true);
    setNotice(null);
    try {
      const data = await apiJson<SmsSettings>("/api/admin/settings/sms", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setSettings(data);
      setForm(toForm(data));
      setSecret("");
      setClearSecret(false);
      setNotice({ tone: "success", text: "短信配置已保存" });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "保存短信配置失败",
      });
    } finally {
      setSaving(false);
    }
  }

  async function sendTest() {
    setTesting(true);
    setTestNotice(null);
    try {
      const result = await apiJson<SmsTestResult>("/api/admin/settings/sms/test", {
        method: "POST",
        body: JSON.stringify({ to: testTo.trim(), template: testTemplate }),
      });
      setTestNotice({ tone: "success", text: `测试短信已发送至 ${result.to}` });
    } catch (cause) {
      setTestNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "测试短信发送失败",
      });
    } finally {
      setTesting(false);
    }
  }

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">短信设置</h1>
          <p className="vh-page-subtitle">
            配置阿里云短信服务：登录验证、重置密码、会员开通与到期、退款通知。
          </p>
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
            正在加载短信配置…
          </div>
        </div>
      ) : null}

      {!form && !loading ? (
        <div className="vh-card">
          <div className="vh-alert is-danger">
            <span className="vh-alert-icon">
              <Icon name="alert" size={16} />
            </span>
            {notice?.text ?? "加载短信配置失败"}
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
                <h2 className="vh-card-title">阿里云短信</h2>
                <p className="vh-card-desc">AccessKey、签名与验证码模板。</p>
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
                <label className="vh-label" htmlFor="sms-access-key-id">
                  AccessKey ID <span className="vh-required">*</span>
                </label>
                <input
                  id="sms-access-key-id"
                  className="vh-input"
                  value={form.access_key_id}
                  onChange={(event) => patch("access_key_id", event.target.value)}
                  autoComplete="off"
                  disabled={saving}
                  required
                />
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="sms-endpoint">
                  服务地址
                </label>
                <input
                  id="sms-endpoint"
                  className="vh-input"
                  value={form.endpoint}
                  onChange={(event) => patch("endpoint", event.target.value)}
                  placeholder="dysmsapi.aliyuncs.com"
                  disabled={saving}
                />
              </div>

              <div className="vh-field is-wide">
                <label className="vh-label" htmlFor="sms-access-key-secret">
                  AccessKey Secret
                </label>
                <input
                  id="sms-access-key-secret"
                  className="vh-input"
                  type="password"
                  value={secret}
                  onChange={(event) => {
                    setSecret(event.target.value);
                    if (event.target.value) {
                      setClearSecret(false);
                    }
                    setNotice(null);
                  }}
                  placeholder={
                    settings?.secret_set ? "已配置，留空则保持不变" : "尚未配置 AccessKey Secret"
                  }
                  autoComplete="new-password"
                  disabled={saving || clearSecret}
                />
                <div className="vh-spread">
                  <span className="vh-hint">密钥使用 Fernet 加密保存，接口不会回显。</span>
                  {settings?.secret_set ? (
                    <label className="vh-check">
                      <input
                        type="checkbox"
                        checked={clearSecret}
                        onChange={(event) => {
                          setClearSecret(event.target.checked);
                          if (event.target.checked) {
                            setSecret("");
                          }
                          setNotice(null);
                        }}
                        disabled={saving}
                      />
                      清除已保存密钥
                    </label>
                  ) : null}
                </div>
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="sms-sign-name">
                  短信签名 <span className="vh-required">*</span>
                </label>
                <input
                  id="sms-sign-name"
                  className="vh-input"
                  value={form.sign_name}
                  onChange={(event) => patch("sign_name", event.target.value)}
                  placeholder="贵州云轻软网络科技"
                  disabled={saving}
                  required
                />
              </div>

              <div className="vh-field is-wide">
                <label className="vh-label">
                  业务模板 <span className="vh-required">*</span>
                </label>
                <span className="vh-hint">
                  按业务场景分别填写阿里云模板 CODE。留空表示该场景暂不发送，已开通的场景
                  （登录验证、重置密码、会员开通）建议都填上。
                </span>
                <div className="vh-template-list">
                  {settings?.templates.map((item) => (
                    <div className="vh-template-row" key={item.key}>
                      <div className="vh-template-meta">
                        <div className="vh-template-name">
                          {item.label}
                          {form.templates[item.key]?.trim() ? null : (
                            <span className="vh-template-off">未配置</span>
                          )}
                        </div>
                        <div className="vh-hint">{item.description}</div>
                        <div className="vh-hint vh-mono">
                          变量：{item.variables.map((name) => `\${${name}}`).join("  ")}
                        </div>
                      </div>
                      <input
                        className="vh-input vh-mono vh-template-input"
                        aria-label={`${item.label}模板 CODE`}
                        value={form.templates[item.key] ?? ""}
                        onChange={(event) => patchTemplate(item.key, event.target.value)}
                        placeholder={item.default_code}
                        disabled={saving}
                      />
                    </div>
                  ))}
                </div>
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
              <span className="vh-hint">最近更新：{formatDateTime(settings?.updated_at)}</span>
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
                <Icon name="phone" size={20} />
              </div>
              <div className="vh-kv">
                <div className="vh-kv-row">
                  <span className="vh-kv-label">服务状态</span>
                  <span className={`vh-pill ${settings?.enabled ? "is-success" : ""}`}>
                    <span className={`vh-status-dot ${settings?.enabled ? "" : "is-off"}`} />
                    {settings?.enabled ? "已启用" : "已停用"}
                  </span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">AccessKey Secret</span>
                  <span className="vh-kv-value">{settings?.secret_set ? "已配置" : "未配置"}</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">短信签名</span>
                  <span className="vh-kv-value">{settings?.sign_name ?? "—"}</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">已配置模板</span>
                  <span className="vh-kv-value">
                    {settings
                      ? `${settings.templates.filter((item) => item.code).length} / ${settings.templates.length}`
                      : "—"}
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
                  <h2 className="vh-card-title">发送测试短信</h2>
                  <p className="vh-card-desc">使用当前已保存的配置发送一条真实短信。</p>
                </div>
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="sms-test-template">
                  测试模板
                </label>
                <select
                  id="sms-test-template"
                  className="vh-input"
                  value={testTemplate}
                  onChange={(event) => {
                    setTestTemplate(event.target.value);
                    setTestNotice(null);
                  }}
                  disabled={testing}
                >
                  {(settings?.templates ?? []).map((item) => (
                    <option key={item.key} value={item.key}>
                      {item.label}
                      {item.code ? "" : "（未配置）"}
                    </option>
                  ))}
                </select>
                <span className="vh-hint">模板变量自动填样例值，用于核对文案。</span>
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="sms-test-to">
                  测试手机号
                </label>
                <input
                  id="sms-test-to"
                  className="vh-input"
                  inputMode="tel"
                  value={testTo}
                  onChange={(event) => {
                    setTestTo(event.target.value);
                    setTestNotice(null);
                  }}
                  placeholder="19288304637"
                  disabled={testing}
                />
                <span className="vh-hint">默认仅发送到内部测试号码。</span>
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
