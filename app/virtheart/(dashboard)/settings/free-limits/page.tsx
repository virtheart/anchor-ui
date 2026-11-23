"use client";

import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../../components/icons";
import { apiJson } from "../../../lib/api";
import { formatDateTime } from "../../../lib/format";

type FreeLimitsSettings = {
  active_reminder_limit: number;
  source: "database" | "default";
  updated_at: string | null;
};

type Notice = {
  tone: "success" | "danger";
  text: string;
};

export default function FreeLimitsSettingsPage() {
  const [settings, setSettings] = useState<FreeLimitsSettings | null>(null);
  const [limit, setLimit] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setNotice(null);
    try {
      const data = await apiJson<FreeLimitsSettings>(
        "/api/admin/settings/free-limits",
      );
      setSettings(data);
      setLimit(String(data.active_reminder_limit));
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "加载免费权益配置失败",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiJson<FreeLimitsSettings>("/api/admin/settings/free-limits")
      .then((data) => {
        if (cancelled) return;
        setSettings(data);
        setLimit(String(data.active_reminder_limit));
        setNotice(null);
      })
      .catch((cause) => {
        if (cancelled) return;
        setNotice({
          tone: "danger",
          text: cause instanceof Error ? cause.message : "加载免费权益配置失败",
        });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(limit);
    if (!Number.isInteger(value) || value < 0 || value > 1000) {
      setNotice({ tone: "danger", text: "提醒上限需为 0 到 1000 之间的整数" });
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      const data = await apiJson<FreeLimitsSettings>(
        "/api/admin/settings/free-limits",
        {
          method: "PUT",
          body: JSON.stringify({ active_reminder_limit: value }),
        },
      );
      setSettings(data);
      setLimit(String(data.active_reminder_limit));
      setNotice({ tone: "success", text: "免费权益配置已保存，客户端立即生效" });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "保存免费权益配置失败",
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">免费权益</h1>
          <p className="vh-page-subtitle">
            控制免费用户每个自然日的提醒数量上限；Pro 用户始终不受限。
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

      {notice ? (
        <div className={`vh-alert is-${notice.tone}`}>
          <span className="vh-alert-icon">
            <Icon name={notice.tone === "success" ? "check" : "alert"} size={16} />
          </span>
          {notice.text}
        </div>
      ) : null}

      {loading && !settings ? (
        <div className="vh-card">
          <div className="vh-loading">
            <span className="vh-spinner" />
            正在加载免费权益配置…
          </div>
        </div>
      ) : null}

      {settings ? (
        <form className="vh-card" onSubmit={save}>
          <div className="vh-card-header">
            <div>
              <h2 className="vh-card-title">任务提醒</h2>
              <p className="vh-card-desc">
                按用户时区逐日计算：当天会响的提醒各占 1 个名额，跨天区间任务在覆盖的每一天各占 1 个。设为 0
                表示免费用户不能新增提醒。
              </p>
            </div>
          </div>

          <div className="vh-form-grid">
            <div className="vh-field">
              <label className="vh-label" htmlFor="free-reminder-limit">
                免费用户每日提醒上限
              </label>
              <input
                id="free-reminder-limit"
                className="vh-input"
                type="number"
                min={0}
                max={1000}
                step={1}
                value={limit}
                onChange={(event) => {
                  setLimit(event.target.value);
                  setNotice(null);
                }}
                disabled={saving}
                required
              />
              <span className="vh-hint">
                默认 12；保存后无需发版，免费用户下一次创建 / 编辑提醒时即按新上限校验。
              </span>
            </div>
          </div>

          <div className="vh-card-footer">
            <span className="vh-hint">
              当前来源：
              {settings.source === "database" ? "后台配置" : "代码默认值"}
              {settings.updated_at
                ? ` · 更新于 ${formatDateTime(settings.updated_at)}`
                : ""}
            </span>
            <button
              type="submit"
              className="vh-btn vh-btn-primary"
              disabled={saving}
            >
              {saving ? "保存中…" : "保存配置"}
            </button>
          </div>
        </form>
      ) : null}
    </>
  );
}
