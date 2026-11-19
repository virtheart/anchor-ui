"use client";

import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../../components/icons";
import {
  apiJson,
  type AlipaySettings,
  type AuthSettings,
  type DouyinSettings,
  type OAuthSettings,
  type WeChatSettings,
} from "../../../lib/api";
import { AlipaySection } from "./alipay-section";
import { AuthPolicySection } from "./auth-policy-section";
import { DouyinSection } from "./douyin-section";
import { WechatSection } from "./wechat-section";
import { XiaomiSection } from "./xiaomi-section";

type TabKey = "xiaomi" | "alipay" | "douyin" | "wechat" | "policy";

const TABS: { key: TabKey; label: string }[] = [
  { key: "xiaomi", label: "小米一键登录" },
  { key: "alipay", label: "支付宝" },
  { key: "douyin", label: "抖音" },
  { key: "wechat", label: "微信" },
  { key: "policy", label: "登录策略" },
];

type ProviderCard = {
  tab: TabKey;
  name: string;
  mark: string;
  tint: string;
  status: string;
  tone: "success" | "warn" | "off" | "muted";
  detail: string;
};

function providerCards(
  xiaomi: OAuthSettings | null,
  alipay: AlipaySettings | null,
  douyin: DouyinSettings | null,
  wechat: WeChatSettings | null,
): ProviderCard[] {
  return [
    {
      tab: "xiaomi",
      name: "小米账号",
      mark: "米",
      tint: "is-xiaomi",
      status: !xiaomi ? "加载中" : xiaomi.enabled ? "已启用" : "未启用",
      tone: !xiaomi ? "muted" : xiaomi.configured ? "success" : xiaomi.enabled ? "warn" : "off",
      detail: xiaomi?.app_id ? `AppID ${xiaomi.app_id}` : "尚未填写 AppID",
    },
    {
      tab: "alipay",
      name: "支付宝",
      mark: "支",
      tint: "is-alipay",
      status: !alipay ? "加载中" : alipay.enabled ? "已启用" : "未启用",
      tone: !alipay ? "muted" : alipay.configured ? "success" : alipay.enabled ? "warn" : "off",
      detail: alipay?.app_id ? `App ID ${alipay.app_id}` : "尚未填写 App ID",
    },
    {
      tab: "douyin",
      name: "抖音",
      mark: "抖",
      tint: "is-douyin",
      status: !douyin ? "加载中" : douyin.enabled ? "已启用" : "未启用",
      tone: !douyin ? "muted" : douyin.configured ? "success" : douyin.enabled ? "warn" : "off",
      detail: douyin?.client_key ? `Client Key ${douyin.client_key}` : "尚未填写 Client Key",
    },
    {
      tab: "wechat",
      name: "微信",
      mark: "微",
      tint: "is-wechat",
      status: !wechat ? "加载中" : wechat.enabled ? "已启用" : "未启用",
      tone: !wechat ? "muted" : wechat.configured ? "success" : wechat.enabled ? "warn" : "off",
      detail: wechat?.app_id ? `AppID ${wechat.app_id}` : "尚未填写 AppID",
    },
  ];
}

function SectionLoading({ label, onReload }: { label: string; onReload: () => void }) {
  return (
    <div className="vh-card">
      <div className="vh-loading">
        <span className="vh-spinner" />
        正在加载{label}…
      </div>
      <div style={{ marginTop: 12 }}>
        <button type="button" className="vh-btn vh-btn-secondary vh-btn-sm" onClick={onReload}>
          重新加载
        </button>
      </div>
    </div>
  );
}

