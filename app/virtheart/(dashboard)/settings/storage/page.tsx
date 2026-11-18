"use client";

import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../../components/icons";
import {
  apiJson,
  type StorageSettings,
  type StorageSettingsPayload,
  type StorageTestResult,
} from "../../../lib/api";
import { formatDateTime } from "../../../lib/format";

type FormState = {
  enabled: boolean;
  endpoint: string;
  bucket: string;
  region: string;
  access_key: string;
  force_path_style: boolean;
  key_prefix: string;
  signed_url_ttl_seconds: string;
  upload_max_mb: string;
  avatar_max_mb: string;
};

type Notice = {
  tone: "success" | "danger";
  text: string;
};

function toForm(settings: StorageSettings): FormState {
  return {
    enabled: settings.enabled,
    endpoint: settings.endpoint,
    bucket: settings.bucket,
    region: settings.region,
    access_key: settings.access_key,
    force_path_style: settings.force_path_style,
    key_prefix: settings.key_prefix,
    signed_url_ttl_seconds: String(settings.signed_url_ttl_seconds),
    upload_max_mb: String(settings.upload_max_mb),
    avatar_max_mb: String(settings.avatar_max_mb),
  };
}

function secretSourceLabel(source: StorageSettings["secret_source"]): string {
  if (source === "database") return "后台配置";
  if (source === "environment") return "环境变量";
  return "未配置";
}

