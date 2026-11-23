"use client";

import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../../components/icons";
import { apiJson } from "../../../lib/api";
import { formatDateTime } from "../../../lib/format";

type Settings = {
  enabled: boolean;
  keyword_enabled: boolean;
  aliyun_enabled: boolean;
  manual_enabled: boolean;
  aliyun_endpoint: string;
  aliyun_region: string;
  aliyun_access_key_id: string;
  aliyun_service: string;
  aliyun_timeout_seconds: number;
  aliyun_result_delay_seconds: number;
  aliyun_max_polls: number;
  aliyun_block_levels: string[];
  aliyun_review_levels: string[];
  price_image_micros: number;
  price_text_per_1k_micros: number;
  avatar_monthly_limit: number;
  display_name_monthly_limit: number;
  count_rejected_in_quota: boolean;
  monthly_budget_micros: number;
  budget_pass_ratio: number;
  budget_exceed_action: "alert" | "degrade_manual" | "reject";
  keyword_block_action: "reject" | "aliyun";
  manual_reminder_enabled: boolean;
  manual_reminder_reviewer_minutes: number;
  manual_reminder_escalation_minutes: number;
  secret_set: boolean;
  aliyun_configured: boolean;
  updated_at: string | null;
};

type Notice = { tone: "success" | "danger"; text: string };

const MICROS = 1_000_000;

