/** 内容审核在后台的共用口径：类型、中文标签、三步进度推导。 */

export type ReviewTarget = "display_name" | "avatar";
export type ReviewStatus = "pending" | "approved" | "rejected" | "cancelled";
export type ReviewStage = "keyword" | "aliyun" | "manual" | "done";

export type KeywordHit = {
  word: string;
  category: string;
  level: string;
  mode?: string;
  matched?: string;
};

export type KeywordRuleHit = {
  rule: string;
  category: string;
  level: string;
  matched: string;
};

export type KeywordResult = {
  verdict?: string;
  hits?: KeywordHit[];
  rules?: KeywordRuleHit[];
  allowlisted?: string[];
  /** 这一步没跑：`avatar`（头像走图文，不做文本词库）或 `disabled`（后台关了）。 */
  skipped?: string;
};

export type AliyunResult = {
  risk_level?: string;
  labels?: { label: string; description?: string }[];
  /** 没送阿里云的原因：未配置密钥 / 超预算 / 存储不可公网访问 … */
  skipped?: string;
  /** 已送阿里云但结果拿不到，降级人工的原因。 */
  fallback?: string;
  polls?: number;
  status?: string;
  last_error?: string;
  req_id?: string;
};

export type ManualResult = {
  approved?: boolean;
  reason?: string;
  reviewer_id?: string | null;
};

export type ModerationReview = {
  id: string;
  app_user_id: string;
  display_name: string;
  avatar_url: string | null;
  target: ReviewTarget;
  status: ReviewStatus;
  stage: ReviewStage;
  payload: { text?: string; version?: string };
  baseline: { text?: string; version?: string | null; url?: string | null } | null;
  aliyun_result: AliyunResult | null;
  keyword_result: KeywordResult | null;
  submit_ip: string | null;
  created_at: string;
  decided_at: string | null;
  manual_result: ManualResult | null;
  reviewer_email?: string | null;
};

export type ModerationReviewPage = { total: number; items: ModerationReview[] };

export const TARGET_LABEL: Record<ReviewTarget, string> = {
  display_name: "昵称",
  avatar: "头像",
};

export const REVIEW_STATUS_LABEL: Record<ReviewStatus, string> = {
  pending: "审核中",
  approved: "已通过",
  rejected: "已拒绝",
  cancelled: "已作废",
};

export const STATUS_TONE: Record<ReviewStatus, string> = {
  pending: "is-accent",
  approved: "is-success",
  rejected: "is-danger",
  cancelled: "",
};

export const SKIP_LABEL: Record<string, string> = {
  not_configured: "未配置密钥",
  budget_exceeded: "超预算降级",
  budget_rejected: "超预算拒绝",
  storage_not_public: "存储不可公网访问",
  image_unavailable: "审核配图获取失败",
  service_not_open: "服务未开通",
  disabled: "后台已关闭",
  avatar: "头像不做文本词库",
};

export const RISK_LABEL: Record<string, string> = {
  high: "高风险",
  medium: "中风险",
  low: "低风险",
  none: "无风险",
  unknown: "未判定",
};

/** 阿里云返回的标签名，能翻成中文的都翻，翻不到就原样显示。 */
export const ALIYUN_LABEL_LABEL: Record<string, string> = {
  nonLabel: "无风险标签",
  porn: "色情",
  sexual: "色情",
  political_content: "涉政",
  contraband: "违禁",
  abuse: "辱骂",
  ad: "广告",
  terrorism: "暴恐",
  religion: "宗教",
  violent: "暴力",
  spam: "垃圾信息",
};

export const KEYWORD_CATEGORY_LABEL: Record<string, string> = {
  porn: "色情",
  politics: "涉政",
  illegal: "违禁",
  violence: "暴恐",
  unhealthy: "不良",
  ad: "广告",
  religion: "宗教",
  official: "官方保留",
  abuse: "辱骂",
  custom: "自定义",
};

export function aliyunLabelLabel(label: string): string {
  return ALIYUN_LABEL_LABEL[label] ?? label;
}

export function keywordCategoryLabel(category: string): string {
  return KEYWORD_CATEGORY_LABEL[category] ?? category;
}

export function riskLabel(level: string): string {
  return RISK_LABEL[level] ?? level;
}

export type StepState = "pass" | "warn" | "block" | "skip" | "active" | "wait";

export type ReviewStep = {
  key: "keyword" | "aliyun" | "manual";
  title: string;
  state: StepState;
  detail: string;
};

export const STEP_STATE_LABEL: Record<StepState, string> = {
  pass: "通过",
  warn: "留意",
  block: "拦截",
  skip: "未执行",
  active: "进行中",
  wait: "待开始",
};

