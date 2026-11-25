export type Admin = {
  id: string;
  email: string;
  display_name: string;
  role: string;
  last_login_at: string | null;
};

export type MeResponse = {
  admin: Admin;
  session_expires_at: string;
};

export type EmailSettings = {
  enabled: boolean;
  host: string;
  port: number;
  security: "ssl" | "starttls" | "none";
  username: string;
  from_name: string;
  from_address: string;
  reply_to: string | null;
  timeout_seconds: number;
  feedback_recipient: string | null;
  password_set: boolean;
  updated_at: string | null;
};

export type EmailSettingsPayload = {
  enabled: boolean;
  host: string;
  port: number;
  security: "ssl" | "starttls" | "none";
  username: string;
  password?: string;
  from_name: string;
  from_address: string;
  reply_to: string | null;
  timeout_seconds: number;
  feedback_recipient: string | null;
  clear_password?: boolean;
};

export type EmailTestResult = {
  status: "sent";
  message: string;
  outbox_id: string;
  to: string;
};

export type StorageSettings = {
  enabled: boolean;
  endpoint: string;
  bucket: string;
  region: string;
  access_key: string;
  force_path_style: boolean;
  key_prefix: string;
  signed_url_ttl_seconds: number;
  upload_max_mb: number;
  avatar_max_mb: number;
  secret_set: boolean;
  secret_source: "database" | "environment" | "none";
  configured: boolean;
  updated_at: string | null;
};

export type StorageSettingsPayload = {
  enabled: boolean;
  endpoint: string;
  bucket: string;
  region: string;
  access_key: string;
  secret_key?: string;
  force_path_style: boolean;
  key_prefix: string;
  signed_url_ttl_seconds: number;
  upload_max_mb: number;
  avatar_max_mb: number;
};

export type StorageTestResult = {
  status: "ok";
  message: string;
  bucket: string;
  signed_url_ttl_seconds: number;
  bucket_private: boolean | null;
  latency_ms: number;
};

export type AssistantSettings = {
  enabled: boolean;
  base_url: string;
  model: string;
  timeout_seconds: number;
  free_daily_limit: number;
  pro_daily_limit: number;
  api_key_set: boolean;
  api_key_source: "database" | "environment" | "none";
  configured: boolean;
  updated_at: string | null;
};

export type AssistantSettingsPayload = {
  enabled: boolean;
  base_url: string;
  model: string;
  timeout_seconds: number;
  free_daily_limit: number;
  pro_daily_limit: number;
  api_key?: string;
};

export type AssistantTestResult = {
  status: "ok";
  message: string;
  model: string;
  model_count: number;
  latency_ms: number;
};

export type AssistantModelOption = {
  id: string;
  name: string;
};

export type AssistantModelList = {
  models: AssistantModelOption[];
  latency_ms: number;
};

export type AssistantModelsPayload = {
  base_url?: string;
  api_key?: string;
};

export type SmsTemplate = {
  key: string;
  label: string;
  description: string;
  code: string;
  variables: string[];
  default_code: string;
};

export type SmsSettings = {
  enabled: boolean;
  endpoint: string;
  access_key_id: string;
  sign_name: string;
  templates: SmsTemplate[];
  secret_set: boolean;
  updated_at: string | null;
};

export type SmsSettingsPayload = {
  enabled: boolean;
  endpoint: string;
  access_key_id: string;
  access_key_secret?: string;
  sign_name: string;
  templates: Record<string, string>;
  clear_access_key_secret?: boolean;
};

export type SmsTestResult = {
  status: "sent";
  message: string;
  to: string;
};

export type OAuthSettings = {
  enabled: boolean;
  app_id: string;
  secret_set: boolean;
  configured: boolean;
  updated_at: string | null;
};

export type OAuthSettingsPayload = {
  enabled: boolean;
  app_id: string;
  app_secret?: string;
  clear_app_secret?: boolean;
};