export default function ModerationSettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [form, setForm] = useState<Settings | null>(null);
  const [secret, setSecret] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setNotice(null);
    try {
      const data = await apiJson<Settings>("/api/admin/moderation/settings");
      setSettings(data);
      setForm(data);
      setSecret("");
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "加载审核配置失败",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function patch(partial: Partial<Settings>) {
    setForm((current) => (current ? { ...current, ...partial } : current));
    setNotice(null);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    setSaving(true);
    setNotice(null);
    try {
      const payload = {
        ...form,
        aliyun_access_key_secret: secret ? secret : null,
      } as Settings & { aliyun_access_key_secret: string | null };
      delete (payload as Record<string, unknown>).secret_set;
      delete (payload as Record<string, unknown>).aliyun_configured;
      delete (payload as Record<string, unknown>).updated_at;
      const data = await apiJson<Settings>("/api/admin/moderation/settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      setSettings(data);
      setForm(data);
      setSecret("");
      setNotice({ tone: "success", text: "配置已保存，下一次提交审核立即生效" });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "保存失败",
      });
    } finally {
      setSaving(false);
    }
  }

  async function test() {
    setTesting(true);
    setNotice(null);
    try {
      const result = await apiJson<{ status: string; message: string; latency_ms: number; detail?: string }>(
        "/api/admin/moderation/settings/test",
        { method: "POST" },
      );
      setNotice({
        tone: result.status === "ok" ? "success" : "danger",
        text: `${result.message}（${result.latency_ms.toFixed(0)}ms）${result.detail ?? ""}`,
      });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "连接测试失败",
      });
    } finally {
      setTesting(false);
    }
  }

  const stagesOff = form ? !form.aliyun_enabled && !form.manual_enabled : false;

  return (
    <>
      <div className="vh-actions" style={{ marginBottom: 16 }}>
        <button
          type="button"
          className="vh-btn vh-btn-secondary vh-btn-sm"
          onClick={() => void load()}
          disabled={loading || saving}
        >
          <Icon name="refresh" size={15} />
          刷新
        </button>
        <button
          type="button"
          className="vh-btn vh-btn-secondary vh-btn-sm"
          onClick={() => void test()}
          disabled={testing || loading}
        >
          {testing ? "测试中…" : "测试阿里云连接"}
        </button>
      </div>

      {notice ? (
        <div className={`vh-alert is-${notice.tone}`}>
          <span className="vh-alert-icon">
            <Icon name={notice.tone === "success" ? "check" : "alert"} size={16} />
          </span>
          {notice.text}
        </div>
      ) : null}

      {loading && !form ? (
        <div className="vh-card">
          <div className="vh-loading">
            <span className="vh-spinner" />
            正在加载配置…
          </div>
        </div>
      ) : null}

      {form ? (
        <form onSubmit={save}>
          <div className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">阶段开关</h2>
                <p className="vh-card-desc">
                  三步串行：本地规则 → 阿里云多模态 → 人工。关掉某一阶段，活直接交给下一阶段；
                  三步全关等于昵称头像立即可改，回到改造前的行为。
                </p>
              </div>
            </div>
            <div className="vh-form-grid">
              {[
                { key: "enabled" as const, label: "启用内容审核", hint: "总开关，关掉后所有阶段失效" },
                { key: "keyword_enabled" as const, label: "阶段 1：本地词库", hint: "命中即拦，不花钱也不占额度" },
                { key: "aliyun_enabled" as const, label: "阶段 2：阿里云多模态", hint: "按图片张数 + 字数计费" },
                { key: "manual_enabled" as const, label: "阶段 3：人工复核", hint: "关闭后前两阶段通过即生效" },
              ].map((item) => (
                <div className="vh-field" key={item.key}>
                  <label className="vh-label">
                    <input
                      type="checkbox"
                      checked={form[item.key]}
                      onChange={(event) => patch({ [item.key]: event.target.checked } as Partial<Settings>)}
                      disabled={saving}
                    />{" "}
                    {item.label}
                  </label>
                  <span className="vh-hint">{item.hint}</span>
                </div>
              ))}
            </div>
            {stagesOff ? (
              <div className="vh-alert is-warning" style={{ marginTop: 12 }}>
                <span className="vh-alert-icon">
                  <Icon name="alert" size={16} />
                </span>
                阶段 2 与阶段 3 都关闭：本地词库通过后昵称头像立即生效，请确认这是你要的。
              </div>
            ) : null}
          </div>

          <div className="vh-card" style={{ marginTop: 16 }}>
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">人工审核提醒</h2>
                <p className="vh-card-desc">
                  人工单进入队列后超时未处理，先提醒有审核权限的账号，再升级通知管理员。
                  计时从「进入人工」开始，判定后自动停止；提醒经消息队列排队发送，不会一次性群发。
                </p>
              </div>
            </div>
            <div className="vh-form-grid">
              <div className="vh-field">
                <label className="vh-label">
                  <input
                    type="checkbox"
                    checked={form.manual_reminder_enabled}
                    onChange={(event) => patch({ manual_reminder_enabled: event.target.checked })}
                    disabled={saving}
                  />{" "}
                  启用超时提醒
                </label>
                <span className="vh-hint">关闭后不发任何提醒邮件</span>
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="mr-reviewer">
                  首次提醒（分钟）
                </label>
                <input
                  id="mr-reviewer"
                  className="vh-input"
                  type="number"
                  min={1}
                  max={1440}
                  value={form.manual_reminder_reviewer_minutes}
                  onChange={(event) =>
                    patch({ manual_reminder_reviewer_minutes: Number(event.target.value) })
                  }
                  disabled={saving || !form.manual_reminder_enabled}
                />
                <span className="vh-hint">
                  超过这个时间未审核，邮件提醒所有启用的审核权限账号
                </span>
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="mr-admin">
                  升级提醒（分钟）
                </label>
                <input
                  id="mr-admin"
                  className="vh-input"
                  type="number"
                  min={5}
                  max={2880}
                  value={form.manual_reminder_escalation_minutes}
                  onChange={(event) =>
                    patch({ manual_reminder_escalation_minutes: Number(event.target.value) })
                  }
                  disabled={saving || !form.manual_reminder_enabled}
                />
                <span className="vh-hint">
                  仍无人处理则通知管理员；无启用管理员时改发超级管理员
                </span>
              </div>
            </div>
          </div>

          <div className="vh-card" style={{ marginTop: 16 }}>
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">本地词库</h2>
                <p className="vh-card-desc">
                  命中 block 级词条后的处置。选择「仍交阿里云」会在词库命中后继续花一次调用费。
                </p>
              </div>
            </div>
            <div className="vh-form-grid">
              <div className="vh-field">
                <label className="vh-label" htmlFor="kw-action">
                  命中处置
                </label>
                <select
                  id="kw-action"
                  className="vh-input"
                  value={form.keyword_block_action}
                  onChange={(event) =>
                    patch({ keyword_block_action: event.target.value as Settings["keyword_block_action"] })
                  }
                  disabled={saving}
                >
                  <option value="reject">直接拒绝（推荐，不产生费用）</option>
                  <option value="aliyun">继续交阿里云判定</option>
                </select>
              </div>
            </div>
          </div>

          <div className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">阿里云内容安全</h2>
                <p className="vh-card-desc">
                  Green 2022-03-02 多模态异步接口。AccessKey 需要内容安全的调用权限；
                  Secret 留空表示不修改已保存的值。
                </p>
              </div>
            </div>
            <div className="vh-form-grid">
              <div className="vh-field">
                <label className="vh-label" htmlFor="al-endpoint">
                  接口地址
                </label>
                <input
                  id="al-endpoint"
                  className="vh-input"
                  value={form.aliyun_endpoint}
                  onChange={(event) => patch({ aliyun_endpoint: event.target.value })}
                  disabled={saving}
                />
                <span className="vh-hint">例如 green-cip.cn-shanghai.aliyuncs.com</span>
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="al-region">
                  地域
                </label>
                <input
                  id="al-region"
                  className="vh-input"
                  value={form.aliyun_region}
                  onChange={(event) => patch({ aliyun_region: event.target.value })}
                  disabled={saving}
                />
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="al-service">
                  审核场景
                </label>
                <input
                  id="al-service"
                  className="vh-input"
                  value={form.aliyun_service}
                  onChange={(event) => patch({ aliyun_service: event.target.value })}
                  disabled={saving}
                />
                <span className="vh-hint">profile_text_image_detection 对应昵称 + 头像组合审核</span>
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="al-ak">
                  AccessKey ID
                </label>
                <input
                  id="al-ak"
                  className="vh-input"
                  value={form.aliyun_access_key_id}
                  onChange={(event) => patch({ aliyun_access_key_id: event.target.value })}
                  disabled={saving}
                />
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="al-sk">
                  AccessKey Secret
                </label>
                <input
                  id="al-sk"
                  className="vh-input"
                  type="password"
                  value={secret}
                  placeholder={form.secret_set ? "已保存，留空不修改" : "尚未设置"}
                  onChange={(event) => setSecret(event.target.value)}
                  disabled={saving}
                />
                <span className="vh-hint">
                  状态：{form.aliyun_configured ? "已就绪" : "未配置（提交会转人工）"}
                </span>
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="al-timeout">
                  请求超时（秒）
                </label>
                <input
                  id="al-timeout"
                  className="vh-input"
                  type="number"
                  min={3}
                  max={60}
                  value={form.aliyun_timeout_seconds}
                  onChange={(event) => patch({ aliyun_timeout_seconds: Number(event.target.value) })}
                  disabled={saving}
                />
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="al-delay">
                  提交后等待（秒）
                </label>
                <input
                  id="al-delay"
                  className="vh-input"
                  type="number"
                  min={5}
                  max={300}
                  value={form.aliyun_result_delay_seconds}
                  onChange={(event) => patch({ aliyun_result_delay_seconds: Number(event.target.value) })}
                  disabled={saving}
                />
                <span className="vh-hint">官方要求至少 30 秒后再查，早查只会拿到空结果</span>
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="al-polls">
                  最多轮询次数
                </label>
                <input
                  id="al-polls"
                  className="vh-input"
                  type="number"
                  min={1}
                  max={40}
                  value={form.aliyun_max_polls}
                  onChange={(event) => patch({ aliyun_max_polls: Number(event.target.value) })}
                  disabled={saving}
                />
                <span className="vh-hint">超过次数转人工，不会放行</span>
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="al-block">
                  判为违规的等级
                </label>
                <input
                  id="al-block"
                  className="vh-input"
                  value={form.aliyun_block_levels.join(",")}
                  onChange={(event) =>
                    patch({
                      aliyun_block_levels: event.target.value
                        .split(",")
                        .map((item) => item.trim())
                        .filter(Boolean),
                    })
                  }
                  disabled={saving}
                />
                <span className="vh-hint">逗号分隔，默认 high</span>
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="al-review">
                  判为待复核的等级
                </label>
                <input
                  id="al-review"
                  className="vh-input"
                  value={form.aliyun_review_levels.join(",")}
                  onChange={(event) =>
                    patch({
                      aliyun_review_levels: event.target.value
                        .split(",")
                        .map((item) => item.trim())
                        .filter(Boolean),
                    })
                  }
                  disabled={saving}
                />
                <span className="vh-hint">逗号分隔，默认 medium；low 与 none 直接放行</span>
              </div>
            </div>
          </div>

          <div className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">计费单价</h2>
                <p className="vh-card-desc">
                  阿里云按「图片张数 + 文本千字数」计费，与返回的 token 无关。
                  单价在提交时快照进成本记录，之后改价不影响历史数据。
                </p>
              </div>
            </div>
            <div className="vh-form-grid">
              <div className="vh-field">
                <label className="vh-label" htmlFor="price-image">
                  每张图片（元）
                </label>
                <input
                  id="price-image"
                  className="vh-input"
                  type="number"
                  step="0.0001"
                  min={0}
                  value={form.price_image_micros / MICROS}
                  onChange={(event) =>
                    patch({ price_image_micros: Math.round(Number(event.target.value) * MICROS) })
                  }
                  disabled={saving}
                />
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="price-text">
                  每千字（元）
                </label>
                <input
                  id="price-text"
                  className="vh-input"
                  type="number"
                  step="0.0001"
                  min={0}
                  value={form.price_text_per_1k_micros / MICROS}
                  onChange={(event) =>
                    patch({
                      price_text_per_1k_micros: Math.round(Number(event.target.value) * MICROS),
                    })
                  }
                  disabled={saving}
                />
              </div>
            </div>
          </div>

          <div className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">限额与预算</h2>
                <p className="vh-card-desc">限额按北京时间自然月统计，0 表示不限制。</p>
              </div>
            </div>
            <div className="vh-form-grid">
              <div className="vh-field">
                <label className="vh-label" htmlFor="limit-avatar">
                  头像每月修改次数
                </label>
                <input
                  id="limit-avatar"
                  className="vh-input"
                  type="number"
                  min={0}
                  max={1000}
                  value={form.avatar_monthly_limit}
                  onChange={(event) => patch({ avatar_monthly_limit: Number(event.target.value) })}
                  disabled={saving}
                />
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="limit-name">
                  昵称每月修改次数
                </label>
                <input
                  id="limit-name"
                  className="vh-input"
                  type="number"
                  min={0}
                  max={1000}
                  value={form.display_name_monthly_limit}
                  onChange={(event) =>
                    patch({ display_name_monthly_limit: Number(event.target.value) })
                  }
                  disabled={saving}
                />
                <span className="vh-hint">默认 0，即不限</span>
              </div>
              <div className="vh-field">
                <label className="vh-label">
                  <input
                    type="checkbox"
                    checked={form.count_rejected_in_quota}
                    onChange={(event) => patch({ count_rejected_in_quota: event.target.checked })}
                    disabled={saving}
                  />{" "}
                  被拒的提交也计次
                </label>
                <span className="vh-hint">钱已经花了，不计次等于给刷量开口子</span>
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="budget">
                  月度预算（元）
                </label>
                <input
                  id="budget"
                  className="vh-input"
                  type="number"
                  step="1"
                  min={0}
                  value={form.monthly_budget_micros / MICROS}
                  onChange={(event) =>
                    patch({ monthly_budget_micros: Math.round(Number(event.target.value) * MICROS) })
                  }
                  disabled={saving}
                />
                <span className="vh-hint">0 表示不限制</span>
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="budget-action">
                  超预算处置
                </label>
                <select
                  id="budget-action"
                  className="vh-input"
                  value={form.budget_exceed_action}
                  onChange={(event) =>
                    patch({ budget_exceed_action: event.target.value as Settings["budget_exceed_action"] })
                  }
                  disabled={saving}
                >
                  <option value="degrade_manual">降级为「阶段1 + 人工」，停止阿里云调用</option>
                  <option value="alert">仅告警，继续调用</option>
                  <option value="reject">直接拒绝新提交</option>
                </select>
                {form.budget_exceed_action === "degrade_manual" && !form.manual_enabled ? (
                  <span className="vh-hint">
                    注意：人工也关着，超预算后会变成「阶段1 通过即生效」
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <div className="vh-card">
            <div className="vh-card-footer">
              <span className="vh-hint">
                {settings?.updated_at ? `上次更新 ${formatDateTime(settings.updated_at)}` : "尚未保存过配置"}
              </span>
              <button type="submit" className="vh-btn vh-btn-primary" disabled={saving}>
                {saving ? "保存中…" : "保存配置"}
              </button>
            </div>
          </div>
        </form>
      ) : null}
    </>
  );
}
