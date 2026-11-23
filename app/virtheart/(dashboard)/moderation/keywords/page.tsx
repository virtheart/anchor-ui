"use client";

import { useCallback, useEffect, useState } from "react";

import { Icon } from "../../../components/icons";
import { apiJson } from "../../../lib/api";

type KeywordItem = {
  id: string;
  word: string;
  normalized: string;
  category: string;
  level: "block" | "review";
  gap: number;
  source: string;
  enabled: boolean;
  note: string;
  hit_count: number;
  last_hit_at: string | null;
};

type KeywordPage = { total: number; items: KeywordItem[] };

type AllowItem = { id: string; phrase: string; normalized: string; note: string };

type Preview = {
  verdict: string;
  normalized: string;
  hits: { word: string; category: string; level: string; mode: string; matched: string }[];
};

type Notice = { tone: "success" | "danger"; text: string };

const CATEGORIES = [
  { value: "porn", label: "色情内容检测" },
  { value: "politics", label: "涉政内容检测" },
  { value: "illegal", label: "违禁内容检测" },
  { value: "violence", label: "暴恐内容检测" },
  { value: "unhealthy", label: "不良内容检测" },
  { value: "ad", label: "广告内容检测" },
  { value: "religion", label: "宗教内容检测" },
  { value: "official", label: "官方保留" },
  { value: "abuse", label: "辱骂攻击" },
  { value: "custom", label: "自定义" },
];

type CategoryInfo = {
  value: string;
  label: string;
  total: number;
  enabled: number;
};

type ImportResult = {
  category: string;
  label: string;
  total: number;
  created: number;
  duplicated: number;
  invalid: number;
  samples: string[];
  dry_run: boolean;
};

const LEVELS = [
  { value: "block", label: "block（直接拒绝）" },
  { value: "review", label: "review（转人工）" },
] as const;

