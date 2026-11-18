"use client";

import { useState } from "react";

import { Icon } from "../../../components/icons";
import {
  apiJson,
  type OAuthSettings,
  type OAuthSettingsPayload,
} from "../../../lib/api";
import { formatDateTime } from "../../../lib/format";

type FormState = {
  enabled: boolean;
  app_id: string;
};

type Notice = {
  tone: "success" | "danger";
  text: string;
};

export function XiaomiSection({
  settings,
  onSaved,
}: {
  settings: OAuthSettings;
  onSaved: (settings: OAuthSettings) => void;
}) {
  const [form, setForm] = useState<FormState>({
    enabled: settings.enabled,
    app_id: settings.app_id,
  });
  const [secret, setSecret] = useState("");
  const [clearSecret, setClearSecret] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  function patch<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => (current ? { ...current, [key]: value } : current));
    setNotice(null);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) {
      return;
    }
    if (clearSecret && secret) {
      setNotice({ tone: "danger", text: "不能同时设置新 AppSecret 和清除密钥" });
      return;
    }
    const payload: OAuthSettingsPayload = {
      enabled: form.enabled,
      app_id: form.app_id.trim(),
      clear_app_secret: clearSecret || undefined,
      app_secret: !clearSecret && secret ? secret : undefined,
    };
    setSaving(true);
    setNotice(null);
    try {
      const data = await apiJson<OAuthSettings>("/api/admin/settings/oauth", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      onSaved(data);
      setNotice({ tone: "success", text: "小米登录配置已保存" });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "保存小米登录配置失败",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="vh-grid-2">
      <form className="vh-card" onSubmit={save}>
        <div className="vh-card-header">
          <div>
            <h2 className="vh-card-title">小米账号一键登录</h2>
            <p className="vh-card-desc">小米开放平台「开放服务 → 一键登录」的应用凭证。</p>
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
          <div className="vh-field is-wide">
            <label className="vh-label" htmlFor="oauth-xiaomi-app-id">
              AppID <span className="vh-required">*</span>
            </label>
            <input
              id="oauth-xiaomi-app-id"
              className="vh-input vh-mono"
              value={form.app_id}
              onChange={(event) => patch("app_id", event.target.value)}
              placeholder="2882303761520613594"
              autoComplete="off"
              disabled={saving}
              required
            />
            <span className="vh-hint">即小米开放平台应用详情中的 AppID，用于服务端换取用户信息。</span>
          </div>

          <div className="vh-field is-wide">
            <label className="vh-label" htmlFor="oauth-xiaomi-app-secret">
              AppSecret
            </label>
            <input
              id="oauth-xiaomi-app-secret"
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
              placeholder={settings.secret_set ? "已配置，留空则保持不变" : "尚未配置 AppSecret"}
              autoComplete="new-password"
              disabled={saving || clearSecret}
            />
            <div className="vh-spread">
              <span className="vh-hint">密钥使用 Fernet 加密保存，接口不会回显。</span>
              {settings.secret_set ? (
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
          <span className="vh-hint">最近更新：{formatDateTime(settings.updated_at)}</span>
          <div className="vh-actions">
            <button
              type="button"
              className="vh-btn vh-btn-secondary"
              onClick={() => {
                setForm({ enabled: settings.enabled, app_id: settings.app_id });
                setSecret("");
                setClearSecret(false);
                setNotice(null);
              }}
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
            <Icon name="key" size={20} />
          </div>
          <div className="vh-kv">
            <div className="vh-kv-row">
              <span className="vh-kv-label">服务状态</span>
              <span className={`vh-pill ${settings.enabled ? "is-success" : ""}`}>
                <span className={`vh-status-dot ${settings.enabled ? "" : "is-off"}`} />
                {settings.enabled ? "已启用" : "已停用"}
              </span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">登录可用性</span>
              <span className={`vh-pill ${settings.configured ? "is-success" : ""}`}>
                <span className={`vh-status-dot ${settings.configured ? "" : "is-off"}`} />
                {settings.configured ? "配置完整" : "配置不完整"}
              </span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">AppID</span>
              <span className="vh-kv-value vh-mono">{settings.app_id || "—"}</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">AppSecret</span>
              <span className="vh-kv-value">{settings.secret_set ? "已配置" : "未配置"}</span>
            </div>
          </div>
        </section>

        <section className="vh-card">
          <div className="vh-card-header">
            <div>
              <h2 className="vh-card-title">接入说明</h2>
              <p className="vh-card-desc">客户端与服务端的分工。</p>
            </div>
          </div>
          <div className="vh-kv">
            <div className="vh-kv-row">
              <span className="vh-kv-label">1. 平台开通</span>
              <span className="vh-kv-value">小米开放平台申请一键登录并通过审核、签署协议</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">2. 客户端</span>
              <span className="vh-kv-value">集成小米一键登录 SDK，授权后获取一次性 code</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">3. 服务端</span>
              <span className="vh-kv-value vh-mono">POST /api/auth/oauth/xiaomi/one-click</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">4. 结果</span>
              <span className="vh-kv-value">换取 HostBox 访问令牌与刷新令牌，绑定手机号</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
