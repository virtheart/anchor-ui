"use client";

import { useState } from "react";

import { Icon } from "../../../components/icons";
import {
  apiJson,
  type AuthSettings,
  type AuthSettingsPayload,
} from "../../../lib/api";
import { formatDateTime } from "../../../lib/format";

type Notice = {
  tone: "success" | "danger";
  text: string;
};

function toForm(settings: AuthSettings): AuthSettingsPayload {
  return {
    sms_login_enabled: settings.sms_login_enabled,
    sms_reset_enabled: settings.sms_reset_enabled,
    password_min_length: settings.password_min_length,
    password_max_length: settings.password_max_length,
    password_require_letter: settings.password_require_letter,
    password_require_digit: settings.password_require_digit,
    password_require_symbol: settings.password_require_symbol,
  };
}

export function AuthPolicySection({
  settings,
  onSaved,
}: {
  settings: AuthSettings;
  onSaved: (settings: AuthSettings) => void;
}) {
  const [form, setForm] = useState<AuthSettingsPayload>(toForm(settings));
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  function patch<K extends keyof AuthSettingsPayload>(key: K, value: AuthSettingsPayload[K]) {
    setForm((current) => (current ? { ...current, [key]: value } : current));
    setNotice(null);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) {
      return;
    }
    if (
      form.password_min_length < 8 ||
      form.password_min_length > 24 ||
      form.password_max_length < 8 ||
      form.password_max_length > 24 ||
      form.password_min_length > form.password_max_length
    ) {
      setNotice({
        tone: "danger",
        text: "密码长度需在 8–24 之间，且最小长度不能大于最大长度",
      });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const data = await apiJson<AuthSettings>("/api/admin/settings/auth", {
        method: "PUT",
        body: JSON.stringify(form),
      });
      onSaved(data);
      setNotice({ tone: "success", text: "登录策略已保存" });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "保存登录策略失败",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="vh-card" onSubmit={save}>
      <div className="vh-card-header">
        <div>
          <h2 className="vh-card-title">验证方式与密码策略</h2>
          <p className="vh-card-desc">
            App 的验证码登录、找回密码与设置密码都受这里的开关和长度约束。
          </p>
        </div>
        <Icon name="key" size={20} />
      </div>

      <div className="vh-form-grid">
        <div className="vh-field is-wide">
          <div className="vh-spread">
            <div>
              <span className="vh-label">短信验证码登录</span>
              <span className="vh-hint">关闭后，手机号+验证码不能登录；邮箱验证码不受影响。</span>
            </div>
            <label className="vh-switch">
              <input
                type="checkbox"
                checked={form.sms_login_enabled}
                onChange={(event) => patch("sms_login_enabled", event.target.checked)}
                disabled={saving}
              />
              <span className="vh-switch-track" />
              <span className="vh-switch-text">
                {form.sms_login_enabled ? "已启用" : "已停用"}
              </span>
            </label>
          </div>
        </div>

        <div className="vh-field is-wide">
          <div className="vh-spread">
            <div>
              <span className="vh-label">短信验证码修改</span>
              <span className="vh-hint">关闭后，找回密码等敏感操作只能使用邮箱验证码。</span>
            </div>
            <label className="vh-switch">
              <input
                type="checkbox"
                checked={form.sms_reset_enabled}
                onChange={(event) => patch("sms_reset_enabled", event.target.checked)}
                disabled={saving}
              />
              <span className="vh-switch-track" />
              <span className="vh-switch-text">
                {form.sms_reset_enabled ? "已启用" : "已停用"}
              </span>
            </label>
          </div>
        </div>

        <div className="vh-field">
          <label className="vh-label" htmlFor="login-password-min">
            密码最小长度
          </label>
          <input
            id="login-password-min"
            className="vh-input"
            type="number"
            min={8}
            max={24}
            value={form.password_min_length}
            onChange={(event) => patch("password_min_length", Number(event.target.value))}
            disabled={saving}
          />
          <span className="vh-hint">最低 8 位，默认 12 位。</span>
        </div>

        <div className="vh-field">
          <label className="vh-label" htmlFor="login-password-max">
            密码最大长度
          </label>
          <input
            id="login-password-max"
            className="vh-input"
            type="number"
            min={8}
            max={24}
            value={form.password_max_length}
            onChange={(event) => patch("password_max_length", Number(event.target.value))}
            disabled={saving}
          />
          <span className="vh-hint">最高 24 位，且不能小于最小长度。</span>
        </div>

        <div className="vh-field is-wide">
          <span className="vh-label">密码必须包含</span>
          <div className="vh-actions" style={{ gap: 18, flexWrap: "wrap" }}>
            <label className="vh-check">
              <input
                type="checkbox"
                checked={form.password_require_letter}
                onChange={(event) => patch("password_require_letter", event.target.checked)}
                disabled={saving}
              />
              字母
            </label>
            <label className="vh-check">
              <input
                type="checkbox"
                checked={form.password_require_digit}
                onChange={(event) => patch("password_require_digit", event.target.checked)}
                disabled={saving}
              />
              数字
            </label>
            <label className="vh-check">
              <input
                type="checkbox"
                checked={form.password_require_symbol}
                onChange={(event) => patch("password_require_symbol", event.target.checked)}
                disabled={saving}
              />
              符号
            </label>
          </div>
          <span className="vh-hint">默认要求字母+数字；勾选符号后，密码还必须包含符号。</span>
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
              setForm(toForm(settings));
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
              "保存策略"
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
