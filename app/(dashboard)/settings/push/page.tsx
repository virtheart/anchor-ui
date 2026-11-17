"use client";

import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../../components/icons";
import {
  apiJson,
  type GetuiSettings,
  type GetuiSettingsPayload,
  type PushTestResult,
} from "../../../lib/api";
import { formatDateTime } from "../../../lib/format";

type FormState = {
  enabled: boolean;
  app_id: string;
  app_key: string;
  xiaomi_channel_id: string;
};

type Notice = { tone: "success" | "danger"; text: string };

function toForm(settings: GetuiSettings): FormState {
  return {
    enabled: settings.enabled,
    app_id: settings.app_id,
    app_key: settings.app_key,
    xiaomi_channel_id: settings.xiaomi_channel_id ?? "",
  };
}

export default function PushSettingsPage() {
  const [settings, setSettings] = useState<GetuiSettings | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [appSecret, setAppSecret] = useState("");
  const [masterSecret, setMasterSecret] = useState("");
  const [clearAppSecret, setClearAppSecret] = useState(false);
  const [clearMasterSecret, setClearMasterSecret] = useState(false);
  const [testCid, setTestCid] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [testNotice, setTestNotice] = useState<Notice | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await apiJson<GetuiSettings>("/api/admin/settings/getui");
      setSettings(data);
      setForm(toForm(data));
      setAppSecret("");
      setMasterSecret("");
      setClearAppSecret(false);
      setClearMasterSecret(false);
      setNotice(null);
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "加载个推配置失败",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiJson<GetuiSettings>("/api/admin/settings/getui")
      .then((data) => {
        if (cancelled) {
          return;
        }
        setSettings(data);
        setForm(toForm(data));
        setAppSecret("");
        setMasterSecret("");
        setClearAppSecret(false);
        setClearMasterSecret(false);
      })
      .catch((cause) => {
        if (!cancelled) {
          setNotice({
            tone: "danger",
            text: cause instanceof Error ? cause.message : "加载个推配置失败",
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

  function resetForm() {
    if (!settings) {
      return;
    }
    setForm(toForm(settings));
    setAppSecret("");
    setMasterSecret("");
    setClearAppSecret(false);
    setClearMasterSecret(false);
    setNotice(null);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) {
      return;
    }
    if (form.enabled && (!form.app_id.trim() || !form.app_key.trim())) {
      setNotice({ tone: "danger", text: "启用个推前需要填写 AppID 与 AppKey" });
      return;
    }
    if (clearAppSecret && appSecret) {
      setNotice({ tone: "danger", text: "不能同时设置新的 App Secret 和清除密钥" });
      return;
    }
    if (clearMasterSecret && masterSecret) {
      setNotice({ tone: "danger", text: "不能同时设置新的 Master Secret 和清除密钥" });
      return;
    }

    const payload: GetuiSettingsPayload = {
      enabled: form.enabled,
      app_id: form.app_id.trim(),
      app_key: form.app_key.trim(),
      xiaomi_channel_id: form.xiaomi_channel_id.trim() || null,
      clear_app_secret: clearAppSecret || undefined,
      clear_master_secret: clearMasterSecret || undefined,
      app_secret: !clearAppSecret && appSecret ? appSecret : undefined,
      master_secret: !clearMasterSecret && masterSecret ? masterSecret : undefined,
    };

    setSaving(true);
    setNotice(null);
    try {
      const data = await apiJson<GetuiSettings>("/api/admin/settings/getui", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setSettings(data);
      setForm(toForm(data));
      setAppSecret("");
      setMasterSecret("");
      setClearAppSecret(false);
      setClearMasterSecret(false);
      setNotice({ tone: "success", text: "个推配置已保存" });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "保存个推配置失败",
      });
    } finally {
      setSaving(false);
    }
  }

  async function sendTest() {
    if (!testCid.trim()) {
      setTestNotice({ tone: "danger", text: "请先填写设备 CID" });
      return;
    }
    setTesting(true);
    setTestNotice(null);
    try {
      const result = await apiJson<PushTestResult>("/api/admin/settings/getui/test", {
        method: "POST",
        body: JSON.stringify({ cid: testCid.trim() }),
      });
      setTestNotice({
        tone: result.failed > 0 ? "danger" : "success",
        text: `受理 ${result.accepted} 台，失败 ${result.failed} 台${result.message !== "ok" ? `：${result.message}` : ""}`,
      });
    } catch (cause) {
      setTestNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "测试推送失败",
      });
    } finally {
      setTesting(false);
    }
  }

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">推送设置</h1>
          <p className="vh-page-subtitle">配置个推（Getui）通道，离线与杀进程时也能收到系统通知。</p>
        </div>
        <div className="vh-actions">
          <button
            type="button"
            className="vh-btn vh-btn-secondary vh-btn-sm"
            onClick={() => {
              setLoading(true);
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
            正在加载个推配置…
          </div>
        </div>
      ) : null}

      {form ? (
        <div className="vh-grid-2">
          <form className="vh-card" onSubmit={save}>
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">个推凭证</h2>
                <p className="vh-card-desc">在个推开发者中心「应用配置」中获取。</p>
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
                <label className="vh-label" htmlFor="getui-app-id">
                  AppID <span className="vh-required">*</span>
                </label>
                <input
                  id="getui-app-id"
                  className="vh-input"
                  value={form.app_id}
                  onChange={(event) => patch("app_id", event.target.value)}
                  autoComplete="off"
                  disabled={saving}
                  required={form.enabled}
                />
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="getui-app-key">
                  AppKey <span className="vh-required">*</span>
                </label>
                <input
                  id="getui-app-key"
                  className="vh-input"
                  value={form.app_key}
                  onChange={(event) => patch("app_key", event.target.value)}
                  autoComplete="off"
                  disabled={saving}
                  required={form.enabled}
                />
              </div>

              <div className="vh-field is-wide">
                <label className="vh-label" htmlFor="getui-app-secret">
                  AppSecret
                </label>
                <input
                  id="getui-app-secret"
                  className="vh-input"
                  type="password"
                  value={appSecret}
                  onChange={(event) => {
                    setAppSecret(event.target.value);
                    if (event.target.value) {
                      setClearAppSecret(false);
                    }
                    setNotice(null);
                  }}
                  placeholder={
                    settings?.app_secret_set ? "已配置，留空则保持不变" : "尚未配置 AppSecret"
                  }
                  autoComplete="new-password"
                  disabled={saving || clearAppSecret}
                />
                <div className="vh-spread">
                  <span className="vh-hint">AppSecret 用于 iOS SDK 初始化，加密保存。</span>
                  {settings?.app_secret_set ? (
                    <label className="vh-check">
                      <input
                        type="checkbox"
                        checked={clearAppSecret}
                        onChange={(event) => {
                          setClearAppSecret(event.target.checked);
                          if (event.target.checked) {
                            setAppSecret("");
                          }
                          setNotice(null);
                        }}
                        disabled={saving}
                      />
                      清除已保存
                    </label>
                  ) : null}
                </div>
              </div>

              <div className="vh-field is-wide">
                <label className="vh-label" htmlFor="getui-master-secret">
                  MasterSecret
                </label>
                <input
                  id="getui-master-secret"
                  className="vh-input"
                  type="password"
                  value={masterSecret}
                  onChange={(event) => {
                    setMasterSecret(event.target.value);
                    if (event.target.value) {
                      setClearMasterSecret(false);
                    }
                    setNotice(null);
                  }}
                  placeholder={
                    settings?.master_secret_set
                      ? "已配置，留空则保持不变"
                      : "尚未配置 MasterSecret"
                  }
                  autoComplete="new-password"
                  disabled={saving || clearMasterSecret}
                />
                <div className="vh-spread">
                  <span className="vh-hint">服务端调用 REST API 鉴权使用，不会下发到客户端。</span>
                  {settings?.master_secret_set ? (
                    <label className="vh-check">
                      <input
                        type="checkbox"
                        checked={clearMasterSecret}
                        onChange={(event) => {
                          setClearMasterSecret(event.target.checked);
                          if (event.target.checked) {
                            setMasterSecret("");
                          }
                          setNotice(null);
                        }}
                        disabled={saving}
                      />
                      清除已保存
                    </label>
                  ) : null}
                </div>
              </div>

              <div className="vh-field is-wide">
                <label className="vh-label" htmlFor="getui-xm-channel">
                  小米厂商通道 ID
                </label>
                <input
                  id="getui-xm-channel"
                  className="vh-input"
                  value={form.xiaomi_channel_id}
                  onChange={(event) => patch("xiaomi_channel_id", event.target.value)}
                  placeholder="可选，MIUI 离线通知需要"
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
                  <p className="vh-card-desc">保存后的通道摘要。</p>
                </div>
                <span className={`vh-pill ${settings?.configured ? "is-success" : "is-danger"}`}>
                  <span className={`vh-status-dot ${settings?.configured ? "" : "is-off"}`} />
                  {settings?.configured ? "已就绪" : "未就绪"}
                </span>
              </div>
              <div className="vh-kv">
                <div className="vh-kv-row">
                  <span className="vh-kv-label">启用</span>
                  <span className="vh-kv-value">{settings?.enabled ? "是" : "否"}</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">AppSecret</span>
                  <span className="vh-kv-value">
                    {settings?.app_secret_set ? "已配置" : "未配置"}
                  </span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">MasterSecret</span>
                  <span className="vh-kv-value">
                    {settings?.master_secret_set ? "已配置" : "未配置"}
                  </span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">小米通道</span>
                  <span className="vh-kv-value">
                    {settings?.xiaomi_channel_id ? "已配置" : "未配置"}
                  </span>
                </div>
              </div>
            </section>

            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">发送测试推送</h2>
                  <p className="vh-card-desc">
                    CID 可在 App 日志或个推控制台的设备在线列表中查看。
                  </p>
                </div>
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="getui-test-cid">
                  设备 CID
                </label>
                <input
                  id="getui-test-cid"
                  className="vh-input"
                  value={testCid}
                  onChange={(event) => {
                    setTestCid(event.target.value);
                    setTestNotice(null);
                  }}
                  placeholder="例如 a1b2c3..."
                  autoComplete="off"
                  disabled={testing}
                />
              </div>
              {testNotice ? (
                <div
                  className={`vh-alert ${testNotice.tone === "danger" ? "is-danger" : "is-success"}`}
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
                <span className="vh-hint">测试推送 TTL 为 10 分钟。</span>
                <button
                  type="button"
                  className="vh-btn vh-btn-primary"
                  onClick={() => void sendTest()}
                  disabled={testing || !settings?.configured}
                >
                  {testing ? (
                    <>
                      <span className="vh-spinner is-light" />
                      发送中
                    </>
                  ) : (
                    <>
                      <Icon name="send" size={15} />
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
