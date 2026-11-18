"use client";

import { Icon } from "../../../components/icons";

export function WechatSection() {
  return (
    <div className="vh-grid-2">
      <section className="vh-card">
        <div className="vh-card-header">
          <div>
            <h2 className="vh-card-title">微信登录</h2>
            <p className="vh-card-desc">
              微信开放平台移动应用已创建，当前处于审核/未上架状态，暂不开放配置。
            </p>
          </div>
          <span className="vh-pill">
            <span className="vh-status-dot is-off" />
            未接入
          </span>
        </div>
        <div className="vh-kv">
          <div className="vh-kv-row">
            <span className="vh-kv-label">平台应用</span>
            <span className="vh-kv-value">已创建，未上架应用市场</span>
          </div>
          <div className="vh-kv-row">
            <span className="vh-kv-label">状态</span>
            <span className="vh-kv-value">审核中</span>
          </div>
          <div className="vh-kv-row">
            <span className="vh-kv-label">App 端 SDK</span>
            <span className="vh-kv-value">fluwx，待审核通过后接入</span>
          </div>
          <div className="vh-kv-row">
            <span className="vh-kv-label">后台接口</span>
            <span className="vh-kv-value">待开发：授权码换取 openid / unionid</span>
          </div>
        </div>
        <p className="vh-hint" style={{ marginTop: 12 }}>
          审核通过并完成 AppSecret 申领后，这里会出现与小米、支付宝一致的启用开关和凭证表单。
        </p>
      </section>

      <section className="vh-card">
        <div className="vh-card-header">
          <div>
            <h2 className="vh-card-title">接入顺序</h2>
            <p className="vh-card-desc">与支付宝、抖音保持同一条链路。</p>
          </div>
          <Icon name="key" size={20} />
        </div>
        <div className="vh-kv">
          <div className="vh-kv-row">
            <span className="vh-kv-label">1. 平台审核</span>
            <span className="vh-kv-value">微信开放平台移动应用审核通过并上架后申领 AppSecret</span>
          </div>
          <div className="vh-kv-row">
            <span className="vh-kv-label">2. 凭证保存</span>
            <span className="vh-kv-value">AppID / AppSecret 加密入库，后台不回显</span>
          </div>
          <div className="vh-kv-row">
            <span className="vh-kv-label">3. 客户端</span>
            <span className="vh-kv-value">fluwx 发起授权，回调获取一次性 code</span>
          </div>
          <div className="vh-kv-row">
            <span className="vh-kv-label">4. 服务端</span>
            <span className="vh-kv-value vh-mono">POST /api/auth/oauth/wechat/login</span>
          </div>
        </div>
      </section>
    </div>
  );
}