export type AlipaySettings = {
  enabled: boolean;
  payment_enabled: boolean;
  sandbox: boolean;
  app_id: string;
  pid: string;
  alipay_public_key: string;
  private_key_set: boolean;
  configured: boolean;
  payment_configured: boolean;
  notify_url: string;
  updated_at: string | null;
};

export type AlipaySettingsPayload = {
  enabled: boolean;
  payment_enabled: boolean;
  sandbox: boolean;
  app_id: string;
  pid: string;
  alipay_public_key: string;
  app_private_key?: string;
  clear_app_private_key?: boolean;
};

export type DouyinSettings = {
  enabled: boolean;
  client_key: string;
  secret_set: boolean;
  configured: boolean;
  updated_at: string | null;
};

export type DouyinSettingsPayload = {
  enabled: boolean;
  client_key: string;
  client_secret?: string;
  clear_client_secret?: boolean;
};

export type WeChatSettings = {
  enabled: boolean;
  app_id: string;
  universal_link: string;
  secret_set: boolean;
  configured: boolean;
  updated_at: string | null;
};

export type WeChatSettingsPayload = {
  enabled: boolean;
  app_id: string;
  universal_link: string;
  app_secret?: string;
  clear_app_secret?: boolean;
};

export type AuthSettings = {
  sms_login_enabled: boolean;
  sms_reset_enabled: boolean;
  password_min_length: number;
  password_max_length: number;
  password_require_letter: boolean;
  password_require_digit: boolean;
  password_require_symbol: boolean;
  updated_at: string | null;
};

export type AuthSettingsPayload = Omit<AuthSettings, "updated_at">;

export type AppUser = {
  id: string;
  phone: string | null;
  email: string | null;
  display_name: string;
  avatar_url: string | null;
  status: "active" | "disabled";
  cohort: "standard" | "beta";
  last_login_at: string | null;
  registration_ip: string | null;
  created_at: string;
  active_sessions: number;
};

export type AppUserList = {
  items: AppUser[];
  total: number;
};

export type AuditLog = {
  id: number;
  admin_user_id: string | null;
  admin_email: string | null;
  action: string;
  target_type: string | null;
  target_id: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  ip: string | null;
  created_at: string;
};

export type AuditLogList = {
  items: AuditLog[];
  total: number;
};

export type OverviewUsers = {
  total: number;
  active: number;
  disabled: number;
  new_today: number;
  new_7d: number;
  pro: number;
  pro_lifetime: number;
};

export type OverviewRevenueDay = {
  date: string;
  orders: number;
  amount_cents: number;
};

export type OverviewProductSales = {
  product_code: string;
  product_name: string;
  orders: number;
  amount_cents: number;
};

export type OverviewBilling = {
  paid_orders: number;
  paid_amount_cents: number;
  today_orders: number;
  today_amount_cents: number;
  pending_orders: number;
  failed_orders: number;
  trend: OverviewRevenueDay[];
  products: OverviewProductSales[];
};

export type OverviewAssistant = {
  calls_today: number;
  users_today: number;
  calls_7d: number;
  free_daily_limit: number;
  pro_daily_limit: number;
};

export type OverviewFeedback = {
  open: number;
  in_progress: number;
  resolved_7d: number;
};

export type OverviewRelease = {
  platform: "android" | "ios";
  version_label: string;
  created_at: string;
  download_count: number;
};

export type OverviewServices = {
  email: boolean;
  alipay_payment: boolean;
  storage: boolean;
  assistant: boolean;
  push: boolean;
};

export type Overview = {
  admin_count: number;
  active_admin_count: number;
  users: OverviewUsers;
  billing: OverviewBilling;
  assistant: OverviewAssistant;
  feedback: OverviewFeedback;
  releases: OverviewRelease[];
  services: OverviewServices;
  email: {
    pending: number;
    sending: number;
    sent: number;
    failed: number;
  };
  email_configured: boolean;
  email_host: string;
  email_from_address: string;
  audit_events_7d: number;
  recent_audits: AuditLog[];
};

export type FeedbackStatus = "open" | "in_progress" | "resolved" | "closed";
export type FeedbackCategory = "bug" | "idea" | "other";