export default function ModerationKeywordsPage() {
  const [page, setPage] = useState<KeywordPage | null>(null);
  const [allowlist, setAllowlist] = useState<AllowItem[]>([]);
  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [query, setQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [draft, setDraft] = useState("");
  const [category, setCategory] = useState("porn");
  const [level, setLevel] = useState<"block" | "review">("block");
  const [gap, setGap] = useState(0);
  const [saving, setSaving] = useState(false);
  const [probe, setProbe] = useState("");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [allowDraft, setAllowDraft] = useState("");
  const [importText, setImportText] = useState("");
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [importCategory, setImportCategory] = useState("porn");
  const [importLevel, setImportLevel] = useState<"block" | "review">("block");
  const [importGap, setImportGap] = useState(0);

  const load = useCallback(async (search: string, cat: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (search) params.set("q", search);
      if (cat) params.set("category", cat);
      const [data, allow, cats] = await Promise.all([
        apiJson<KeywordPage>(`/api/admin/moderation/keywords?${params.toString()}`),
        apiJson<AllowItem[]>("/api/admin/moderation/allowlist"),
        apiJson<CategoryInfo[]>("/api/admin/moderation/keywords/categories"),
      ]);
      setPage(data);
      setAllowlist(allow);
      setCategories(cats);
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "加载词库失败",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load("", "");
  }, [load]);

  async function addWords() {
    const words = draft
      .split(/[\n,，、\s]+/)
      .map((item) => item.trim())
      .filter(Boolean);
    if (words.length === 0) {
      setNotice({ tone: "danger", text: "请先输入要添加的词" });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const created = await apiJson<KeywordItem[]>("/api/admin/moderation/keywords", {
        method: "POST",
        body: JSON.stringify({ words, category, level, gap, note: "" }),
      });
      setDraft("");
      setNotice({
        tone: "success",
        text: `已添加 ${created.length} 条${created.length < words.length ? `，${words.length - created.length} 条重复已跳过` : ""}`,
      });
      await load(query, filterCategory);
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "添加失败",
      });
    } finally {
      setSaving(false);
    }
  }

  async function toggle(item: KeywordItem) {
    try {
      await apiJson(`/api/admin/moderation/keywords/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ enabled: !item.enabled }),
      });
      await load(query, filterCategory);
    } catch (cause) {
      setNotice({ tone: "danger", text: cause instanceof Error ? cause.message : "更新失败" });
    }
  }

  async function remove(item: KeywordItem) {
    try {
      await apiJson(`/api/admin/moderation/keywords/${item.id}`, { method: "DELETE" });
      await load(query, filterCategory);
    } catch (cause) {
      setNotice({ tone: "danger", text: cause instanceof Error ? cause.message : "删除失败" });
    }
  }

  async function runPreview() {
    if (!probe.trim()) return;
    try {
      setPreview(
        await apiJson<Preview>("/api/admin/moderation/keywords/preview", {
          method: "POST",
          body: JSON.stringify({ text: probe.trim() }),
        }),
      );
    } catch (cause) {
      setNotice({ tone: "danger", text: cause instanceof Error ? cause.message : "试词失败" });
    }
  }

  async function addAllowlist() {
    const phrases = allowDraft
      .split(/[\n,，、]+/)
      .map((item) => item.trim())
      .filter(Boolean);
    if (phrases.length === 0) return;
    try {
      await apiJson("/api/admin/moderation/allowlist", {
        method: "POST",
        body: JSON.stringify({ phrases, note: "" }),
      });
      setAllowDraft("");
      await load(query, filterCategory);
    } catch (cause) {
      setNotice({ tone: "danger", text: cause instanceof Error ? cause.message : "添加白名单失败" });
    }
  }

  async function removeAllow(id: string) {
    try {
      await apiJson(`/api/admin/moderation/allowlist/${id}`, { method: "DELETE" });
      await load(query, filterCategory);
    } catch (cause) {
      setNotice({ tone: "danger", text: cause instanceof Error ? cause.message : "删除失败" });
    }
  }

  async function runImport() {
    if (!importText.trim()) {
      setNotice({ tone: "danger", text: "请先粘贴词表或选择 .txt 文件" });
      return;
    }
    setImporting(true);
    setNotice(null);
    setImportResult(null);
    try {
      const result = await apiJson<ImportResult>("/api/admin/moderation/keywords/import", {
        method: "POST",
        body: JSON.stringify({
          category: importCategory,
          level: importLevel,
          gap: importGap,
          note: "后台导入",
          text: importText,
        }),
      });
      setImportResult(result);
      setNotice({
        tone: "success",
        text: `已导入 ${result.created} 条到「${result.label}」，重复跳过 ${result.duplicated} 条，无效丢弃 ${result.invalid} 条`,
      });
      await load(query, filterCategory);
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "导入失败",
      });
    } finally {
      setImporting(false);
    }
  }

  async function pickImportFile(file: File | null) {
    if (!file) return;
    const text = await file.text();
    setImportText(text);
    const lines = text.split("\n").filter((line) => line.trim()).length;
    setNotice({ tone: "success", text: `已读取 ${file.name}，共 ${lines} 行` });
  }

  return (
    <>
      {notice ? (
        <div className={`vh-alert is-${notice.tone}`}>
          <span className="vh-alert-icon">
            <Icon name={notice.tone === "success" ? "check" : "alert"} size={16} />
          </span>
          {notice.text}
        </div>
      ) : null}

      <div className="vh-grid-2">
        <div className="vh-card">
          <div className="vh-card-header">
            <div>
              <h2 className="vh-card-title">批量添加词条</h2>
              <p className="vh-card-desc">
                支持换行、逗号、顿号、空格分隔。gap &gt; 0 表示允许中间插字
                （gap=2 时「巨乳」能拦住「巨大的乳」），命中后按该词条自身等级处置。
              </p>
            </div>
          </div>
          <div className="vh-field">
            <textarea
              className="vh-input"
              rows={5}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={"巨乳\n露点\n加微信"}
            />
          </div>
          <div className="vh-form-grid">
            <div className="vh-field">
              <label className="vh-label" htmlFor="kw-category">
                分类
              </label>
              <select
                id="kw-category"
                className="vh-input"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                {CATEGORIES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="vh-field">
              <label className="vh-label" htmlFor="kw-level">
                等级
              </label>
              <select
                id="kw-level"
                className="vh-input"
                value={level}
                onChange={(event) => setLevel(event.target.value as "block" | "review")}
              >
                <option value="block">block（直接拒绝）</option>
                <option value="review">review（转人工）</option>
              </select>
            </div>
            <div className="vh-field">
              <label className="vh-label" htmlFor="kw-gap">
                插字容忍（0-4）
              </label>
              <input
                id="kw-gap"
                className="vh-input"
                type="number"
                min={0}
                max={4}
                value={gap}
                onChange={(event) => setGap(Number(event.target.value))}
              />
            </div>
          </div>
          <div className="vh-card-footer">
            <span className="vh-hint">插字匹配容易误伤，建议配合试词与白名单使用</span>
            <button type="button" className="vh-btn vh-btn-primary" onClick={() => void addWords()} disabled={saving}>
              {saving ? "添加中…" : "添加"}
            </button>
          </div>
        </div>

        <div className="vh-card">
          <div className="vh-card-header">
            <div>
              <h2 className="vh-card-title">试词</h2>
              <p className="vh-card-desc">上线新词前先试：既能验证拦得住，也能验证不误伤。</p>
            </div>
          </div>
          <div className="vh-field">
            <input
              className="vh-input"
              value={probe}
              onChange={(event) => setProbe(event.target.value)}
              placeholder="输入一个昵称，例如 巨大的乳"
            />
          </div>
          <div className="vh-actions" style={{ marginTop: 8 }}>
            <button type="button" className="vh-btn vh-btn-secondary vh-btn-sm" onClick={() => void runPreview()}>
              试一下
            </button>
          </div>
          {preview ? (
            <div style={{ marginTop: 12 }}>
              <div className="vh-hint">
                归一化：{preview.normalized || "（空）"} · 判定：
                <strong>{preview.verdict === "block" ? "拒绝" : preview.verdict === "review" ? "转人工" : "通过"}</strong>
              </div>
              {preview.hits.length > 0 ? (
                <table className="vh-table">
                  <thead>
                    <tr>
                      <th>命中</th>
                      <th>分类</th>
                      <th>等级</th>
                      <th>方式</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.hits.map((hit, index) => (
                      <tr key={`${hit.word}-${index}`}>
                        <td>{hit.word}</td>
                        <td>{CATEGORIES.find((c) => c.value === hit.category)?.label ?? hit.category}</td>
                        <td>{hit.level}</td>
                        <td>{hit.mode}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="vh-hint">没有命中任何词条</div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      <div className="vh-card">
        <div className="vh-card-header">
          <div>
            <h2 className="vh-card-title">按分类导入词表</h2>
            <p className="vh-card-desc">
              一行一个词，可上传 .txt 或直接粘贴。重复的词全表只留一条，同一个词已在别的分类时也会跳过；
              单字词与超过 64 字的词不入库，网址只保留主机名。
            </p>
          </div>
        </div>
        <div className="vh-form-grid">
          <div className="vh-field">
            <label className="vh-label" htmlFor="import-category">
              导入到分类
            </label>
            <select
              id="import-category"
              className="vh-input"
              value={importCategory}
              onChange={(event) => setImportCategory(event.target.value)}
            >
              {CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="vh-field">
            <label className="vh-label" htmlFor="import-level">
              命中后
            </label>
            <select
              id="import-level"
              className="vh-input"
              value={importLevel}
              onChange={(event) => setImportLevel(event.target.value as "block" | "review")}
            >
              {LEVELS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="vh-field">
            <label className="vh-label" htmlFor="import-gap">
              插字容忍（0-4）
            </label>
            <input
              id="import-gap"
              className="vh-input"
              type="number"
              min={0}
              max={4}
              value={importGap}
              onChange={(event) => setImportGap(Number(event.target.value))}
            />
          </div>
        </div>
        <div className="vh-field">
          <input
            className="vh-input"
            type="file"
            accept=".txt,text/plain"
            onChange={(event) => void pickImportFile(event.target.files?.[0] ?? null)}
          />
        </div>
        <div className="vh-field">
          <textarea
            className="vh-input"
            rows={6}
            value={importText}
            onChange={(event) => setImportText(event.target.value)}
            placeholder={"一行一个词，例如：\n巨乳\n露点\n加微信"}
          />
        </div>
        <div className="vh-card-footer">
          <span className="vh-hint">
            待导入 {importText.split("\n").filter((line) => line.trim()).length} 行
          </span>
          <button
            type="button"
            className="vh-btn vh-btn-primary"
            onClick={() => void runImport()}
            disabled={importing}
          >
            {importing ? "导入中…" : "开始导入"}
          </button>
        </div>
        {importResult ? (
          <div style={{ marginTop: 12 }}>
            <div className="vh-hint">
              读入 {importResult.total} 行 · 新增 {importResult.created} · 重复{" "}
              {importResult.duplicated} · 无效 {importResult.invalid}
              {importResult.samples.length > 0 ? `（示例：${importResult.samples.join("、")}）` : ""}
            </div>
          </div>
        ) : null}
      </div>

      <div className="vh-card">
        <div className="vh-card-header">
          <div>
            <h2 className="vh-card-title">词库（{page?.total ?? 0} 条）</h2>
          </div>
          <div className="vh-actions">
            <select
              className="vh-input"
              value={filterCategory}
              onChange={(event) => {
                setFilterCategory(event.target.value);
                void load(query, event.target.value);
              }}
            >
              <option value="">全部分类</option>
              {categories.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}（{item.total}）
                </option>
              ))}
            </select>
            <input
              className="vh-input"
              placeholder="搜索词条"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void load(query, filterCategory);
              }}
            />
            <button type="button" className="vh-btn vh-btn-secondary vh-btn-sm" onClick={() => void load(query, filterCategory)}>
              搜索
            </button>
          </div>
        </div>
        {loading && !page ? (
          <div className="vh-loading">
            <span className="vh-spinner" />
            加载中…
          </div>
        ) : (
          <table className="vh-table">
            <thead>
              <tr>
                <th>词条</th>
                <th>分类</th>
                <th>等级</th>
                <th>插字</th>
                <th>命中</th>
                <th>状态</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {page?.items.length === 0 ? (
                <tr>
                  <td colSpan={7} className="vh-empty">
                    词库还是空的。阶段 1 目前不会拦下任何昵称，建议先导入一批基础词。
                  </td>
                </tr>
              ) : (
                page?.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.word}</td>
                    <td>{CATEGORIES.find((c) => c.value === item.category)?.label ?? item.category}</td>
                    <td>{item.level}</td>
                    <td>{item.gap}</td>
                    <td>{item.hit_count}</td>
                    <td>{item.enabled ? "启用" : "停用"}</td>
                    <td>
                      <div className="vh-actions">
                        <button type="button" className="vh-btn vh-btn-secondary vh-btn-sm" onClick={() => void toggle(item)}>
                          {item.enabled ? "停用" : "启用"}
                        </button>
                        <button type="button" className="vh-btn vh-btn-secondary vh-btn-sm" onClick={() => void remove(item)}>
                          删除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      <div className="vh-card">
        <div className="vh-card-header">
          <div>
            <h2 className="vh-card-title">白名单</h2>
            <p className="vh-card-desc">
              命中的词若完整落在白名单短语内就放行。用来消解误伤，例如把「乳胶」加进来。
            </p>
          </div>
        </div>
        <div className="vh-field">
          <input
            className="vh-input"
            value={allowDraft}
            onChange={(event) => setAllowDraft(event.target.value)}
            placeholder="多个短语用逗号分隔"
          />
        </div>
        <div className="vh-actions" style={{ marginTop: 8 }}>
          <button type="button" className="vh-btn vh-btn-primary vh-btn-sm" onClick={() => void addAllowlist()}>
            添加
          </button>
        </div>
        {allowlist.length > 0 ? (
          <table className="vh-table" style={{ marginTop: 12 }}>
            <thead>
              <tr>
                <th>短语</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {allowlist.map((item) => (
                <tr key={item.id}>
                  <td>{item.phrase}</td>
                  <td>
                    <button
                      type="button"
                      className="vh-btn vh-btn-secondary vh-btn-sm"
                      onClick={() => void removeAllow(item.id)}
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="vh-hint">还没有白名单条目</div>
        )}
      </div>
    </>
  );
}
