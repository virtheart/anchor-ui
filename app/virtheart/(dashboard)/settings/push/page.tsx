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
  xiaomi_collaboration_channel_id: string;
  oppo_channel_id: string;
  oppo_category: string;
  oppo_notify_level: 1 | 2 | 16;
  vivo_category: string;
};

type TestKind = "task_reminder" | "comment_added";

type Notice = { tone: "success" | "danger"; text: string };

function toForm(settings: GetuiSettings): FormState {
  return {
    enabled: settings.enabled,
    app_id: settings.app_id,
    app_key: settings.app_key,
    xiaomi_channel_id: settings.xiaomi_channel_id ?? "",
    xiaomi_collaboration_channel_id: settings.xiaomi_collaboration_channel_id ?? "",
    oppo_channel_id: settings.oppo_channel_id ?? "",
    oppo_category: settings.oppo_category ?? "",
    oppo_notify_level: settings.oppo_notify_level,
    vivo_category: settings.vivo_category ?? "",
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
  const [testKind, setTestKind] = useState<TestKind>("task_reminder");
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
      setNotice({
        tone: "danger",
        text: "不能同时设置新的 App Secret 和清除密钥",
      });
      return;
    }
    if (clearMasterSecret && masterSecret) {
      setNotice({
        tone: "danger",
        text: "不能同时设置新的 Master Secret 和清除密钥",
      });
      return;
    }

    const payload: GetuiSettingsPayload = {
      enabled: form.enabled,
      app_id: form.app_id.trim(),
      app_key: form.app_key.trim(),
      xiaomi_channel_id: form.xiaomi_channel_id.trim() || null,
      xiaomi_collaboration_channel_id: form.xiaomi_collaboration_channel_id.trim() || null,
      oppo_channel_id: form.oppo_channel_id.trim() || null,
      oppo_category: form.oppo_category.trim() || null,
      oppo_notify_level: form.oppo_notify_level,
      vivo_category: form.vivo_category.trim() || null,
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
        body: JSON.stringify({ cid: testCid.trim(), kind: testKind }),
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
          <p className="vh-page-subtitle">
            分开管理个推主凭证与 Android 厂商通道，保存后统一生效。
          </p>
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

      <div className="vh-alert is-page">
        <span className="vh-alert-icon">
          <Icon name="shield" size={16} />
        </span>
        后台保存个推凭证和通知渠道 ID；小米、OPPO、vivo 的厂商凭证仍需配置在 Android
        构建环境，两部分缺一不可。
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
        <>
          <form className="vh-push-form" onSubmit={save}>
            <section className="vh-card vh-push-base-card">
              <div className="vh-card-header">
                <div className="vh-push-card-heading">
                  <span className="vh-push-step">01</span>
                  <div>
                    <h2 className="vh-card-title">个推基础配置</h2>
                    <p className="vh-card-desc">
                      在个推开发者中心「应用配置」中获取，用于服务端鉴权与推送总开关。
                    </p>
                  </div>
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
                    <span className="vh-hint">
                      服务端调用 REST API 鉴权使用，不会下发到客户端。
                    </span>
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
              </div>
            </section>

            <div className="vh-push-section-heading">
              <div className="vh-push-section-title">
                <span className="vh-push-step">02</span>
                <div>
                  <h2 className="vh-card-title">Android 厂商通道</h2>
                  <p className="vh-card-desc">
                    按设备品牌补充渠道参数；这里不填写厂商 AppKey / AppSecret。
                  </p>
                </div>
              </div>
              <span className="vh-pill">个推统一转发</span>
            </div>

            <div className="vh-push-vendors">
              <section className="vh-card vh-push-vendor-card">
                <div className="vh-card-header">
                  <div className="vh-push-card-heading">
                    <span className="vh-vendor-mark">XM</span>
                    <div>
                      <h3 className="vh-card-title">小米</h3>
                      <p className="vh-card-desc">系统通知渠道</p>
                    </div>
                  </div>
                  <span
                    className={`vh-pill ${
                      settings?.xiaomi_channel_id && settings?.xiaomi_collaboration_channel_id
                        ? "is-success"
                        : ""
                    }`}
                  >
                    {settings?.xiaomi_channel_id && settings?.xiaomi_collaboration_channel_id
                      ? "已配置"
                      : "待完善"}
                  </span>
                </div>
                <div className="vh-stack">
                  <div className="vh-field">
                    <label className="vh-label" htmlFor="getui-xm-channel">
                      默认渠道 ID
                    </label>
                    <input
                      id="getui-xm-channel"
                      className="vh-input"
                      value={form.xiaomi_channel_id}
                      onChange={(event) => patch("xiaomi_channel_id", event.target.value)}
                      placeholder="167666"
                      disabled={saving}
                    />
                    <span className="vh-hint">任务、日程、习惯提醒及默认通知。</span>
                  </div>
                  <div className="vh-field">
                    <label className="vh-label" htmlFor="getui-xm-collaboration-channel">
                      协作渠道 ID
                    </label>
                    <input
                      id="getui-xm-collaboration-channel"
                      className="vh-input"
                      value={form.xiaomi_collaboration_channel_id}
                      onChange={(event) =>
                        patch("xiaomi_collaboration_channel_id", event.target.value)
                      }
                      placeholder="167667"
                      disabled={saving}
                    />
                    <span className="vh-hint">指派、评论、项目邀请与成员变更。</span>
                  </div>
                  <p className="vh-hint vh-vendor-note">
                    小米应用 AppID / AppKey 在 Android 构建环境配置，并供推送与账号登录共用。
                  </p>
                </div>
              </section>

              <section className="vh-card vh-push-vendor-card">
                <div className="vh-card-header">
                  <div className="vh-push-card-heading">
                    <span className="vh-vendor-mark">OP</span>
                    <div>
                      <h3 className="vh-card-title">OPPO</h3>
                      <p className="vh-card-desc">系统通知渠道</p>
                    </div>
                  </div>
                  <span
                    className={`vh-pill ${
                      settings?.oppo_channel_id && settings?.oppo_category ? "is-success" : ""
                    }`}
                  >
                    {settings?.oppo_channel_id && settings?.oppo_category ? "已配置" : "待完善"}
                  </span>
                </div>
                <div className="vh-stack">
                  <div className="vh-field">
                    <label className="vh-label" htmlFor="getui-oppo-channel">
                      渠道 ID
                    </label>
                    <input
                      id="getui-oppo-channel"
                      className="vh-input"
                      value={form.oppo_channel_id}
                      onChange={(event) => patch("oppo_channel_id", event.target.value)}
                      placeholder="OPPO 后台登记的通知渠道 ID"
                      disabled={saving}
                    />
                  </div>
                  <div className="vh-field">
                    <label className="vh-label" htmlFor="getui-oppo-category">
                      消息分类
                    </label>
                    <input
                      id="getui-oppo-category"
                      className="vh-input"
                      value={form.oppo_category}
                      onChange={(event) => patch("oppo_category", event.target.value)}
                      placeholder="IM"
                      disabled={saving}
                    />
                    <span className="vh-hint">群发使用 IM；TODO 等通讯与服务分类仅支持单推。</span>
                  </div>
                  <div className="vh-field">
                    <label className="vh-label" htmlFor="getui-oppo-notify-level">
                      通知等级
                    </label>
                    <select
                      id="getui-oppo-notify-level"
                      className="vh-input"
                      value={form.oppo_notify_level}
                      onChange={(event) =>
                        patch(
                          "oppo_notify_level",
                          Number(event.target.value) as FormState["oppo_notify_level"]
                        )
                      }
                      disabled={saving}
                    >
                      <option value={1}>1：仅通知栏</option>
                      <option value={2}>2：通知栏 + 锁屏</option>
                      <option value={16}>16：通知栏 + 锁屏 + 横幅 + 铃声震动</option>
                    </select>
                    <span className="vh-hint">2 和 16 需要厂商通讯与服务权限。</span>
                  </div>
                  <p className="vh-hint vh-vendor-note">
                    OPPO AppKey / AppSecret 在 Android 构建环境配置；当前 SDK 不需要 AppID。
                  </p>
                </div>
              </section>

              <section className="vh-card vh-push-vendor-card">
                <div className="vh-card-header">
                  <div className="vh-push-card-heading">
                    <span className="vh-vendor-mark">VV</span>
                    <div>
                      <h3 className="vh-card-title">vivo</h3>
                      <p className="vh-card-desc">系统通知分类</p>
                    </div>
                  </div>
                  <span className={`vh-pill ${settings?.vivo_category ? "is-success" : ""}`}>
                    {settings?.vivo_category ? "已配置" : "待完善"}
                  </span>
                </div>
                <div className="vh-stack">
                  <div className="vh-field">
                    <label className="vh-label" htmlFor="getui-vivo-category">
                      消息分类
                    </label>
                    <input
                      id="getui-vivo-category"
                      className="vh-input"
                      value={form.vivo_category}
                      onChange={(event) => patch("vivo_category", event.target.value)}
                      placeholder="IM"
                      disabled={saving}
                    />
                    <span className="vh-hint">填写厂商二级分类大写值，例如 IM、TODO。</span>
                  </div>
                  <p className="vh-hint vh-vendor-note">
                    vivo AppID / AppKey 在 Android 构建环境配置，分类需与厂商后台一致。
                  </p>
                </div>
              </section>
            </div>

            {notice ? (
              <div
                className={`vh-alert ${notice.tone === "danger" ? "is-danger" : "is-success"}`}
                role="status"
              >
                <span className="vh-alert-icon">
                  <Icon name={notice.tone === "danger" ? "alert" : "check"} size={16} />
                </span>
                {notice.text}
              </div>
            ) : null}

            <section className="vh-card vh-push-save-card">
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
            </section>
          </form>

          <div className="vh-grid-2 vh-push-secondary">
            <div className="vh-stack-lg">
              <section className="vh-card">
                <div className="vh-card-header">
                  <div>
                    <h2 className="vh-card-title">当前状态</h2>
                    <p className="vh-card-desc">仅展示上次保存成功的配置。</p>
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
                    <span className="vh-kv-label">小米默认渠道</span>
                    <span className="vh-kv-value">{settings?.xiaomi_channel_id || "未配置"}</span>
                  </div>
                  <div className="vh-kv-row">
                    <span className="vh-kv-label">小米协作渠道</span>
                    <span className="vh-kv-value">
                      {settings?.xiaomi_collaboration_channel_id || "未配置"}
                    </span>
                  </div>
                  <div className="vh-kv-row">
                    <span className="vh-kv-label">OPPO 渠道</span>
                    <span className="vh-kv-value">{settings?.oppo_channel_id || "未配置"}</span>
                  </div>
                  <div className="vh-kv-row">
                    <span className="vh-kv-label">OPPO 分类 / 等级</span>
                    <span className="vh-kv-value">
                      {settings?.oppo_category || "未分类"} / {settings?.oppo_notify_level}
                    </span>
                  </div>
                  <div className="vh-kv-row">
                    <span className="vh-kv-label">vivo 分类</span>
                    <span className="vh-kv-value">{settings?.vivo_category || "未配置"}</span>
                  </div>
                </div>
              </section>

              <section className="vh-card">
                <div className="vh-card-header">
                  <div className="vh-push-card-heading">
                    <span className="vh-push-step">03</span>
                    <div>
                      <h2 className="vh-card-title">发送测试推送</h2>
                      <p className="vh-card-desc">
                        使用已保存配置发送；CID 可在 App 日志或个推控制台查看。
                      </p>
                    </div>
                  </div>
                  <span className="vh-pill is-accent">诊断</span>
                </div>
                <div className="vh-field">
                  <label className="vh-label" htmlFor="getui-test-kind">
                    测试消息类型
                  </label>
                  <select
                    id="getui-test-kind"
                    className="vh-input"
                    value={testKind}
                    onChange={(event) => {
                      setTestKind(event.target.value as TestKind);
                      setTestNotice(null);
                    }}
                    disabled={testing}
                  >
                    <option value="task_reminder">任务与日程提醒</option>
                    <option value="comment_added">协作任务动态</option>
                  </select>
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
        </>
      ) : null}
    </>
  );
}