export type FeedbackItem = {
  id: string;
  app_user_id: string;
  user_display_name: string | null;
  user_phone: string | null;
  user_email: string | null;
  category: FeedbackCategory;
  content: string;
  contact: string | null;
  page: string | null;
  app_version: string | null;
  platform: string | null;
  status: FeedbackStatus;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
  resolved_at: string | null;
};

export type FeedbackList = {
  items: FeedbackItem[];
  total: number;
  counts: Record<FeedbackStatus, number>;
};

export type RedemptionCode = {
  id: string;
  code: string;
  plan: string;
  duration_days: number;
  max_uses: number;
  used_count: number;
  status: "active" | "disabled";
  expires_at: string | null;
  note: string | null;
  created_by_admin_id: string | null;
  created_by_email: string | null;
  created_at: string;
};

export type RedemptionCodeList = {
  items: RedemptionCode[];
  total: number;
};

export type RedemptionItem = {
  id: string;
  code: string | null;
  app_user_id: string;
  user_display_name: string | null;
  user_phone: string | null;
  user_email: string | null;
  plan: string;
  duration_days: number;
  expires_at: string;
  source: string;
  created_by_admin_id: string | null;
  created_at: string;
};

export type RedemptionList = {
  items: RedemptionItem[];
  total: number;
};

export type MembershipGrant = {
  app_user_id: string;
  plan: string;
  expires_at: string;
  duration_days: number;
};

export type MetricRange = {
  days: number;
  start: string;
  end: string;
  timezone: string;
};

export type DailyMetric = {
  date: string;
  new_users: number;
  active_users: number;
  tasks_created: number;
  tasks_completed: number;
  focus_sessions: number;
  focus_minutes: number;
};

export type RetentionBucket = {
  eligible: number;
  retained: number;
  rate: number | null;
};

export type CohortRow = {
  date: string;
  size: number;
  d1: number | null;
  d7: number | null;
  d30: number | null;
};

export type MetricsResponse = {
  range: MetricRange;
  totals: {
    users_total: number;
    users_disabled: number;
    new_users: number;
    dau: number;
    wau: number;
    mau: number;
    tasks_created: number;
    tasks_completed: number;
    focus_sessions: number;
    focus_minutes: number;
  };
  daily: DailyMetric[];
  retention: {
    d1: RetentionBucket;
    d7: RetentionBucket;
    d30: RetentionBucket;
  };
  cohorts: CohortRow[];
};

export type FunnelStep = {
  key: string;
  count: number;
  rate: number | null;
};

export type FunnelResponse = {
  range: MetricRange;
  totals: {
    signup: number;
    onboarding: number;
    first_task: number;
    first_completion: number;
    first_focus: number;
    assistant_used: number;
  };
  steps: FunnelStep[];
  daily: {
    date: string;
    signup: number;
    onboarding: number;
    first_task: number;
    first_completion: number;
  }[];
};

export type AssistantUsage = {
  range: MetricRange;
  totals: {
    calls: number;
    deepseek_calls: number;
    heuristic_calls: number;
    users: number;
    prompt_tokens: number;
    completion_tokens: number;
    avg_duration_ms: number;
  };
  by_kind: { kind: string; calls: number; deepseek: number; heuristic: number }[];
  daily: { date: string; calls: number; deepseek: number; heuristic: number }[];
  top_users: {
    app_user_id: string;
    display_name: string | null;
    calls: number;
    last_call_at: string;
  }[];
  daily_limit: number;
};

export type SearchStatus = {
  meilisearch: {
    enabled?: boolean;
    tasks_index?: string;
    projects_index?: string;
    ok?: boolean;
    task_documents?: number;
    project_documents?: number;
    error?: string;
  };
  queue: {
    ok?: boolean;
    queue?: string;
    messages?: number;
    consumers?: number;
    dead_letters?: number;
    error?: string;
  };
};

export type ReindexResult = {
  mode: "queue" | "sync";
  queued: boolean;
  tasks: number | null;
  projects: number | null;
  queue: SearchStatus["queue"];
};

