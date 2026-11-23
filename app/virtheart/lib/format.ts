const ROLE_LABELS: Record<string, string> = {
  superadmin: "超级管理员",
  admin: "管理员",
  support: "客服",
  analyst: "分析员",
  moderator: "审核员",
};

const ACTION_LABELS: Record<string, string> = {
  "auth.login": "登录",
  "auth.logout": "退出登录",
  "auth.login_failed": "登录失败",
  "settings.email.updated": "更新邮件设置",
  "settings.email.test_sent": "测试邮件已发送",
  "settings.email.test_failed": "测试邮件发送失败",
  "settings.sms.updated": "更新短信设置",
  "settings.sms.test_sent": "测试短信已发送",
  "settings.sms.test_failed": "测试短信发送失败",
  "settings.oauth.updated": "更新小米登录设置",
  "settings.alipay.updated": "更新支付宝登录设置",
  "settings.douyin.updated": "更新抖音登录设置",
  "settings.wechat.updated": "更新微信登录设置",
  "settings.auth.updated": "更新认证策略",
  "app_user.disabled": "停用 App 用户",
  "app_user.enabled": "恢复 App 用户",
  "app_user.cohort.updated": "调整用户分组",
  "app_user.identity.unbound": "解绑用户第三方账号",
  "app_feedback.updated": "处理意见反馈",
  "membership.codes_created": "生成兑换码",
  "membership.code_updated": "更新兑换码",
  "membership.manual_grant": "人工发放会员",
  "app_release.create": "上传 App 版本",
  "app_release.update": "更新 App 版本",
  "app_release.delete": "删除 App 版本",
  "search.reindex": "重建搜索索引",
  "cli.admin.created": "CLI 创建管理员",
  "cli.admin.password_reset": "CLI 重置密码",
  "cli.settings.email.updated": "CLI 更新邮件设置",
  "cli.settings.email.test_sent": "CLI 测试邮件已发送",
};

const FEEDBACK_STATUS_LABELS: Record<string, string> = {
  open: "待处理",
  in_progress: "处理中",
  resolved: "已解决",
  closed: "已关闭",
};

const FEEDBACK_CATEGORY_LABELS: Record<string, string> = {
  bug: "问题反馈",
  idea: "功能建议",
  other: "其他",
};

const MEMBERSHIP_SOURCE_LABELS: Record<string, string> = {
  code: "兑换码",
  manual: "人工发放",
  system: "系统发放",
};

export function feedbackStatusLabel(status: string): string {
  return FEEDBACK_STATUS_LABELS[status] ?? status;
}

export function feedbackCategoryLabel(category: string): string {
  return FEEDBACK_CATEGORY_LABELS[category] ?? category;
}

export function membershipSourceLabel(source: string): string {
  return MEMBERSHIP_SOURCE_LABELS[source] ?? source;
}

export function planLabel(plan: string): string {
  return plan === "pro" ? "Pro 会员" : plan;
}

const IDENTITY_PROVIDER_LABELS: Record<string, string> = {
  wechat: "微信",
  alipay: "支付宝",
  douyin: "抖音",
};

export function identityProviderLabel(provider: string): string {
  return IDENTITY_PROVIDER_LABELS[provider] ?? provider;
}

export function formatPercent(rate: number | null | undefined): string {
  if (rate === null || rate === undefined) {
    return "—";
  }
  return `${Math.round(rate * 1000) / 10}%`;
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) {
    return "—";
  }
  return new Intl.NumberFormat("zh-CN").format(value);
}

export function roleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role;
}

export function actionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action;
}

export function isFailedAction(action: string): boolean {
  return action.includes("failed");
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function formatTime(value: string | null | undefined): string {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "—";
  }
  return new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function initialOf(name: string, email: string): string {
  const source = name.trim() || email.trim();
  return source ? source.slice(0, 1).toUpperCase() : "A";
}
