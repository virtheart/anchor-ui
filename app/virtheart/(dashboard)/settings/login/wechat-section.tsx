"use client";

import { useState } from "react";

import { Icon } from "../../../components/icons";
import {
  apiJson,
  type WeChatSettings,
  type WeChatSettingsPayload,
} from "../../../lib/api";
import { formatDateTime } from "../../../lib/format";

type FormState = {
  enabled: boolean;
  app_id: string;
  universal_link: string;
};

type Notice = {
  tone: "success" | "danger";
  text: string;
};

export function WechatSection({
  settings,
  onSaved,
}: {
  settings: WeChatSettings;
  onSaved: (settings: WeChatSettings) => void;
}) {
  const [form, setForm] = useState<FormState>({
    enabled: settings.enabled,
    app_id: settings.app_id,
    universal_link: settings.universal_link,
  });
  const [secret, setSecret] = useState("");
  const [clearSecret, setClearSecret] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  function patch<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setNotice(null);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (clearSecret && secret) {
      setNotice({ tone: "danger", text: "不能同时设置新 AppSecret 和清除密钥" });
      return;
    }
    const universalLink = form.universal_link.trim();
    if (universalLink && !universalLink.startsWith("https://")) {
      setNotice({ tone: "danger", text: "Universal Link 必须是 https:// 开头的完整地址" });
      return;
    }
    const payload: WeChatSettingsPayload = {
      enabled: form.enabled,
      app_id: form.app_id.trim(),
      universal_link: universalLink,
      clear_app_secret: clearSecret || undefined,
      app_secret: !clearSecret && secret ? secret.trim() : undefined,
    };
    setSaving(true);
    setNotice(null);
    try {
      const data = await apiJson<WeChatSettings>("/api/admin/settings/wechat", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      onSaved(data);
      setNotice({ tone: "success", text: "微信登录配置已保存" });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "保存微信配置失败",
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
            <h2 className="vh-card-title">微信开放平台移动应用</h2>
            <p className="vh-card-desc">
              来自微信开放平台「管理中心 → 移动应用 → 应用详情」的 AppID 与 AppSecret。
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
            <label className="vh-label" htmlFor="wechat-app-id">
              AppID <span className="vh-required">*</span>
            </label>
            <input
              id="wechat-app-id"
              className="vh-input vh-mono"
              value={form.app_id}
              onChange={(event) => patch("app_id", event.target.value)}
              placeholder="wx1234567890abcdef"
              autoComplete="off"
              disabled={saving}
              required
            />
            <span className="vh-hint">
              移动应用的 AppID，同时用于 App 端 SDK 注册；iOS 打包时需把同一个值写进 URL Scheme。
            </span>
          </div>

          <div className="vh-field is-wide">
            <label className="vh-label" htmlFor="wechat-app-secret">
              AppSecret
            </label>
            <input
              id="wechat-app-secret"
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

          <div className="vh-field is-wide">
            <label className="vh-label" htmlFor="wechat-universal-link">
              Universal Link（iOS）
            </label>
            <input
              id="wechat-universal-link"
              className="vh-input vh-mono"
              value={form.universal_link}
              onChange={(event) => patch("universal_link", event.target.value)}
              placeholder="https://hostbox.virtheart.com/app/"
              autoComplete="off"
              disabled={saving}
            />
            <span className="vh-hint">
              iOS 端注册微信 SDK 必需，取值要与开放平台里填写的 Universal Link 完全一致；
              Android 不使用该项。
            </span>
          </div>
        </div>

        <div className="vh-alert is-accent" style={{ marginTop: 18 }}>
          <span className="vh-alert-icon">
            <Icon name="alert" size={16} />
          </span>
          开放平台里的「应用签名」必须与安装包一致（Android 取 keystore 的 MD5）。
          debug 包用的是本机调试签名，微信会直接返回 errCode -1。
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
                setForm({
                  enabled: settings.enabled,
                  app_id: settings.app_id,
                  universal_link: settings.universal_link,
                });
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
            <div className="vh-kv-row">
              <span className="vh-kv-label">Universal Link</span>
              <span className="vh-kv-value vh-mono">{settings.universal_link || "—"}</span>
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
              <span className="vh-kv-value">
                移动应用审核通过，填写包名 com.virtheart.hostbox 与应用签名
              </span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">2. 客户端</span>
              <span className="vh-kv-value">fluwx 注册 AppID 并唤起微信授权，拿到一次性 code</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">3. 服务端</span>
              <span className="vh-kv-value vh-mono">
                GET https://api.weixin.qq.com/sns/oauth2/access_token
              </span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">4. 结果</span>
              <span className="vh-kv-value">
                换取微信 openid / unionid，签发 HostBox 令牌或待绑定票据
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