export type AppUserProfileSummary = {
  age: number;
  gender: string;
  focus_areas: string[];
  work_start: string;
  work_end: string;
  energy_peak: string;
  timezone: string;
  notifications_opt_in: boolean;
  task_reminders_enabled: boolean;
  habit_reminders_enabled: boolean;
  project_activity_enabled: boolean;
  mentions_enabled: boolean;
  comments_enabled: boolean;
  assigned_to_me_enabled: boolean;
  quiet_hours_enabled: boolean;
  quiet_hours_start: string;
  quiet_hours_end: string;
  morning_brief_enabled: boolean;
  morning_brief_time: string;
  evening_review_enabled: boolean;
  evening_review_time: string;
  onboarding_completed_at: string | null;
};

export type AppUserStats = {
  tasks_total: number;
  tasks_open: number;
  tasks_completed: number;
  projects_owned: number;
  projects_shared: number;
  habits_active: number;
  habit_checkins_30d: number;
  focus_sessions_30d: number;
  focus_minutes_30d: number;
  notifications_unread: number;
  feedback_total: number;
  assistant_calls_30d: number;
};

export type AppUserSession = {
  id: string;
  device_name: string | null;
  ip: string | null;
  created_at: string;
  last_seen_at: string;
  expires_at: string;
  revoked_at: string | null;
};

export type AppUserFeedback = {
  id: string;
  category: string;
  status: string;
  content: string;
  admin_note: string | null;
  created_at: string;
  resolved_at: string | null;
};

export type AppUserIdentity = {
  id: string;
  provider: string;
  provider_user_id: string;
  nickname: string | null;
  open_id: string | null;
  union_id: string | null;
  last_login_at: string | null;
  created_at: string;
  unbindable: boolean;
};

export type AppUserDetail = AppUser & {
  profile: AppUserProfileSummary | null;
  membership: {
    plan: string;
    active: boolean;
    source: string;
    expires_at: string;
  } | null;
  stats: AppUserStats;
  recent_sessions: AppUserSession[];
  recent_feedback: AppUserFeedback[];
  identities: AppUserIdentity[];
};

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function apiBase(): string {
  if (typeof window === "undefined") {
    return "";
  }
  const hostname = window.location.hostname;
  if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "[::1]") {
    return `http://${hostname}:8000`;
  }
  return "";
}

function csrfToken(): string {
  if (typeof document === "undefined") {
    return "";
  }
  const prefix = "anchor_admin_csrf=";
  const item = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  if (!item) {
    return "";
  }
  return decodeURIComponent(item.slice(prefix.length));
}

export async function adminFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");

  if (method !== "GET" && method !== "HEAD") {
    const token = csrfToken();
    if (token) {
      headers.set("X-CSRF-Token", token);
    }
  }

  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(`${apiBase()}${path}`, {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });
}

export async function readError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as { detail?: unknown };
    if (typeof data.detail === "string") {
      return data.detail;
    }
    if (Array.isArray(data.detail)) {
      return data.detail
        .map((item) => {
          if (item && typeof item === "object" && "msg" in item) {
            return String((item as { msg: unknown }).msg);
          }
          return JSON.stringify(item);
        })
        .join("；");
    }
    if (data.detail && typeof data.detail === "object") {
      const detail = data.detail as { message?: unknown; msg?: unknown };
      if (typeof detail.message === "string" && detail.message) {
        return detail.message;
      }
      if (typeof detail.msg === "string" && detail.msg) {
        return detail.msg;
      }
    }
  } catch {
    // fall through to the status message
  }
  return `请求失败（HTTP ${response.status}）`;
}

export type GetuiSettings = {
  enabled: boolean;
  app_id: string;
  app_key: string;
  app_secret_set: boolean;
  master_secret_set: boolean;
  xiaomi_channel_id: string | null;
  xiaomi_collaboration_channel_id: string | null;
  oppo_channel_id: string | null;
  oppo_category: string | null;
  oppo_notify_level: 1 | 2 | 16;
  vivo_category: string | null;
  configured: boolean;
  updated_at: string | null;
};

