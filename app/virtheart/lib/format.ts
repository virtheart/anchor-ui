const ROLE_LABELS: Record<string, string> = {
  superadmin: "超级管理员",
  admin: "管理员",
  support: "客服",
  analyst: "分析员",
  moderator: "审核员",
};

const ACTION_LABELS: Record<string, string> = {
  // 登录 / 管理员
  "auth.login": "登录",
  "auth.logout": "退出登录",
  "auth.login_failed": "登录失败",
  "admin.create": "创建管理员",
  "admin.update": "更新管理员",
  "admin.delete": "删除管理员",
  "admin.password_reset": "重置管理员密码",
  "cli.admin.created": "命令行创建管理员",
  "cli.admin.password_reset": "命令行重置管理员密码",
  // 邮件 / 短信 / 存储
  "settings.email.updated": "更新邮件设置",
  "settings.email.test_sent": "测试邮件已发送",
  "settings.email.test_failed": "测试邮件发送失败",
  "cli.settings.email.updated": "命令行更新邮件设置",
  "cli.settings.email.test_sent": "命令行测试邮件已发送",
  "settings.sms.updated": "更新短信设置",
  "settings.sms.test_sent": "测试短信已发送",
  "settings.sms.test_failed": "测试短信发送失败",
  "settings.storage.updated": "更新存储设置",
  "settings.storage.tested": "测试存储连接",
  "settings.storage.test_failed": "测试存储连接失败",
  // 第三方登录
  "settings.oauth.updated": "更新小米登录设置",
  "settings.alipay.updated": "更新支付宝登录设置",
  "settings.douyin.updated": "更新抖音登录设置",
  "settings.wechat.updated": "更新微信登录设置",
  "settings.getui.updated": "更新个推推送设置",
  "settings.auth.updated": "更新认证策略",
  "settings.assistant.updated": "更新 AI 助手设置",
  "settings.assistant.tested": "测试 AI 助手",
  "settings.free_limits.updated": "更新免费权益设置",
  // App 用户
  "app_user.disabled": "停用 App 用户",
  "app_user.enabled": "恢复 App 用户",
  "app_user.cohort.updated": "调整用户分组",
  "app_user.identity.unbound": "解绑用户第三方账号",
  "app_user.sessions.revoked": "撤销用户登录会话",
  "app_feedback.updated": "处理意见反馈",
  // 会员 / 兑换码
  "membership.codes_created": "生成兑换码",
  "membership.code_updated": "更新兑换码",
  "membership.manual_grant": "人工发放会员",
  "billing.sync_order": "同步支付订单",
  // 版本 / 推送
  "app_release.create": "上传 App 版本",
  "app_release.update": "更新 App 版本",
  "app_release.delete": "删除 App 版本",
  "push.campaign.sent": "发送推送活动",
  "push.test": "发送测试推送",
  // 内容审核
  "settings.moderation.updated": "更新内容审核设置",
  "settings.moderation.tested": "测试内容审核鉴权",
  "moderation.review.decided": "人工判定审核单",
  "moderation.keywords.created": "新增审核词库词条",
  "moderation.keywords.imported": "批量导入审核词库",
  // 系统
  "search.reindex": "重建搜索索引",
  "system.backup": "执行数据备份",
};

/** 审计对象类型 -> 中文名，表头「对象」列展示用。 */
const TARGET_TYPE_LABELS: Record<string, string> = {
  admin_user: "管理员",
  app_user: "App 用户",
  app_feedback: "意见反馈",
  app_release: "App 版本",
  app_settings: "应用设置",
  assistant: "AI 助手设置",
  billing_order: "支付订单",
  content_reviews: "内容审核单",
  email: "邮件设置",
  getui: "个推设置",
  moderation: "内容审核",
  moderation_keywords: "审核词库",
  phone: "短信设置",
  push_campaign: "推送活动",
  redemption_code: "兑换码",
  search_index: "搜索索引",
  storage: "存储设置",
  backup: "数据备份",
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

/** 把审计日志里的 target_type 翻成中文，未知类型原样显示。 */
export function targetTypeLabel(targetType: string | null | undefined): string {
  if (!targetType) {
    return "系统";
  }
  return TARGET_TYPE_LABELS[targetType] ?? targetType;
}

/** 结合 action 给目标一个更具体、能直接看懂的中文名。 */
export function auditTargetLabel(
  action: string,
  targetType: string | null | undefined,
  targetId: string | null | undefined,
): string {
  const type = targetTypeLabel(targetType);
  // 具体对象带类型前缀，读日志时不用猜这串 ID 是什么。
  if (type !== "系统" && type !== "应用设置") {
    const id = targetId ? targetId.slice(0, 8) : "—";
    return `${type} · ${id}`;
  }
  return targetId ?? type;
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
