"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../../components/icons";
import {
  apiJson,
  type AppUser,
  type AppUserDetail,
  type AppUserIdentity,
} from "../../../lib/api";
import {
  feedbackCategoryLabel,
  feedbackStatusLabel,
  formatDateTime,
  identityProviderLabel,
  initialOf,
  membershipSourceLabel,
  planLabel,
} from "../../../lib/format";
import {
  type ModerationReview,
  type ModerationReviewPage,
  REVIEW_STATUS_LABEL,
  STATUS_TONE,
  TARGET_LABEL,
  reviewProgressText,
} from "../../../lib/moderation";

type Notice = { tone: "success" | "danger"; text: string };
type DetailTab = "profile" | "reviews" | "identities" | "activity";

const DETAIL_TABS: { key: DetailTab; label: string }[] = [
  { key: "profile", label: "基本资料" },
  { key: "reviews", label: "审核历史" },
  { key: "identities", label: "互联登录" },
  { key: "activity", label: "会话与反馈" },
];

export default function AppUserDetailPage() {
  const params = useParams<{ id: string }>();
  const userId = params.id;
  const [user, setUser] = useState<AppUserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [updating, setUpdating] = useState(false);
  const [unbinding, setUnbinding] = useState<string | null>(null);
  const [tab, setTab] = useState<DetailTab>("profile");

  const [reviews, setReviews] = useState<ModerationReviewPage | null>(null);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewsLoaded, setReviewsLoaded] = useState(false);

  const load = useCallback(async () => {
    try {
      setUser(await apiJson<AppUserDetail>(`/api/admin/app-users/${userId}`));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "加载用户详情失败");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    let cancelled = false;
    apiJson<AppUserDetail>(`/api/admin/app-users/${userId}`)
      .then((result) => {
        if (!cancelled) {
          setUser(result);
          setError("");
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "加载用户详情失败");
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
  }, [userId]);

  const loadReviews = useCallback(async () => {
    setReviewsLoading(true);
    try {
      const page = await apiJson<ModerationReviewPage>(
        `/api/admin/moderation/reviews?app_user_id=${userId}&status=all&limit=100`,
      );
      setReviews(page);
      setReviewsLoaded(true);
    } catch {
      // 审核历史是附加信息，失败时只显示提示，不影响账号信息。
      setReviewsLoaded(true);
    } finally {
      setReviewsLoading(false);
    }
  }, [userId]);

  function selectTab(next: DetailTab) {
    setTab(next);
    // 首次切到审核历史时才拉数据；放在点击里而不是 effect，避免级联渲染。
    if (next === "reviews" && !reviewsLoaded && !reviewsLoading) {
      void loadReviews();
    }
  }

  async function toggleStatus() {
    if (!user) {
      return;
    }
    const nextStatus = user.status === "active" ? "disabled" : "active";
    setUpdating(true);
    setNotice(null);
    try {
      const updated = await apiJson<AppUser>(`/api/admin/app-users/${user.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setUser((current) => (current ? { ...current, ...updated } : current));
      setNotice({
        tone: "success",
        text: nextStatus === "disabled" ? "账号已停用，登录会话已撤销" : "账号已恢复",
      });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "更新账号状态失败",
      });
    } finally {
      setUpdating(false);
    }
  }

  async function unbindIdentity(identity: AppUserIdentity) {
    if (!user) {
      return;
    }
    const label = identityProviderLabel(identity.provider);
    if (
      !window.confirm(
        `确认解绑该用户的${label}（${identity.nickname ?? identity.provider_user_id}）？解绑后需重新授权才能用它登录。`,
      )
    ) {
      return;
    }
    setUnbinding(identity.provider);
    setNotice(null);
    try {
      await apiJson<void>(
        `/api/admin/app-users/${user.id}/identities/${identity.provider}`,
        { method: "DELETE" },
      );
      setUser((current) =>
        current
          ? {
              ...current,
              identities: current.identities.filter(
                (item) => item.provider !== identity.provider,
              ),
            }
          : current,
      );
      setNotice({ tone: "success", text: `已解绑${label}` });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : `解绑${label}失败`,
      });
    } finally {
      setUnbinding(null);
    }
  }

  if (loading && !user) {
    return (
      <div className="vh-card">
        <div className="vh-loading">
          <span className="vh-spinner" />
          正在加载用户详情…
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="vh-card">
        <div className="vh-alert is-danger">
          <span className="vh-alert-icon">
            <Icon name="alert" size={16} />
          </span>
          {error || "用户不存在"}
        </div>
        <div style={{ marginTop: 16 }}>
          <Link className="vh-btn vh-btn-secondary" href="/virtheart/users">
            返回用户列表
          </Link>
        </div>
      </div>
    );
  }

  const stats = user.stats;
  const profile = user.profile;
  // 后端滚动升级期间可能还没有 identities 字段，避免详情页直接白屏。
  const identities = user.identities ?? [];

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <div className="vh-inline">
            <Link className="vh-link" href="/virtheart/users">
              <Icon name="arrow" size={14} style={{ transform: "rotate(180deg)" }} />
              返回
            </Link>
            <span className={`vh-pill ${user.status === "active" ? "is-success" : "is-danger"}`}>
              <span className={`vh-status-dot ${user.status === "active" ? "" : "is-off"}`} />
              {user.status === "active" ? "正常" : "已停用"}
            </span>
          </div>
          <h1 className="vh-page-title">{user.display_name}</h1>
          <p className="vh-page-subtitle vh-mono">
            {user.phone ?? user.email ?? user.id}
          </p>
        </div>
        <div className="vh-actions">
          <button
            type="button"
            className={`vh-btn ${user.status === "active" ? "vh-btn-danger" : "vh-btn-secondary"}`}
            onClick={() => void toggleStatus()}
            disabled={updating}
          >
            {updating ? "处理中" : user.status === "active" ? "停用账号" : "恢复账号"}
          </button>
          <button
            type="button"
            className="vh-btn vh-btn-secondary"
            onClick={() => {
              setLoading(true);
              void load();
            }}
            disabled={loading}
          >
            <Icon name="refresh" size={15} />
            刷新
          </button>
        </div>
      </div>

      {notice ? (
        <div className={`vh-alert ${notice.tone === "danger" ? "is-danger" : "is-success"} is-page`}>
          <span className="vh-alert-icon">
            <Icon name={notice.tone === "danger" ? "alert" : "check"} size={16} />
          </span>
          {notice.text}
        </div>
      ) : null}

      <div className="vh-stats">
        <div className="vh-stat">
          <div className="vh-stat-head">
            <span className="vh-stat-icon">
              <Icon name="audit" size={18} />
            </span>
            <span className="vh-stat-label">已完成任务</span>
          </div>
          <div className="vh-stat-value">{stats.tasks_completed}</div>
          <div className="vh-stat-foot">
            共 {stats.tasks_total} · 未完成 {stats.tasks_open}
          </div>
        </div>
        <div className="vh-stat">
          <div className="vh-stat-head">
            <span className="vh-stat-icon">
              <Icon name="users" size={18} />
            </span>
            <span className="vh-stat-label">项目</span>
          </div>
          <div className="vh-stat-value">{stats.projects_owned}</div>
          <div className="vh-stat-foot">参与共享 {stats.projects_shared}</div>
        </div>
        <div className="vh-stat">
          <div className="vh-stat-head">
            <span className="vh-stat-icon">
              <Icon name="sparkles" size={18} />
            </span>
            <span className="vh-stat-label">专注分钟（30 天）</span>
          </div>
          <div className="vh-stat-value">{stats.focus_minutes_30d}</div>
          <div className="vh-stat-foot">{stats.focus_sessions_30d} 次专注</div>
        </div>
        <div className="vh-stat">
          <div className="vh-stat-head">
            <span className="vh-stat-icon">
              <Icon name="chat" size={18} />
            </span>
            <span className="vh-stat-label">助手（30 天）</span>
          </div>
          <div className="vh-stat-value">{stats.assistant_calls_30d}</div>
          <div className="vh-stat-foot">近 30 天调用</div>
        </div>
      </div>

      <div className="vh-tabs" role="tablist" aria-label="用户详情分类" style={{ marginTop: 16 }}>
        {DETAIL_TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`vh-tab ${tab === item.key ? "is-active" : ""}`}
            onClick={() => selectTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "profile" ? (
        <div className="vh-grid-2">
          <section className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">账号信息</h2>
                <p className="vh-card-desc">注册、登录与会员状态。</p>
              </div>
              <span className="vh-avatar is-lg">
                {initialOf(user.display_name, user.id)}
              </span>
            </div>
            <div className="vh-kv">
              <div className="vh-kv-row">
                <span className="vh-kv-label">用户 ID</span>
                <span className="vh-kv-value vh-mono">{user.id}</span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">手机号</span>
                <span className="vh-kv-value vh-mono">{user.phone ?? "—"}</span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">邮箱</span>
                <span className="vh-kv-value vh-mono">{user.email ?? "—"}</span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">注册时间</span>
                <span className="vh-kv-value">{formatDateTime(user.created_at)}</span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">注册 IP</span>
                <span className="vh-kv-value vh-mono">{user.registration_ip ?? "—"}</span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">最近登录</span>
                <span className="vh-kv-value">{formatDateTime(user.last_login_at)}</span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">在线设备</span>
                <span className="vh-kv-value">{user.active_sessions}</span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">未读通知</span>
                <span className="vh-kv-value">{stats.notifications_unread}</span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">活跃习惯</span>
                <span className="vh-kv-value">
                  共 {stats.habits_active} 个 · 30 天打卡 {stats.habit_checkins_30d} 次
                </span>
              </div>
              <div className="vh-kv-row">
                <span className="vh-kv-label">会员</span>
                <span className="vh-kv-value">
                  {user.membership
                    ? `${planLabel(user.membership.plan)} · ${membershipSourceLabel(
                        user.membership.source,
                      )} · 有效至 ${formatDateTime(user.membership.expires_at)}`
                    : "无"}
                </span>
              </div>
            </div>
          </section>

          <section className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">引导档案</h2>
                <p className="vh-card-desc">用户完成引导时采集的偏好。</p>
              </div>
            </div>
            {!profile ? (
              <div className="vh-empty">尚未完成引导</div>
            ) : (
              <div className="vh-kv">
                <div className="vh-kv-row">
                  <span className="vh-kv-label">年龄 / 性别</span>
                  <span className="vh-kv-value">
                    {profile.age} · {profile.gender}
                  </span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">关注领域</span>
                  <span className="vh-kv-value">
                    {profile.focus_areas.length > 0 ? profile.focus_areas.join("、") : "—"}
                  </span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">工作时段</span>
                  <span className="vh-kv-value">
                    {profile.work_start} – {profile.work_end} · 精力峰值 {profile.energy_peak}
                  </span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">时区</span>
                  <span className="vh-kv-value vh-mono">{profile.timezone}</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">通知总开关</span>
                  <span className="vh-kv-value">
                    {profile.notifications_opt_in ? "已开启" : "已关闭"} · 免打扰{" "}
                    {profile.quiet_hours_enabled
                      ? `${profile.quiet_hours_start} – ${profile.quiet_hours_end}`
                      : "未开启"}
                  </span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">早报 / 晚间回顾</span>
                  <span className="vh-kv-value">
                    {profile.morning_brief_enabled ? profile.morning_brief_time : "关闭"} /{" "}
                    {profile.evening_review_enabled ? profile.evening_review_time : "关闭"}
                  </span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">引导完成</span>
                  <span className="vh-kv-value">
                    {formatDateTime(profile.onboarding_completed_at)}
                  </span>
                </div>
              </div>
            )}
          </section>
        </div>
      ) : null}

      {tab === "reviews" ? (
        <section className="vh-card">
          <div className="vh-card-header">
            <div>
              <h2 className="vh-card-title">审核历史</h2>
              <p className="vh-card-desc">
                该用户昵称与头像的历次内容审核，共 {reviews?.total ?? 0} 条。
              </p>
            </div>
            <button
              type="button"
              className="vh-btn vh-btn-secondary vh-btn-sm"
              onClick={() => void loadReviews()}
              disabled={reviewsLoading}
            >
              <Icon name="refresh" size={15} />
              {reviewsLoading ? "刷新中…" : "刷新"}
            </button>
          </div>

          {reviewsLoading && !reviews ? (
            <div className="vh-loading">
              <span className="vh-spinner" />
              正在加载审核历史…
            </div>
          ) : null}

          {reviewsLoaded && (!reviews || reviews.items.length === 0) ? (
            <div className="vh-empty">该用户暂无审核记录</div>
          ) : null}

          {reviews && reviews.items.length > 0 ? (
            <div className="vh-table-wrap">
              <table className="vh-table">
                <thead>
                  <tr>
                    <th>提交时间</th>
                    <th>类型</th>
                    <th>状态</th>
                    <th>进度</th>
                    <th className="vh-hide-sm">审核人</th>
                    <th className="vh-hide-sm">提交 IP</th>
                  </tr>
                </thead>
                <tbody>
                  {reviews.items.map((item: ModerationReview) => (
                    <tr key={item.id}>
                      <td className="is-tertiary is-nowrap">
                        {formatDateTime(item.created_at)}
                      </td>
                      <td>{TARGET_LABEL[item.target] ?? item.target}</td>
                      <td>
                        <span className={`vh-pill ${STATUS_TONE[item.status] ?? ""}`}>
                          {REVIEW_STATUS_LABEL[item.status] ?? item.status}
                        </span>
                      </td>
                      <td>{reviewProgressText(item)}</td>
                      <td className="vh-hide-sm is-secondary">
                        {item.reviewer_email ?? "—"}
                      </td>
                      <td className="vh-hide-sm is-tertiary vh-mono">
                        {item.submit_ip ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      ) : null}

      {tab === "identities" ? (
        <section className="vh-card">
          <div className="vh-card-header">
            <div>
              <h2 className="vh-card-title">互联登录</h2>
              <p className="vh-card-desc">
                用户绑定的微信 / 支付宝 / 抖音账号；每个渠道只允许一个，可直接解绑。
              </p>
            </div>
          </div>
          {identities.length === 0 ? (
            <div className="vh-empty">未绑定任何第三方账号</div>
          ) : (
            <div className="vh-table-wrap">
              <table className="vh-table">
                <thead>
                  <tr>
                    <th>渠道</th>
                    <th>账号</th>
                    <th className="vh-hide-sm">绑定时间</th>
                    <th className="vh-hide-sm">最近授权登录</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {identities.map((identity) => (
                    <tr key={identity.id}>
                      <td>{identityProviderLabel(identity.provider)}</td>
                      <td>
                        <div>{identity.nickname ?? "—"}</div>
                        <div className="vh-role-note vh-mono">
                          {identity.open_id ?? identity.provider_user_id}
                        </div>
                      </td>
                      <td className="is-secondary is-nowrap">
                        {formatDateTime(identity.created_at)}
                      </td>
                      <td className="is-tertiary is-nowrap">
                        {formatDateTime(identity.last_login_at)}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="vh-btn vh-btn-danger vh-btn-sm"
                          onClick={() => void unbindIdentity(identity)}
                          disabled={!identity.unbindable || unbinding === identity.provider}
                          title={
                            identity.unbindable
                              ? undefined
                              : "这是该用户唯一的登录方式，请先为其设置登录密码或绑定手机号 / 邮箱"
                          }
                        >
                          {unbinding === identity.provider ? "处理中" : "解绑"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}

      {tab === "activity" ? (
        <div className="vh-grid-2">
          <section className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">最近登录设备</h2>
                <p className="vh-card-desc">按设备去重的最近 5 个活跃会话。</p>
              </div>
            </div>
            {user.recent_sessions.length === 0 ? (
              <div className="vh-empty">暂无会话</div>
            ) : (
              <div className="vh-table-wrap">
                <table className="vh-table">
                  <thead>
                    <tr>
                      <th>设备</th>
                      <th>IP</th>
                      <th>最近活跃</th>
                      <th>到期</th>
                      <th className="vh-hide-sm">状态</th>
                    </tr>
                  </thead>
                  <tbody>
                    {user.recent_sessions.map((session) => (
                      <tr key={session.id}>
                        <td>{session.device_name ?? "未知设备"}</td>
                        <td className="vh-mono">{session.ip ?? "—"}</td>
                        <td className="is-secondary is-nowrap">
                          {formatDateTime(session.last_seen_at)}
                        </td>
                        <td className="is-tertiary is-nowrap">{formatDateTime(session.expires_at)}</td>
                        <td className="vh-hide-sm">
                          <span className={`vh-pill ${session.revoked_at ? "" : "is-success"}`}>
                            {session.revoked_at ? "已撤销" : "有效"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">最近反馈</h2>
                <p className="vh-card-desc">共 {stats.feedback_total} 条，最近 5 条。</p>
              </div>
              <Link className="vh-link" href="/virtheart/feedback">
                去处理
                <Icon name="arrow" size={14} />
              </Link>
            </div>
            {user.recent_feedback.length === 0 ? (
              <div className="vh-empty">暂无反馈</div>
            ) : (
              <div className="vh-stack">
                {user.recent_feedback.map((item) => (
                  <div key={item.id} className="vh-feedback-content">
                    <div className="vh-spread">
                      <span className="vh-role-note">
                        {feedbackCategoryLabel(item.category)} · {formatDateTime(item.created_at)}
                      </span>
                      <span className="vh-pill">{feedbackStatusLabel(item.status)}</span>
                    </div>
                    <div>{item.content}</div>
                    {item.admin_note ? (
                      <div className="vh-role-note">处理备注：{item.admin_note}</div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}
    </>
  );
}