function keywordStep(item: ModerationReview): ReviewStep {
  const base = { key: "keyword" as const, title: "本地词库" };
  const result = item.keyword_result;

  if (item.target === "avatar") {
    return { ...base, state: "skip", detail: "头像走图文审核，这一步不适用" };
  }
  if (!result) {
    // 0.0.24 之前的单子没落这一步的结果，如实说明而不是留空。
    return { ...base, state: "skip", detail: "这条提交未记录本地规则结果" };
  }
  if (result.skipped) {
    return { ...base, state: "skip", detail: SKIP_LABEL[result.skipped] ?? result.skipped };
  }

  const hits = result.hits ?? [];
  const rules = result.rules ?? [];
  if (hits.length === 0 && rules.length === 0) {
    const allow = result.allowlisted?.length
      ? `（${result.allowlisted.length} 个词在白名单内已放行）`
      : "";
    return { ...base, state: "pass", detail: `未命中词库${allow}` };
  }

  const blocked = hits.some((hit) => hit.level === "block") || rules.some((r) => r.level === "block");
  const parts = [
    ...hits.slice(0, 3).map((hit) => `${hit.word}（${keywordCategoryLabel(hit.category)}）`),
    ...rules.slice(0, 2).map((rule) => `${rule.rule}：${rule.matched}`),
  ];
  return {
    ...base,
    state: blocked ? "block" : "warn",
    detail: `命中 ${parts.join("、")}${blocked ? "，直接拒绝" : "，继续送阿里云"}`,
  };
}

function aliyunStep(item: ModerationReview): ReviewStep {
  const base = { key: "aliyun" as const, title: "阿里云多模态" };
  const result = item.aliyun_result;

  if (result?.skipped) {
    return { ...base, state: "skip", detail: SKIP_LABEL[result.skipped] ?? result.skipped };
  }
  if (!result) {
    if (item.status !== "pending" && item.manual_result?.approved !== undefined) {
      return { ...base, state: "skip", detail: "本次提交未经过阿里云" };
    }
    return { ...base, state: "skip", detail: "未开启或未提交到阿里云" };
  }
  if (result.fallback) {
    return { ...base, state: "warn", detail: `未取到结果，转人工：${result.fallback}` };
  }
  if (result.risk_level) {
    const labels = (result.labels ?? [])
      .map((label) => aliyunLabelLabel(label.label))
      .filter((label) => label !== "无风险标签");
    const suffix = labels.length ? ` · ${labels.slice(0, 4).join("、")}` : "";
    const state: StepState =
      result.risk_level === "high" ? "block" : result.risk_level === "medium" ? "warn" : "pass";
    return { ...base, state, detail: `${riskLabel(result.risk_level)}${suffix}` };
  }
  if (item.stage === "aliyun") {
    return {
      ...base,
      state: "active",
      detail: `已提交，等待结果（已轮询 ${result.polls ?? 0} 次）`,
    };
  }
  return { ...base, state: "active", detail: "已提交，等待结果" };
}

function manualStep(item: ModerationReview): ReviewStep {
  const base = { key: "manual" as const, title: "人工复核" };
  const result = item.manual_result;
  const reviewer = item.reviewer_email ? ` · ${item.reviewer_email}` : "";

  if (result?.approved === true) {
    return { ...base, state: "pass", detail: `人工通过${reviewer}` };
  }
  if (result?.approved === false) {
    const reason = result.reason ? `：${result.reason}` : "";
    return { ...base, state: "block", detail: `人工拒绝${reason}${reviewer}` };
  }

  if (item.stage === "manual" && item.status === "pending") {
    return { ...base, state: "active", detail: "已进入人工队列，等待处理" };
  }
  if (item.status === "cancelled") {
    const reason = result?.reason === "superseded" ? "用户重新提交，旧单作废" : "已作废";
    return { ...base, state: "skip", detail: reason };
  }
  if (item.stage === "aliyun") {
    return { ...base, state: "wait", detail: "阿里云有结论后如仍需人工才会进入" };
  }
  if (item.status === "approved") {
    return { ...base, state: "skip", detail: "前面已判定通过，无需人工" };
  }
  if (item.status === "rejected") {
    return { ...base, state: "block", detail: "前面已判定拒绝，无需人工" };
  }
  return { ...base, state: "wait", detail: "尚未进入" };
}

/** 三步进度：本地词库 → 阿里云多模态 → 人工复核。 */
export function reviewSteps(item: ModerationReview): ReviewStep[] {
  return [keywordStep(item), aliyunStep(item), manualStep(item)];
}

/** 当前停在哪一步（用于列表里一句话概括）。 */
export function reviewProgressText(item: ModerationReview): string {
  if (item.status === "approved") {
    return `已通过 · ${item.reviewer_email ? "人工" : "自动"}生效`;
  }
  if (item.status === "rejected") {
    const reason = item.manual_result?.reason;
    return reason ? `已拒绝 · ${reason}` : "已拒绝";
  }
  if (item.status === "cancelled") {
    return item.manual_result?.reason === "superseded" ? "已作废 · 用户重新提交" : "已作废";
  }
  if (item.stage === "manual") {
    return "等待人工处理";
  }
  if (item.stage === "aliyun") {
    return "等待阿里云结果，通常 1 分钟内落定";
  }
  return "刚刚提交，正在跑本地规则";
}
