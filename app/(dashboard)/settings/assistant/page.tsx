"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { Icon } from "../../../components/icons";
import {
  apiJson,
  type AssistantModelList,
  type AssistantModelOption,
  type AssistantSettings,
  type AssistantSettingsPayload,
  type AssistantTestResult,
} from "../../../lib/api";
import { formatDateTime } from "../../../lib/format";

type FormState = {
  enabled: boolean;
  base_url: string;
  model: string;
  timeout_seconds: string;
  free_daily_limit: string;
  pro_daily_limit: string;
};

type Notice = {
  tone: "success" | "danger";
  text: string;
};

function toForm(settings: AssistantSettings): FormState {
  return {
    enabled: settings.enabled,
    base_url: settings.base_url,
    model: settings.model,
    timeout_seconds: String(settings.timeout_seconds),
    free_daily_limit: String(settings.free_daily_limit),
    pro_daily_limit: String(settings.pro_daily_limit),
  };
}

function sourceLabel(source: AssistantSettings["api_key_source"]): string {
  if (source === "database") return "后台配置";
  if (source === "environment") return "环境变量";
  return "未配置";
}

export default function AssistantSettingsPage() {
  const [settings, setSettings] = useState<AssistantSettings | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [testResult, setTestResult] = useState<AssistantTestResult | null>(null);
  const [modelOptions, setModelOptions] = useState<AssistantModelOption[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsError, setModelsError] = useState<string | null>(null);

  const fetchModels = useCallback(async (baseUrl: string, key: string) => {
    setModelsLoading(true);
    setModelsError(null);
    try {
      const result = await apiJson<AssistantModelList>(
        "/api/admin/settings/assistant/models",
        {
          method: "POST",
          body: JSON.stringify({
            base_url: baseUrl.trim() || undefined,
            api_key: key.trim() || undefined,
          }),
        },
      );
      setModelOptions(result.models);
    } catch (cause) {
      setModelsError(
        cause instanceof Error ? cause.message : "获取模型列表失败",
      );
    } finally {
      setModelsLoading(false);
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setNotice(null);
    try {
      const data = await apiJson<AssistantSettings>("/api/admin/settings/assistant");
      setSettings(data);
      setForm(toForm(data));
      setApiKey("");
      void fetchModels(data.base_url, "");
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "加载 AI 助手配置失败",
      });
    } finally {
      setLoading(false);
    }
  }, [fetchModels]);

  useEffect(() => {
    let cancelled = false;
    apiJson<AssistantSettings>("/api/admin/settings/assistant")
      .then((data) => {
        if (cancelled) return;
        setSettings(data);
        setForm(toForm(data));
        setApiKey("");
        setNotice(null);
        void fetchModels(data.base_url, "");
      })
      .catch((cause) => {
        if (!cancelled) {
          setNotice({
            tone: "danger",
            text: cause instanceof Error ? cause.message : "加载 AI 助手配置失败",
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchModels]);

  const modelChoices = useMemo(() => {
    const list = modelOptions.map((option) => ({
      id: option.id,
      label:
        option.name && option.name !== option.id
          ? `${option.name} (${option.id})`
          : option.id,
    }));
    const current = form?.model.trim() ?? "";
    if (current && !list.some((option) => option.id === current)) {
      list.unshift({ id: current, label: `${current}（当前值）` });
    }
    return list;
  }, [form?.model, modelOptions]);

  const savedModelMissing =
    Boolean(settings?.model) &&
    modelOptions.length > 0 &&
    !modelOptions.some((option) => option.id === settings?.model);

  function patch<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((current) => (current ? { ...current, [key]: value } : current));
    setNotice(null);
    setTestResult(null);
  }

  function resetForm() {
    if (!settings) return;
    setForm(toForm(settings));
    setApiKey("");
    setNotice(null);
    setTestResult(null);
    setModelsError(null);
    void fetchModels(settings.base_url, "");
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;

    const timeout = Number(form.timeout_seconds);
    if (!Number.isFinite(timeout) || timeout < 3 || timeout > 120) {
      setNotice({ tone: "danger", text: "请求超时需为 3 到 120 秒" });
      return;
    }
    const freeLimit = Number(form.free_daily_limit);
    const proLimit = Number(form.pro_daily_limit);
    if (!Number.isInteger(freeLimit) || freeLimit < 0 || freeLimit > 10000) {
      setNotice({ tone: "danger", text: "免费用户每日额度需为 0 到 10000 次" });
      return;
    }
    if (!Number.isInteger(proLimit) || proLimit < 0 || proLimit > 10000) {
      setNotice({ tone: "danger", text: "Pro 每日额度需为 0 到 10000 次" });
      return;
    }
    if (proLimit < freeLimit) {
      setNotice({ tone: "danger", text: "Pro 每日额度不能低于免费用户额度" });
      return;
    }

    const payload: AssistantSettingsPayload = {
      enabled: form.enabled,
      base_url: form.base_url.trim(),
      model: form.model.trim(),
      timeout_seconds: timeout,
      free_daily_limit: freeLimit,
      pro_daily_limit: proLimit,
      api_key: apiKey.trim() || undefined,
    };

    setSaving(true);
    setNotice(null);
    try {
      const data = await apiJson<AssistantSettings>("/api/admin/settings/assistant", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setSettings(data);
      setForm(toForm(data));
      setApiKey("");
      setTestResult(null);
      void fetchModels(data.base_url, "");
      setNotice({ tone: "success", text: "AI 助手配置已保存" });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "保存 AI 助手配置失败",
      });
    } finally {
      setSaving(false);
    }
  }

  async function runTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await apiJson<AssistantTestResult>("/api/admin/settings/assistant/test", {
        method: "POST",
        body: JSON.stringify({}),
      });
      setTestResult(result);
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "AI 服务测试失败",
      });
    } finally {
      setTesting(false);
    }
  }

  const keyConfigured = settings?.api_key_set ?? false;
  const keyHint = keyConfigured
    ? `已配置（${sourceLabel(settings?.api_key_source ?? "none")}），留空则保持不变`
    : "尚未配置 API Key";

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">AI 助手</h1>
          <p className="vh-page-subtitle">
            DeepSeek 兼容服务配置；密钥加密保存，修改后立即生效。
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
            正在加载 AI 助手配置…
          </div>
        </div>
      ) : null}

      {!form && !loading ? (
        <div className="vh-card">
          <div className="vh-alert is-danger">
            <span className="vh-alert-icon">
              <Icon name="alert" size={16} />
            </span>
            {notice?.text ?? "加载 AI 助手配置失败"}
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
                <h2 className="vh-card-title">DeepSeek 服务</h2>
                <p className="vh-card-desc">
                  未配置或调用失败时，助手自动回退到本地规则方案。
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
                <label className="vh-label" htmlFor="assistant-base-url">
                  服务地址 <span className="vh-required">*</span>
                </label>
                <input
                  id="assistant-base-url"
                  className="vh-input"
                  value={form.base_url}
                  onChange={(event) => patch("base_url", event.target.value)}
                  placeholder="https://api.deepseek.com"
                  disabled={saving}
                  required
                />
              </div>

              <div className="vh-field is-wide">
                <label className="vh-label" htmlFor="assistant-model">
                  模型 <span className="vh-required">*</span>
                </label>
                <div style={{ display: "flex", gap: 8 }}>
                  <select
                    id="assistant-model"
                    className="vh-select"
                    style={{ flex: 1, minWidth: 0 }}
                    value={form.model}
                    onChange={(event) => patch("model", event.target.value)}
                    disabled={saving}
                    required
                  >
                    {modelChoices.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="vh-btn vh-btn-secondary"
                    style={{ width: 46, height: 46, padding: 0 }}
                    title="按当前服务地址与 Key 重新获取模型列表"
                    onClick={() => void fetchModels(form.base_url, apiKey)}
                    disabled={modelsLoading || saving}
                  >
                    {modelsLoading ? (
                      <span className="vh-spinner" />
                    ) : (
                      <Icon name="refresh" size={16} />
                    )}
                  </button>
                </div>
                {modelsError ? (
                  <span
                    className="vh-hint"
                    style={settings?.configured ? { color: "var(--vh-danger)" } : undefined}
                  >
                    获取模型列表失败：{modelsError}
                  </span>
                ) : modelsLoading ? (
                  <span className="vh-hint">正在从服务端获取模型列表…</span>
                ) : savedModelMissing ? (
                  <span className="vh-hint" style={{ color: "var(--vh-danger)" }}>
                    已保存的模型 {settings?.model} 不在服务端列表中，请重新选择。
                  </span>
                ) : modelOptions.length > 0 ? (
                  <span className="vh-hint">
                    已从服务端获取 {modelOptions.length} 个可用模型。
                  </span>
                ) : (
                  <span className="vh-hint">保存后可获取服务端模型列表。</span>
                )}
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="assistant-api-key">
                  API Key
                </label>
                <input
                  id="assistant-api-key"
                  className="vh-input"
                  type="password"
                  value={apiKey}
                  onChange={(event) => {
                    setApiKey(event.target.value);
                    setNotice(null);
                  }}
                  placeholder={keyHint}
                  autoComplete="new-password"
                  disabled={saving}
                />
                <span className="vh-hint">密钥加密保存，接口不会回显。</span>
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="assistant-timeout">
                  请求超时（秒）
                </label>
                <input
                  id="assistant-timeout"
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

              <div className="vh-field">
                <label className="vh-label" htmlFor="assistant-free-limit">
                  免费用户每日额度
                </label>
                <input
                  id="assistant-free-limit"
                  className="vh-input"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={10000}
                  value={form.free_daily_limit}
                  onChange={(event) => patch("free_daily_limit", event.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="vh-field">
                <label className="vh-label" htmlFor="assistant-pro-limit">
                  Pro 每日额度
                </label>
                <input
                  id="assistant-pro-limit"
                  className="vh-input"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={10000}
                  value={form.pro_daily_limit}
                  onChange={(event) => patch("pro_daily_limit", event.target.value)}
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
                  <p className="vh-card-desc">已保存配置的即时摘要。</p>
                </div>
                <Icon name="sparkles" size={20} />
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
                  <span className="vh-kv-label">模型</span>
                  <span className="vh-kv-value vh-mono">{settings?.model || "—"}</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">API Key</span>
                  <span className="vh-kv-value">
                    {settings?.api_key_set
                      ? `已配置 · ${sourceLabel(settings.api_key_source)}`
                      : "未配置"}
                  </span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">每日额度</span>
                  <span className="vh-kv-value">
                    {settings?.free_daily_limit ?? 0} 次 · Pro {settings?.pro_daily_limit ?? 0} 次
                  </span>
                </div>
              </div>
            </section>

            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">连接测试</h2>
                  <p className="vh-card-desc">使用已保存的配置请求模型列表。</p>
                </div>
              </div>

              {testResult ? (
                <div className="vh-alert is-success" role="status">
                  <span className="vh-alert-icon">
                    <Icon name="check" size={16} />
                  </span>
                  {testResult.message} · {testResult.model_count} 个模型 · {testResult.latency_ms} ms
                </div>
              ) : (
                <p className="vh-hint">
                  测试会向服务地址发起一次只读请求，不会生成助手调用记录。请先保存配置。
                </p>
              )}

              <div className="vh-card-footer">
                <span className="vh-hint">服务不可用时助手会回退到本地规则</span>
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