export type GetuiSettingsPayload = {
  enabled: boolean;
  app_id: string;
  app_key: string;
  app_secret?: string;
  master_secret?: string;
  xiaomi_channel_id: string | null;
  xiaomi_collaboration_channel_id: string | null;
  oppo_channel_id: string | null;
  oppo_category: string | null;
  oppo_notify_level: 1 | 2 | 16;
  vivo_category: string | null;
  clear_app_secret?: boolean;
  clear_master_secret?: boolean;
};

export type PushTestResult = {
  accepted: number;
  failed: number;
  message: string;
};

export type PushTargets = {
  active_users: number;
  devices: number;
  push_users: number;
  getui_configured: boolean;
};

export type PushCampaign = {
  id: string;
  title: string;
  body: string;
  target: "all" | "users";
  status: "pending" | "sent" | "partial" | "failed";
  user_count: number;
  cid_count: number;
  sent_count: number;
  failed_count: number;
  error: string | null;
  detail: Record<string, unknown>;
  created_at: string;
  sent_at: string | null;
};

export type PushCampaignList = {
  items: PushCampaign[];
};

export type BillingOrderItem = {
  id: string;
  out_trade_no: string;
  alipay_trade_no: string | null;
  app_user_id: string;
  user_display_name: string | null;
  user_phone: string | null;
  user_email: string | null;
  product_code: string;
  product_name: string;
  product_kind: string;
  amount_cents: number;
  amount: string;
  credits: number;
  status: "pending" | "paid" | "closed" | "refunded" | "failed" | string;
  paid_at: string | null;
  expires_at: string;
  created_at: string;
};

export type BillingOrderList = {
  items: BillingOrderItem[];
  total: number;
  page: number;
  page_size: number;
};

export type BillingOrderDetail = BillingOrderItem & {
  duration_days: number | null;
  raw_notify: Record<string, unknown> | null;
};

export async function apiJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await adminFetch(path, init);
  if (response.status === 401) {
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/virtheart/login")) {
      window.dispatchEvent(new Event("anchor:unauthorized"));
    }
    throw new ApiError(401, "登录已失效，请重新登录");
  }
  if (!response.ok) {
    throw new ApiError(response.status, await readError(response));
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export type AdminAccount = {
  id: string;
  email: string;
  display_name: string;
  role: "superadmin" | "admin" | "support" | "analyst" | "moderator";
  status: "active" | "disabled";
  last_login_at: string | null;
  created_at: string;
};

export type AdminAccountList = {
  items: AdminAccount[];
};

export type BackupItem = {
  name: string;
  size_bytes: number;
  created_at: string;
};

export type BackupList = {
  available: boolean;
  directory: string;
  items: BackupItem[];
};

export type SystemQueueStatus = {
  ok?: boolean;
  queue?: string;
  messages?: number;
  consumers?: number;
  dead_letters?: number;
  error?: string;
};

export type OpsAlert = {
  id: string;
  severity: "critical" | "warning";
  title: string;
  detail: string;
  first_seen?: string | null;
  last_seen?: string | null;
  resolved_at?: string | null;
};

export type AlertSnapshot = {
  active: OpsAlert[];
  history: OpsAlert[];
};

export type SystemStatus = {
  status: "ok" | "degraded";
  checks: Record<
    string,
    { ok?: boolean; latency_ms?: number; error?: string }
  >;
  queue: SystemQueueStatus;
  backups: BackupList;
  alerts: AlertSnapshot;
};

export type BackupRunResult = {
  ok: boolean;
  message: string;
  backups: BackupList;
};

export type AppReleaseItem = {
  id: string;
  platform: "android" | "ios";
  version_name: string;
  build_number: number;
  version_label: string;
  file_name: string;
  size_bytes: number;
  sha256: string;
  release_notes: string | null;
  published: boolean;
  published_at: string | null;
  download_count: number;
  created_at: string;
};

export type AppReleaseList = {
  items: AppReleaseItem[];
  total: number;
};