export default function StorageSettingsPage() {
  const [settings, setSettings] = useState<StorageSettings | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [secretKey, setSecretKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [testResult, setTestResult] = useState<StorageTestResult | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setNotice(null);
    try {
      const data = await apiJson<StorageSettings>("/api/admin/settings/storage");
      setSettings(data);
      setForm(toForm(data));
      setSecretKey("");
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "加载对象存储配置失败",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiJson<StorageSettings>("/api/admin/settings/storage")
      .then((data) => {
        if (cancelled) return;
        setSettings(data);
        setForm(toForm(data));
        setSecretKey("");
        setNotice(null);
      })
      .catch((cause) => {
        if (!cancelled) {
          setNotice({
            tone: "danger",
            text: cause instanceof Error ? cause.message : "加载对象存储配置失败",
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function patch<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => (current ? { ...current, [key]: value } : current));
    setNotice(null);
    setTestResult(null);
  }

  function resetForm() {
    if (!settings) return;
    setForm(toForm(settings));
    setSecretKey("");
    setNotice(null);
    setTestResult(null);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;

    const ttl = Number(form.signed_url_ttl_seconds);
    if (!Number.isInteger(ttl) || ttl < 60 || ttl > 86400) {
      setNotice({ tone: "danger", text: "签名有效期需为 60 到 86400 秒" });
      return;
    }
    const uploadMax = Number(form.upload_max_mb);
    const avatarMax = Number(form.avatar_max_mb);
    if (!Number.isInteger(uploadMax) || uploadMax < 1 || uploadMax > 200) {
      setNotice({ tone: "danger", text: "附件大小上限需为 1 到 200 MB" });
      return;
    }
    if (!Number.isInteger(avatarMax) || avatarMax < 1 || avatarMax > 50) {
      setNotice({ tone: "danger", text: "头像大小上限需为 1 到 50 MB" });
      return;
    }
    if (avatarMax > uploadMax) {
      setNotice({ tone: "danger", text: "头像大小上限不能超过附件大小上限" });
      return;
    }

    const payload: StorageSettingsPayload = {
      enabled: form.enabled,
      endpoint: form.endpoint.trim(),
      bucket: form.bucket.trim(),
      region: form.region.trim(),
      access_key: form.access_key.trim(),
      secret_key: secretKey.trim() || undefined,
      force_path_style: form.force_path_style,
      key_prefix: form.key_prefix.trim(),
      signed_url_ttl_seconds: ttl,
      upload_max_mb: uploadMax,
      avatar_max_mb: avatarMax,
    };

    setSaving(true);
    setNotice(null);
    try {
      const data = await apiJson<StorageSettings>("/api/admin/settings/storage", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setSettings(data);
      setForm(toForm(data));
      setSecretKey("");
      setTestResult(null);
      setNotice({ tone: "success", text: "对象存储配置已保存" });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "保存对象存储配置失败",
      });
    } finally {
      setSaving(false);
    }
  }

  async function runTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await apiJson<StorageTestResult>("/api/admin/settings/storage/test", {
        method: "POST",
        body: JSON.stringify({}),
      });
      setTestResult(result);
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "对象存储测试失败",
      });
    } finally {
      setTesting(false);
    }
  }

  const secretConfigured = settings?.secret_set ?? false;
  const secretHint = secretConfigured
    ? `已配置（${secretSourceLabel(settings?.secret_source ?? "none")}），留空则保持不变`
    : "尚未配置 Secret Key";

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">对象存储</h1>
          <p className="vh-page-subtitle">
            私有桶对象存储配置；头像通过短时签名地址访问，不生成永久公开链接。
          </p>
        </div>
        <div className="vh-actions">
          <button
            type="button"
            className="vh-btn vh-btn-secondary vh-btn-sm"
            onClick={() => void load()}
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
            正在加载对象存储配置…
          </div>
        </div>
      ) : null}

      {!form && !loading ? (
        <div className="vh-card">
          <div className="vh-alert is-danger">
            <span className="vh-alert-icon">
              <Icon name="alert" size={16} />
            </span>
            {notice?.text ?? "加载对象存储配置失败"}
          </div>
          <div style={{ marginTop: 16 }}>
            <button type="button" className="vh-btn vh-btn-primary" onClick={() => void load()}>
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
                <h2 className="vh-card-title">S3 兼容对象存储</h2>
                <p className="vh-card-desc">
                  仅支持私有桶；上传、下载与头像签名都由后端完成。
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
                <label className="vh-label" htmlFor="storage-endpoint">
                  Endpoint <span className="vh-required">*</span>
                </label>
                <input
                  id="storage-endpoint"
                  className="vh-input"
                  value={form.endpoint}
                  onChange={(event) => patch("endpoint", event.target.value)}
                  placeholder="https://objectstorageapi.example.com"
                  disabled={saving}
                  required
                />
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="storage-bucket">
                  存储桶 <span className="vh-required">*</span>
                </label>
                <input
                  id="storage-bucket"
                  className="vh-input"
                  value={form.bucket}
                  onChange={(event) => patch("bucket", event.target.value)}
                  placeholder="anchor-prod"
                  disabled={saving}
                  required
                />
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="storage-region">
                  Region
                </label>
                <input
                  id="storage-region"
                  className="vh-input"
                  value={form.region}
                  onChange={(event) => patch("region", event.target.value)}
                  placeholder="us-east-1"
                  disabled={saving}
                  required
                />
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="storage-access-key">
                  Access Key <span className="vh-required">*</span>
                </label>
                <input
                  id="storage-access-key"
                  className="vh-input"
                  value={form.access_key}
                  onChange={(event) => patch("access_key", event.target.value)}
                  autoComplete="off"
                  disabled={saving}
                  required
                />
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="storage-secret-key">
                  Secret Key
                </label>
                <input
                  id="storage-secret-key"
                  className="vh-input"
                  type="password"
                  value={secretKey}
                  onChange={(event) => {
                    setSecretKey(event.target.value);
                    setNotice(null);
                  }}
                  placeholder={secretHint}
                  autoComplete="new-password"
                  disabled={saving}
                />
                <span className="vh-hint">密钥加密保存，接口不会回显。</span>
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="storage-prefix">
                  对象路径前缀
                </label>
                <input
                  id="storage-prefix"
                  className="vh-input"
                  value={form.key_prefix}
                  onChange={(event) => patch("key_prefix", event.target.value)}
                  placeholder="anchor"
                  disabled={saving}
                />
                <span className="vh-hint">用于和其他业务共用桶时隔离文件。</span>
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="storage-ttl">
                  头像签名有效期（秒）
                </label>
                <input
                  id="storage-ttl"
                  className="vh-input"
                  type="number"
                  inputMode="numeric"
                  min={60}
                  max={86400}
                  value={form.signed_url_ttl_seconds}
                  onChange={(event) => patch("signed_url_ttl_seconds", event.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="storage-upload-max">
                  附件大小上限（MB）
                </label>
                <input
                  id="storage-upload-max"
                  className="vh-input"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={200}
                  value={form.upload_max_mb}
                  onChange={(event) => patch("upload_max_mb", event.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="storage-avatar-max">
                  头像大小上限（MB）
                </label>
                <input
                  id="storage-avatar-max"
                  className="vh-input"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={50}
                  value={form.avatar_max_mb}
                  onChange={(event) => patch("avatar_max_mb", event.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="vh-field is-wide">
                <label className="vh-check">
                  <input
                    type="checkbox"
                    checked={form.force_path_style}
                    onChange={(event) => patch("force_path_style", event.target.checked)}
                    disabled={saving}
                  />
                  使用 Path-Style 访问（多数自建 / 兼容 S3 服务需要开启）
                </label>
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
                <Icon name="server" size={20} />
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
                  <span className="vh-kv-label">配置完整</span>
                  <span className="vh-kv-value">{settings?.configured ? "是" : "否"}</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">存储桶</span>
                  <span className="vh-kv-value vh-mono">{settings?.bucket || "—"}</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">Secret Key</span>
                  <span className="vh-kv-value">
                    {settings?.secret_set
                      ? `已配置 · ${secretSourceLabel(settings.secret_source)}`
                      : "未配置"}
                  </span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">头像签名</span>
                  <span className="vh-kv-value">
                    {settings?.signed_url_ttl_seconds ?? 0} 秒有效
                  </span>
                </div>
              </div>
            </section>

            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">连接测试</h2>
                  <p className="vh-card-desc">检查私有桶读写、签名链接与桶访问权限。</p>
                </div>
              </div>

              {testResult ? (
                <div
                  className={`vh-alert ${
                    testResult.bucket_private === false ? "is-danger" : "is-success"
                  }`}
                  role="status"
                >
                  <span className="vh-alert-icon">
                    <Icon
                      name={testResult.bucket_private === false ? "alert" : "check"}
                      size={16}
                    />
                  </span>
                  {testResult.message} · {testResult.latency_ms} ms
                </div>
              ) : (
                <p className="vh-hint">
                  测试会上传并删除一个临时探测文件。请先保存配置；若检测到公有桶会提示风险。
                </p>
              )}

              <div className="vh-card-footer">
                <span className="vh-hint">头像与附件均不会生成永久公开地址</span>
                <button
                  type="button"
                  className="vh-btn vh-btn-primary"
                  onClick={() => void runTest()}
                  disabled={testing}
                >
                  {testing ? (
                    <>
                      <span className="vh-spinner is-light" />
                      测试中
                    </>
                  ) : (
                    <>
                      <Icon name="check" size={16} />
                      测试连接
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
