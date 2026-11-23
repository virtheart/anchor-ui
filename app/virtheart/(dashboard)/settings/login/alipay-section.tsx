"use client";

import { useState } from "react";

import { Icon } from "../../../components/icons";
import {
  apiJson,
  type AlipaySettings,
  type AlipaySettingsPayload,
} from "../../../lib/api";
import { formatDateTime } from "../../../lib/format";

type FormState = {
  enabled: boolean;
  payment_enabled: boolean;
  sandbox: boolean;
  app_id: string;
  pid: string;
  alipay_public_key: string;
};

type Notice = {
  tone: "success" | "danger";
  text: string;
};

export function AlipaySection({
  settings,
  onSaved,
}: {
  settings: AlipaySettings;
  onSaved: (settings: AlipaySettings) => void;
}) {
  const [form, setForm] = useState<FormState>({
    enabled: settings.enabled,
    payment_enabled: settings.payment_enabled,
    sandbox: settings.sandbox,
    app_id: settings.app_id,
    pid: settings.pid,
    alipay_public_key: settings.alipay_public_key,
  });
  const [privateKey, setPrivateKey] = useState("");
  const [clearPrivateKey, setClearPrivateKey] = useState(false);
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
    if (clearPrivateKey && privateKey.trim()) {
      setNotice({ tone: "danger", text: "不能同时设置新应用私钥和清除私钥" });
      return;
    }
    if (!form.app_id.trim() || !form.pid.trim()) {
      setNotice({ tone: "danger", text: "请填写 App ID 与 PID" });
      return;
    }
    const payload: AlipaySettingsPayload = {
      enabled: form.enabled,
      payment_enabled: form.payment_enabled,
      sandbox: form.sandbox,
      app_id: form.app_id.trim(),
      pid: form.pid.trim(),
      alipay_public_key: form.alipay_public_key.trim(),
      clear_app_private_key: clearPrivateKey || undefined,
      app_private_key:
        !clearPrivateKey && privateKey.trim() ? privateKey.trim() : undefined,
    };
    setSaving(true);
    setNotice(null);
    try {
      const data = await apiJson<AlipaySettings>("/api/admin/settings/alipay", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      onSaved(data);
      setNotice({ tone: "success", text: "支付宝配置已保存" });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "保存支付宝配置失败",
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
            <h2 className="vh-card-title">支付宝应用凭证</h2>
            <p className="vh-card-desc">来自支付宝开放平台「控制台 → 应用详情 → 开发设置」。</p>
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
            <div className="vh-spread">
              <div>
                <span className="vh-label">沙箱环境</span>
                <span className="vh-hint">
                  开启后服务端改用支付宝沙箱网关，仅用于联调；正式登录请关闭。
                </span>
              </div>
              <label className="vh-switch">
                <input
                  type="checkbox"
                  checked={form.sandbox}
                  onChange={(event) => patch("sandbox", event.target.checked)}
                  disabled={saving}
                />
                <span className="vh-switch-track" />
                <span className="vh-switch-text">{form.sandbox ? "沙箱" : "生产"}</span>
              </label>
            </div>
          </div>

          <div className="vh-field is-wide">
            <div className="vh-spread">
              <div>
                <span className="vh-label">App 支付</span>
                <span className="vh-hint">
                  开启后 App 可创建 Pro 永久版 / AI 点数包订单并唤起支付宝付款。
                  登录开关与支付开关互相独立。
                </span>
              </div>
              <label className="vh-switch">
                <input
                  type="checkbox"
                  checked={form.payment_enabled}
                  onChange={(event) =>
                    patch("payment_enabled", event.target.checked)
                  }
                  disabled={saving}
                />
                <span className="vh-switch-track" />
                <span className="vh-switch-text">
                  {form.payment_enabled ? "已开启" : "已关闭"}
                </span>
              </label>
            </div>
          </div>

          <div className="vh-field">
            <label className="vh-label" htmlFor="alipay-app-id">
              App ID <span className="vh-required">*</span>
            </label>
            <input
              id="alipay-app-id"
              className="vh-input vh-mono"
              value={form.app_id}
              onChange={(event) => patch("app_id", event.target.value)}
              placeholder="2021000000000000"
              autoComplete="off"
              disabled={saving}
              required
            />
            <span className="vh-hint">开放平台应用的 APPID，通常以 2021 开头。</span>
          </div>

          <div className="vh-field">
            <label className="vh-label" htmlFor="alipay-pid">
              PID <span className="vh-required">*</span>
            </label>
            <input
              id="alipay-pid"
              className="vh-input vh-mono"
              value={form.pid}
              onChange={(event) => patch("pid", event.target.value)}
              placeholder="2088000000000000"
              autoComplete="off"
              disabled={saving}
              required
            />
            <span className="vh-hint">支付宝账号 PID，用于 authInfo 签名，以 2088 开头。</span>
          </div>

          <div className="vh-field is-wide">
            <label className="vh-label" htmlFor="alipay-private-key">
              应用私钥（RSA2）
            </label>
            <textarea
              id="alipay-private-key"
              className="vh-textarea"
              value={privateKey}
              onChange={(event) => {
                setPrivateKey(event.target.value);
                if (event.target.value) {
                  setClearPrivateKey(false);
                }
                setNotice(null);
              }}
              placeholder={
                settings.private_key_set
                  ? "已配置，留空则保持不变"
                  : "粘贴开放平台密钥工具生成的应用私钥，可带或不带 PEM 头"
              }
              autoComplete="off"
              spellCheck={false}
              disabled={saving || clearPrivateKey}
              rows={6}
            />
            <div className="vh-spread">
              <span className="vh-hint">私钥使用 Fernet 加密保存，接口不会回显。</span>
              {settings.private_key_set ? (
                <label className="vh-check">
                  <input
                    type="checkbox"
                    checked={clearPrivateKey}
                    onChange={(event) => {
                      setClearPrivateKey(event.target.checked);
                      if (event.target.checked) {
                        setPrivateKey("");
                      }
                      setNotice(null);
                    }}
                    disabled={saving}
                  />
                  清除已保存私钥
                </label>
              ) : null}
            </div>
          </div>

          <div className="vh-field is-wide">
            <label className="vh-label" htmlFor="alipay-public-key">
              支付宝公钥 <span className="vh-required">*</span>
            </label>
            <textarea
              id="alipay-public-key"
              className="vh-textarea"
              value={form.alipay_public_key}
              onChange={(event) => patch("alipay_public_key", event.target.value)}
              placeholder="粘贴开放平台「接口加签方式 → 支付宝公钥」，可带或不带 PEM 头"
              autoComplete="off"
              spellCheck={false}
              disabled={saving}
              required
              rows={6}
            />
            <span className="vh-hint">
              用于校验支付宝网关响应签名，不是应用公钥。可从开放平台直接复制。
            </span>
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
                setForm({
                  enabled: settings.enabled,
                  payment_enabled: settings.payment_enabled,
                  sandbox: settings.sandbox,
                  app_id: settings.app_id,
                  pid: settings.pid,
                  alipay_public_key: settings.alipay_public_key,
                });
                setPrivateKey("");
                setClearPrivateKey(false);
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
              <span className="vh-kv-label">支付可用性</span>
              <span
                className={`vh-pill ${settings.payment_configured ? "is-success" : ""}`}
              >
                <span
                  className={`vh-status-dot ${settings.payment_configured ? "" : "is-off"}`}
                />
                {settings.payment_configured ? "已开启" : "未开启"}
              </span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">运行环境</span>
              <span className="vh-kv-value">{settings.sandbox ? "沙箱" : "生产"}</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">App ID</span>
              <span className="vh-kv-value vh-mono">{settings.app_id || "—"}</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">PID</span>
              <span className="vh-kv-value vh-mono">{settings.pid || "—"}</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">应用私钥</span>
              <span className="vh-kv-value">{settings.private_key_set ? "已配置" : "未配置"}</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">支付宝公钥</span>
              <span className="vh-kv-value">
                {settings.alipay_public_key ? "已配置" : "未配置"}
              </span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">异步通知地址</span>
              <span className="vh-kv-value vh-mono">
                {settings.notify_url || "—"}
              </span>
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
                支付宝开放平台创建应用，签约「App 支付宝登录」与「App 支付」，并完成应用上线
              </span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">2. 密钥配置</span>
              <span className="vh-kv-value">
                密钥工具生成应用私钥与公钥，上传应用公钥后复制支付宝公钥
              </span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">3. 客户端</span>
              <span className="vh-kv-value">Tobias 使用 authInfo 唤起支付宝，拿到 auth_code</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">4. 服务端</span>
              <span className="vh-kv-value vh-mono">POST /api/auth/oauth/alipay/login</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">5. 结果</span>
              <span className="vh-kv-value">换取支付宝 open_id / user_id，签发 HostBox 访问令牌</span>
            </div>
            <div className="vh-kv-row">
              <span className="vh-kv-label">6. 支付回调</span>
              <span className="vh-kv-value vh-mono">
                POST /api/payments/alipay/notify（公网 HTTPS，验签后发放权益）
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
