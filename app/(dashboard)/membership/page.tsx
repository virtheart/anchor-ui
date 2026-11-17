"use client";

import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../components/icons";
import {
  apiJson,
  type AppUser,
  type AppUserList,
  type MembershipGrant,
  type RedemptionCode,
  type RedemptionCodeList,
  type RedemptionList,
} from "../../lib/api";
import {
  formatDateTime,
  membershipSourceLabel,
  planLabel,
} from "../../lib/format";

type TabKey = "codes" | "redemptions" | "grant";
type Notice = { tone: "success" | "danger"; text: string };

type CreateForm = {
  duration_days: number;
  max_uses: number;
  count: number;
  expires_on: string;
  note: string;
};

const DEFAULT_FORM: CreateForm = {
  duration_days: 365,
  max_uses: 1,
  count: 1,
  expires_on: "",
  note: "",
};

export default function MembershipPage() {
  const [tab, setTab] = useState<TabKey>("codes");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);

  const [codes, setCodes] = useState<RedemptionCodeList | null>(null);
  const [codesLoading, setCodesLoading] = useState(true);
  const [codeSearch, setCodeSearch] = useState("");
  const [codeStatus, setCodeStatus] = useState<"" | "active" | "disabled">("");
  const [codeQuery, setCodeQuery] = useState({ q: "", status: "" as "" | "active" | "disabled" });
  const [updatingCode, setUpdatingCode] = useState("");

  const [redemptions, setRedemptions] = useState<RedemptionList | null>(null);
  const [redemptionsLoading, setRedemptionsLoading] = useState(false);
  const [redemptionSearch, setRedemptionSearch] = useState("");
  const [redemptionQuery, setRedemptionQuery] = useState("");

  const [form, setForm] = useState<CreateForm>(DEFAULT_FORM);
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<RedemptionCode[]>([]);

  const [userSearch, setUserSearch] = useState("");
  const [userResults, setUserResults] = useState<AppUser[] | null>(null);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [grantUser, setGrantUser] = useState<AppUser | null>(null);
  const [grantDays, setGrantDays] = useState(365);
  const [grantNote, setGrantNote] = useState("");
  const [granting, setGranting] = useState(false);
  const [grantResult, setGrantResult] = useState<MembershipGrant | null>(null);

  const loadCodes = useCallback(async (query: { q: string; status: "" | "active" | "disabled" }) => {
    const params = new URLSearchParams({ limit: "100" });
    if (query.q) {
      params.set("q", query.q);
    }
    if (query.status) {
      params.set("status", query.status);
    }
    try {
      setCodes(await apiJson<RedemptionCodeList>(`/api/admin/membership/codes?${params.toString()}`));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "加载兑换码失败");
    } finally {
      setCodesLoading(false);
    }
  }, []);

  const loadRedemptions = useCallback(async (q: string) => {
    const params = new URLSearchParams({ limit: "100" });
    if (q) {
      params.set("q", q);
    }
    setRedemptionsLoading(true);
    try {
      setRedemptions(
        await apiJson<RedemptionList>(`/api/admin/membership/redemptions?${params.toString()}`),
      );
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "加载兑换记录失败");
    } finally {
      setRedemptionsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ limit: "100" });
    if (codeQuery.q) {
      params.set("q", codeQuery.q);
    }
    if (codeQuery.status) {
      params.set("status", codeQuery.status);
    }
    apiJson<RedemptionCodeList>(`/api/admin/membership/codes?${params.toString()}`)
      .then((result) => {
        if (!cancelled) {
          setCodes(result);
          setError("");
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "加载兑换码失败");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setCodesLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [codeQuery]);

  useEffect(() => {
    if (tab !== "redemptions") {
      return;
    }
    let cancelled = false;
    const params = new URLSearchParams({ limit: "100" });
    if (redemptionQuery) {
      params.set("q", redemptionQuery);
    }
    apiJson<RedemptionList>(`/api/admin/membership/redemptions?${params.toString()}`)
      .then((result) => {
        if (!cancelled) {
          setRedemptions(result);
          setError("");
        }
      })
      .catch((cause) => {
        if (!cancelled) {
          setError(cause instanceof Error ? cause.message : "加载兑换记录失败");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setRedemptionsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [tab, redemptionQuery]);

  useEffect(() => {
    if (!notice) {
      return;
    }
    const timer = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function createCodes(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setCreating(true);
    setNotice(null);
    try {
      const body: Record<string, unknown> = {
        plan: "pro",
        duration_days: form.duration_days,
        max_uses: form.max_uses,
        count: form.count,
        note: form.note.trim() || null,
      };
      if (form.expires_on) {
        body.expires_at = new Date(`${form.expires_on}T23:59:59+08:00`).toISOString();
      }
      const result = await apiJson<RedemptionCode[]>("/api/admin/membership/codes", {
        method: "POST",
        body: JSON.stringify(body),
      });
      setCreated(result);
      setNotice({ tone: "success", text: `已生成 ${result.length} 个兑换码` });
      setForm(DEFAULT_FORM);
      void loadCodes(codeQuery);
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "生成兑换码失败",
      });
    } finally {
      setCreating(false);
    }
  }

  async function toggleCode(code: RedemptionCode) {
    const nextStatus = code.status === "active" ? "disabled" : "active";
    setUpdatingCode(code.id);
    setNotice(null);
    try {
      const updated = await apiJson<RedemptionCode>(`/api/admin/membership/codes/${code.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setCodes((current) =>
        current
          ? {
              ...current,
              items: current.items.map((item) => (item.id === updated.id ? updated : item)),
            }
          : current,
      );
      setNotice({ tone: "success", text: nextStatus === "disabled" ? "兑换码已停用" : "兑换码已启用" });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "更新兑换码失败",
      });
    } finally {
      setUpdatingCode("");
    }
  }

  async function searchUsers(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userSearch.trim()) {
      return;
    }
    setSearchingUsers(true);
    setNotice(null);
    try {
      const result = await apiJson<AppUserList>(
        `/api/admin/app-users?limit=10&query=${encodeURIComponent(userSearch.trim())}`,
      );
      setUserResults(result.items);
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "搜索用户失败",
      });
    } finally {
      setSearchingUsers(false);
    }
  }

  async function grant(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!grantUser) {
      return;
    }
    setGranting(true);
    setNotice(null);
    try {
      const result = await apiJson<MembershipGrant>("/api/admin/membership/grants", {
        method: "POST",
        body: JSON.stringify({
          app_user_id: grantUser.id,
          duration_days: grantDays,
          note: grantNote.trim() || null,
        }),
      });
      setGrantResult(result);
      setNotice({ tone: "success", text: "会员已发放" });
      setGrantNote("");
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "发放会员失败",
      });
    } finally {
      setGranting(false);
    }
  }

  function copyText(text: string) {
    void navigator.clipboard?.writeText(text);
    setNotice({ tone: "success", text: "已复制到剪贴板" });
  }

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">会员与兑换码</h1>
          <p className="vh-page-subtitle">
            生成 Pro 兑换码、查看兑换记录，或按用户手动发放会员时长。
          </p>
        </div>
        <div className="vh-actions">
          <button
            type="button"
            className="vh-btn vh-btn-secondary vh-btn-sm"
            onClick={() => {
              setError("");
              if (tab === "codes") {
                setCodesLoading(true);
                void loadCodes(codeQuery);
              } else if (tab === "redemptions") {
                void loadRedemptions(redemptionQuery);
              }
            }}
            disabled={codesLoading || redemptionsLoading}
          >
            <Icon name="refresh" size={15} />
            刷新
          </button>
        </div>
      </div>

      {error ? (
        <div className="vh-alert is-danger is-page" role="alert">
          <span className="vh-alert-icon">
            <Icon name="alert" size={16} />
          </span>
          {error}
        </div>
      ) : null}

      {notice ? (
        <div className={`vh-alert ${notice.tone === "danger" ? "is-danger" : "is-success"} is-page`}>
          <span className="vh-alert-icon">
            <Icon name={notice.tone === "danger" ? "alert" : "check"} size={16} />
          </span>
          {notice.text}
        </div>
      ) : null}

      <div className="vh-tabs" role="tablist" aria-label="会员管理">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "codes"}
          className={`vh-tab ${tab === "codes" ? "is-active" : ""}`}
          onClick={() => setTab("codes")}
        >
          兑换码
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "redemptions"}
          className={`vh-tab ${tab === "redemptions" ? "is-active" : ""}`}
          onClick={() => setTab("redemptions")}
        >
          兑换记录
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "grant"}
          className={`vh-tab ${tab === "grant" ? "is-active" : ""}`}
          onClick={() => setTab("grant")}
        >
          人工发放
        </button>
      </div>

      {tab === "codes" ? (
        <>
          <div className="vh-grid-2">
            <form className="vh-card" onSubmit={createCodes}>
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">生成兑换码</h2>
                  <p className="vh-card-desc">Pro 会员，按兑换码有效天数计费。</p>
                </div>
                <Icon name="card" size={20} />
              </div>
              <div className="vh-form-grid">
                <div className="vh-field">
                  <label className="vh-label" htmlFor="code-days">
                    会员天数
                  </label>
                  <input
                    id="code-days"
                    className="vh-input"
                    type="number"
                    min={1}
                    max={3650}
                    value={form.duration_days}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, duration_days: Number(event.target.value) }))
                    }
                    disabled={creating}
                    required
                  />
                </div>
                <div className="vh-field">
                  <label className="vh-label" htmlFor="code-uses">
                    每码可用次数
                  </label>
                  <input
                    id="code-uses"
                    className="vh-input"
                    type="number"
                    min={1}
                    max={100000}
                    value={form.max_uses}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, max_uses: Number(event.target.value) }))
                    }
                    disabled={creating}
                    required
                  />
                </div>
                <div className="vh-field">
                  <label className="vh-label" htmlFor="code-count">
                    生成数量
                  </label>
                  <input
                    id="code-count"
                    className="vh-input"
                    type="number"
                    min={1}
                    max={200}
                    value={form.count}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, count: Number(event.target.value) }))
                    }
                    disabled={creating}
                    required
                  />
                  <span className="vh-hint">单次最多 200 个。</span>
                </div>
                <div className="vh-field">
                  <label className="vh-label" htmlFor="code-expiry">
                    兑换截止日期
                  </label>
                  <input
                    id="code-expiry"
                    className="vh-input"
                    type="date"
                    value={form.expires_on}
                    onChange={(event) =>
                      setForm((current) => ({ ...current, expires_on: event.target.value }))
                    }
                    disabled={creating}
                  />
                  <span className="vh-hint">留空表示长期有效。</span>
                </div>
                <div className="vh-field is-wide">
                  <label className="vh-label" htmlFor="code-note">
                    备注
                  </label>
                  <input
                    id="code-note"
                    className="vh-input"
                    value={form.note}
                    onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
                    placeholder="例如：双十一活动 / 小红书渠道"
                    maxLength={200}
                    disabled={creating}
                  />
                </div>
              </div>
              <div className="vh-card-footer">
                <span className="vh-hint">权益：{planLabel("pro")}</span>
                <button type="submit" className="vh-btn vh-btn-primary" disabled={creating}>
                  {creating ? (
                    <>
                      <span className="vh-spinner is-light" />
                      生成中
                    </>
                  ) : (
                    "生成兑换码"
                  )}
                </button>
              </div>
            </form>

            <section className="vh-card">
              <div className="vh-card-header">
                <div>
                  <h2 className="vh-card-title">本次生成</h2>
                  <p className="vh-card-desc">生成后请及时复制，列表可随时查看。</p>
                </div>
                <Icon name="key" size={20} />
              </div>
              {created.length === 0 ? (
                <div className="vh-empty">还没有生成本次兑换码</div>
              ) : (
                <div className="vh-stack">
                  {created.map((code) => (
                    <div className="vh-spread" key={code.id}>
                      <span className="vh-mono">{code.code}</span>
                      <button
                        type="button"
                        className="vh-btn vh-btn-secondary vh-btn-sm"
                        onClick={() => copyText(code.code)}
                      >
                        复制
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          <section className="vh-card" style={{ marginTop: 16 }}>
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">兑换码列表</h2>
                <p className="vh-card-desc">共 {codes?.total ?? 0} 个兑换码。</p>
              </div>
            </div>
            <form
              className="vh-toolbar"
              onSubmit={(event) => {
                event.preventDefault();
                setCodesLoading(true);
                setCodeQuery({ q: codeSearch.trim(), status: codeStatus });
              }}
            >
              <div className="vh-search">
                <input
                  className="vh-input"
                  value={codeSearch}
                  onChange={(event) => setCodeSearch(event.target.value)}
                  placeholder="搜索兑换码或备注"
                  aria-label="搜索兑换码"
                />
              </div>
              <select
                className="vh-select vh-filter"
                value={codeStatus}
                onChange={(event) => {
                  const next = event.target.value as "" | "active" | "disabled";
                  setCodeStatus(next);
                  setCodesLoading(true);
                  setCodeQuery({ q: codeSearch.trim(), status: next });
                }}
                aria-label="筛选兑换码状态"
              >
                <option value="">全部状态</option>
                <option value="active">可用</option>
                <option value="disabled">已停用</option>
              </select>
              <button type="submit" className="vh-btn vh-btn-primary vh-btn-sm" disabled={codesLoading}>
                搜索
              </button>
            </form>

            {codesLoading && !codes ? (
              <div className="vh-loading">
                <span className="vh-spinner" />
                正在加载兑换码…
              </div>
            ) : null}
            {codes && codes.items.length === 0 ? <div className="vh-empty">暂无兑换码</div> : null}
            {codes && codes.items.length > 0 ? (
              <div className="vh-table-wrap">
                <table className="vh-table">
                  <thead>
                    <tr>
                      <th>兑换码</th>
                      <th>权益</th>
                      <th>使用</th>
                      <th>状态</th>
                      <th className="vh-hide-sm">截止</th>
                      <th className="vh-hide-sm">创建人</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {codes.items.map((code) => (
                      <tr key={code.id}>
                        <td>
                          <div className="vh-mono">{code.code}</div>
                          {code.note ? <div className="vh-role-note">{code.note}</div> : null}
                        </td>
                        <td>{code.duration_days} 天</td>
                        <td className="is-secondary">
                          {code.used_count} / {code.max_uses}
                        </td>
                        <td>
                          <span
                            className={`vh-pill ${code.status === "active" ? "is-success" : ""}`}
                          >
                            <span
                              className={`vh-status-dot ${code.status === "active" ? "" : "is-off"}`}
                            />
                            {code.status === "active" ? "可用" : "已停用"}
                          </span>
                        </td>
                        <td className="vh-hide-sm is-tertiary is-nowrap">
                          {code.expires_at ? formatDateTime(code.expires_at) : "长期"}
                        </td>
                        <td className="vh-hide-sm is-tertiary">{code.created_by_email ?? "—"}</td>
                        <td>
                          <button
                            type="button"
                            className={`vh-btn vh-btn-sm ${
                              code.status === "active" ? "vh-btn-danger" : "vh-btn-secondary"
                            }`}
                            onClick={() => void toggleCode(code)}
                            disabled={updatingCode === code.id}
                          >
                            {updatingCode === code.id
                              ? "处理中"
                              : code.status === "active"
                                ? "停用"
                                : "启用"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </section>
        </>
      ) : null}

      {tab === "redemptions" ? (
        <section className="vh-card">
          <div className="vh-card-header">
            <div>
              <h2 className="vh-card-title">兑换记录</h2>
              <p className="vh-card-desc">共 {redemptions?.total ?? 0} 条会员发放记录。</p>
            </div>
          </div>
          <form
            className="vh-toolbar"
            onSubmit={(event) => {
              event.preventDefault();
              setRedemptionQuery(redemptionSearch.trim());
            }}
          >
            <div className="vh-search">
              <input
                className="vh-input"
                value={redemptionSearch}
                onChange={(event) => setRedemptionSearch(event.target.value)}
                placeholder="搜索兑换码、手机号、邮箱或昵称"
                aria-label="搜索兑换记录"
              />
            </div>
            <button type="submit" className="vh-btn vh-btn-primary vh-btn-sm">
              搜索
            </button>
          </form>

          {redemptionsLoading ? (
            <div className="vh-loading">
              <span className="vh-spinner" />
              正在加载兑换记录…
            </div>
          ) : null}
          {!redemptionsLoading && redemptions && redemptions.items.length === 0 ? (
            <div className="vh-empty">暂无兑换记录</div>
          ) : null}
          {redemptions && redemptions.items.length > 0 ? (
            <div className="vh-table-wrap">
              <table className="vh-table">
                <thead>
                  <tr>
                    <th>用户</th>
                    <th>兑换码</th>
                    <th>时长</th>
                    <th>会员到期</th>
                    <th className="vh-hide-sm">来源</th>
                    <th className="vh-hide-sm">时间</th>
                  </tr>
                </thead>
                <tbody>
                  {redemptions.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="vh-user-name">
                          {item.user_display_name ?? item.user_phone ?? item.user_email ?? "—"}
                        </div>
                        <div className="vh-role-note">
                          {item.user_phone ?? item.user_email ?? item.app_user_id}
                        </div>
                      </td>
                      <td className="vh-mono">{item.code ?? "—"}</td>
                      <td>{item.duration_days} 天</td>
                      <td className="is-nowrap">{formatDateTime(item.expires_at)}</td>
                      <td className="vh-hide-sm is-secondary">
                        {membershipSourceLabel(item.source)}
                      </td>
                      <td className="vh-hide-sm is-tertiary is-nowrap">
                        {formatDateTime(item.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      ) : null}

      {tab === "grant" ? (
        <div className="vh-grid-2">
          <section className="vh-card">
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">查找用户</h2>
                <p className="vh-card-desc">按手机号、邮箱或昵称搜索要发放会员的账号。</p>
              </div>
              <Icon name="users" size={20} />
            </div>
            <form className="vh-toolbar" onSubmit={searchUsers}>
              <div className="vh-search">
                <input
                  className="vh-input"
                  value={userSearch}
                  onChange={(event) => setUserSearch(event.target.value)}
                  placeholder="手机号 / 邮箱 / 昵称"
                  aria-label="搜索用户"
                />
              </div>
              <button type="submit" className="vh-btn vh-btn-primary vh-btn-sm" disabled={searchingUsers}>
                {searchingUsers ? "搜索中…" : "搜索"}
              </button>
            </form>

            {userResults && userResults.length === 0 ? (
              <div className="vh-empty">没有找到用户</div>
            ) : null}
            {userResults && userResults.length > 0 ? (
              <div className="vh-table-wrap">
                <table className="vh-table">
                  <thead>
                    <tr>
                      <th>用户</th>
                      <th>状态</th>
                      <th>选择</th>
                    </tr>
                  </thead>
                  <tbody>
                    {userResults.map((user) => (
                      <tr key={user.id}>
                        <td>
                          <div className="vh-user-name">{user.display_name}</div>
                          <div className="vh-role-note vh-mono">
                            {user.phone ?? user.email ?? user.id}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`vh-pill ${user.status === "active" ? "is-success" : "is-danger"}`}
                          >
                            {user.status === "active" ? "正常" : "已停用"}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="vh-btn vh-btn-secondary vh-btn-sm"
                            onClick={() => {
                              setGrantUser(user);
                              setGrantResult(null);
                              setNotice(null);
                            }}
                          >
                            {grantUser?.id === user.id ? "已选择" : "选择"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </section>

          <form className="vh-card" onSubmit={grant}>
            <div className="vh-card-header">
              <div>
                <h2 className="vh-card-title">人工发放会员</h2>
                <p className="vh-card-desc">直接为账号增加 Pro 会员时长，可重复发放叠加。</p>
              </div>
              <Icon name="card" size={20} />
            </div>

            {grantUser ? (
              <div className="vh-kv">
                <div className="vh-kv-row">
                  <span className="vh-kv-label">发放对象</span>
                  <span className="vh-kv-value">{grantUser.display_name}</span>
                </div>
                <div className="vh-kv-row">
                  <span className="vh-kv-label">账号</span>
                  <span className="vh-kv-value vh-mono">
                    {grantUser.phone ?? grantUser.email ?? grantUser.id}
                  </span>
                </div>
              </div>
            ) : (
              <div className="vh-empty">请先在左侧选择一个用户</div>
            )}

            <div className="vh-form-grid" style={{ marginTop: 16 }}>
              <div className="vh-field">
                <label className="vh-label" htmlFor="grant-days">
                  会员天数
                </label>
                <input
                  id="grant-days"
                  className="vh-input"
                  type="number"
                  min={1}
                  max={3650}
                  value={grantDays}
                  onChange={(event) => setGrantDays(Number(event.target.value))}
                  disabled={!grantUser || granting}
                  required
                />
              </div>
              <div className="vh-field">
                <label className="vh-label" htmlFor="grant-note">
                  备注
                </label>
                <input
                  id="grant-note"
                  className="vh-input"
                  value={grantNote}
                  onChange={(event) => setGrantNote(event.target.value)}
                  placeholder="例如：内测奖励"
                  maxLength={200}
                  disabled={!grantUser || granting}
                />
              </div>
            </div>

            {grantResult ? (
              <div className="vh-alert is-success" style={{ marginTop: 16 }}>
                <span className="vh-alert-icon">
                  <Icon name="check" size={16} />
                </span>
                已发放 {grantResult.duration_days} 天，会员有效至{" "}
                {formatDateTime(grantResult.expires_at)}
              </div>
            ) : null}

            <div className="vh-card-footer">
              <span className="vh-hint">操作会写入审计日志</span>
              <button
                type="submit"
                className="vh-btn vh-btn-primary"
                disabled={!grantUser || granting}
              >
                {granting ? (
                  <>
                    <span className="vh-spinner is-light" />
                    发放中
                  </>
                ) : (
                  "发放会员"
                )}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
