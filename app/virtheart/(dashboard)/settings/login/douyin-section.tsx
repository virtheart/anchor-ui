"use client";

import { useState } from "react";

import { Icon } from "../../../components/icons";
import {
  apiJson,
  type DouyinSettings,
  type DouyinSettingsPayload,
} from "../../../lib/api";
import { formatDateTime } from "../../../lib/format";

type FormState = {
  enabled: boolean;
  client_key: string;
};

type Notice = {
  tone: "success" | "danger";
  text: string;
};

export function DouyinSection({
  settings,
  onSaved,
}: {
  settings: DouyinSettings;
  onSaved: (settings: DouyinSettings) => void;
}) {
  const [form, setForm] = useState<FormState>({
    enabled: settings.enabled,
    client_key: settings.client_key,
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
      setNotice({ tone: "danger", text: "不能同时设置新 Client Secret 和清除密钥" });
      return;
    }
    const payload: DouyinSettingsPayload = {
      enabled: form.enabled,
      client_key: form.client_key.trim(),
      clear_client_secret: clearSecret || undefined,
      client_secret: !clearSecret && secret ? secret : undefined,
    };
    setSaving(true);
    setNotice(null);
    try {
      const data = await apiJson<DouyinSettings>("/api/admin/settings/douyin", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      onSaved(data);
      setNotice({ tone: "success", text: "抖音登录配置已保存" });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "保存抖音配置失败",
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
            <h2 className="vh-card-title">抖音开放平台应用</h2>
            <p className="vh-card-desc">
              来自抖音开放平台「控制台 → 移动应用 → 应用详情」的 Client Key 与 Client Secret。
            </p>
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
            <label className="vh-label" htmlFor="douyin-client-key">
              Client Key <span className="vh-required">*</span>
            </label>
            <input
              id="douyin-client-key"
              className="vh-input vh-mono"
              value={form.client_key}
              onChange={(event) => patch("client_key", event.target.value)}
              placeholder="awxxxxxxxxxxxxxxxx"
              autoComplete="off"
              disabled={saving}
              required
            />
            <span className="vh-hint">移动应用的 Client Key，同时用于 App 端 SDK 注册。</span>
          </div>

          <div className="vh-field is-wide">
            <label className="vh-label" htmlFor="douyin-client-secret">
              Client Secret
            </label>
            <input
              id="douyin-client-secret"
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
              placeholder={settings.secret_set ? "已配置，留空则保持不变" : "尚未配置 Client Secret"}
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

        <div className="vh-alert is-accent" style={{ marginTop: 18 }}>
          <span className="vh-alert-icon">
            <Icon name="alert" size={16} />
          </span>
          当前为测试应用：各能力调用上限 100 次/天，需在抖音控制台把测试账号加入白名单并授权
          trial.whitelist。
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
                setForm({ enabled: settings.enabled, client_key: settings.client_key });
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
              <span className="vh-kv-label">Client Key</span>
              <span className="vh-kv-value vh-mono">{settings.client_key || "—"}</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">Client Secret</span>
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
              <span className="vh-kv-value">抖音开放平台创建移动应用，配置包名与签名</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">2. 客户端</span>
              <span className="vh-kv-value">抖音 SDK 注册应用并授权，拿到一次性 code</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">3. 服务端</span>
              <span className="vh-kv-value vh-mono">
                POST https://open.douyin.com/oauth/access_token/
              </span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">4. 结果</span>
              <span className="vh-kv-value">换取抖音 open_id，签发 HostBox 令牌或待绑定票据</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