export default function LoginSettingsPage() {
  const [tab, setTab] = useState<TabKey>("xiaomi");
  const [refreshSeq, setRefreshSeq] = useState(0);
  const [xiaomi, setXiaomi] = useState<OAuthSettings | null>(null);
  const [alipay, setAlipay] = useState<AlipaySettings | null>(null);
  const [douyin, setDouyin] = useState<DouyinSettings | null>(null);
  const [wechat, setWechat] = useState<WeChatSettings | null>(null);
  const [auth, setAuth] = useState<AuthSettings | null>(null);
  const [loadError, setLoadError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setRefreshing(true);
    const [xiaomiResult, alipayResult, douyinResult, wechatResult, authResult] =
      await Promise.allSettled([
        apiJson<OAuthSettings>("/api/admin/settings/oauth"),
        apiJson<AlipaySettings>("/api/admin/settings/alipay"),
        apiJson<DouyinSettings>("/api/admin/settings/douyin"),
        apiJson<WeChatSettings>("/api/admin/settings/wechat"),
        apiJson<AuthSettings>("/api/admin/settings/auth"),
      ]);
    if (xiaomiResult.status === "fulfilled") {
      setXiaomi(xiaomiResult.value);
    }
    if (alipayResult.status === "fulfilled") {
      setAlipay(alipayResult.value);
    }
    if (douyinResult.status === "fulfilled") {
      setDouyin(douyinResult.value);
    }
    if (wechatResult.status === "fulfilled") {
      setWechat(wechatResult.value);
    }
    if (authResult.status === "fulfilled") {
      setAuth(authResult.value);
    }
    const failed = [xiaomiResult, alipayResult, douyinResult, wechatResult, authResult].find(
      (result) => result.status === "rejected",
    );
    setLoadError(
      failed && failed.status === "rejected"
        ? failed.reason instanceof Error
          ? failed.reason.message
          : "部分登录配置加载失败"
        : "",
    );
    setRefreshSeq((current) => current + 1);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([
      apiJson<OAuthSettings>("/api/admin/settings/oauth"),
      apiJson<AlipaySettings>("/api/admin/settings/alipay"),
      apiJson<DouyinSettings>("/api/admin/settings/douyin"),
      apiJson<WeChatSettings>("/api/admin/settings/wechat"),
      apiJson<AuthSettings>("/api/admin/settings/auth"),
    ]).then(([xiaomiResult, alipayResult, douyinResult, wechatResult, authResult]) => {
      if (cancelled) {
        return;
      }
      if (xiaomiResult.status === "fulfilled") {
        setXiaomi(xiaomiResult.value);
      }
      if (alipayResult.status === "fulfilled") {
        setAlipay(alipayResult.value);
      }
      if (douyinResult.status === "fulfilled") {
        setDouyin(douyinResult.value);
      }
      if (wechatResult.status === "fulfilled") {
        setWechat(wechatResult.value);
      }
      if (authResult.status === "fulfilled") {
        setAuth(authResult.value);
      }
      setRefreshing(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const cards = providerCards(xiaomi, alipay, douyin, wechat);

  return (
    <>
      <div className="vh-page-header">
        <div className="vh-page-heading">
          <h1 className="vh-page-title">登录与第三方</h1>
          <p className="vh-page-subtitle">
            小米、支付宝、抖音与微信登录统一在这里配置，另有手机号/邮箱验证码与密码策略。
          </p>
        </div>
        <div className="vh-actions">
          <button
            type="button"
            className="vh-btn vh-btn-secondary vh-btn-sm"
            onClick={() => void load()}
            disabled={refreshing}
          >
            <Icon name="refresh" size={15} />
            {refreshing ? "刷新中…" : "刷新"}
          </button>
        </div>
      </div>

      {loadError ? (
        <div className="vh-alert is-danger is-page" role="alert">
          <span className="vh-alert-icon">
            <Icon name="alert" size={16} />
          </span>
          {loadError}
        </div>
      ) : null}

      <div className="vh-provider-strip">
        {cards.map((card) => (
          <button
            key={card.tab}
            type="button"
            className={`vh-provider-tile ${tab === card.tab ? "is-active" : ""}`}
            onClick={() => setTab(card.tab)}
          >
            <span className={`vh-brand-tile ${card.tint}`}>{card.mark}</span>
            <span className="vh-provider-main">
              <span className="vh-provider-name">{card.name}</span>
              <span className="vh-provider-detail">{card.detail}</span>
            </span>
            <span className={`vh-provider-badge is-${card.tone}`}>
              <span className={`vh-status-dot ${card.tone === "success" ? "" : "is-off"}`} />
              {card.status}
            </span>
          </button>
        ))}
      </div>

      <div className="vh-tabs" role="tablist" aria-label="登录配置分类">
        {TABS.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`vh-tab ${tab === item.key ? "is-active" : ""}`}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "xiaomi" ? (
        xiaomi ? (
          <XiaomiSection
            key={`xiaomi-${refreshSeq}`}
            settings={xiaomi}
            onSaved={(next) => setXiaomi(next)}
          />
        ) : (
          <SectionLoading label="小米登录配置" onReload={() => void load()} />
        )
      ) : null}
      {tab === "alipay" ? (
        alipay ? (
          <AlipaySection
            key={`alipay-${refreshSeq}`}
            settings={alipay}
            onSaved={(next) => setAlipay(next)}
          />
        ) : (
          <SectionLoading label="支付宝配置" onReload={() => void load()} />
        )
      ) : null}
      {tab === "douyin" ? (
        douyin ? (
          <DouyinSection
            key={`douyin-${refreshSeq}`}
            settings={douyin}
            onSaved={(next) => setDouyin(next)}
          />
        ) : (
          <SectionLoading label="抖音配置" onReload={() => void load()} />
        )
      ) : null}
      {tab === "wechat" ? (
        wechat ? (
          <WechatSection
            key={`wechat-${refreshSeq}`}
            settings={wechat}
            onSaved={(next) => setWechat(next)}
          />
        ) : (
          <SectionLoading label="微信配置" onReload={() => void load()} />
        )
      ) : null}
      {tab === "policy" ? (
        auth ? (
          <AuthPolicySection
            key={`policy-${refreshSeq}`}
            settings={auth}
            onSaved={(next) => setAuth(next)}
          />
        ) : (
          <SectionLoading label="登录策略" onReload={() => void load()} />
        )
      ) : null}
    </>
  );
}
