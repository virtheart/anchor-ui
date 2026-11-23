"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

import { Icon } from "../../components/icons";
import { apiJson, type AppReleaseItem, type AppReleaseList } from "../../lib/api";
import { formatDateTime } from "../../lib/format";

type Notice = { tone: "success" | "danger"; text: string };

type DirectTicket = {
  storage_key: string;
  upload_url: string;
  method: string;
  headers: Record<string, string>;
  expires_in: number;
};

const HASH_CHUNK = 8 * 1024 * 1024;

async function sha256OfFile(file: File, onProgress: (ratio: number) => void): Promise<string> {
  const { createSHA256 } = await import("hash-wasm");
  const hasher = await createSHA256();
  hasher.init();
  for (let offset = 0; offset < file.size; offset += HASH_CHUNK) {
    const chunk = await file.slice(offset, offset + HASH_CHUNK).arrayBuffer();
    hasher.update(new Uint8Array(chunk));
    onProgress(Math.min(1, (offset + HASH_CHUNK) / file.size));
  }
  return hasher.digest("hex");
}

function putWithProgress(
  url: string,
  file: File,
  headers: Record<string, string>,
  onProgress: (ratio: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url, true);
    for (const [name, value] of Object.entries(headers)) {
      xhr.setRequestHeader(name, value);
    }
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`对象存储返回 ${xhr.status}，请检查存储桶跨域(CORS)配置`));
    };
    xhr.onerror = () =>
      reject(new Error("直传对象存储失败：请检查存储地址是否为公网地址、桶是否允许跨域 PUT"));
    xhr.send(file);
  });
}

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export default function AppReleasesPage() {
  const [data, setData] = useState<AppReleaseList | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState<Notice | null>(null);

  const [platform, setPlatform] = useState<"android" | "ios">("android");
  const [versionName, setVersionName] = useState("");
  const [buildNumber, setBuildNumber] = useState("");
  const [releaseNotes, setReleaseNotes] = useState("");
  const [publishNow, setPublishNow] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [stage, setStage] = useState("");
  const [percent, setPercent] = useState(0);
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    try {
      setData(await apiJson<AppReleaseList>("/api/admin/app-releases"));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "加载 App 版本失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiJson<AppReleaseList>("/api/admin/app-releases")
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setError("");
      })
      .catch((cause) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : "加载 App 版本失败");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setNotice({ tone: "danger", text: "请选择安装包文件" });
      return;
    }
    const buildText = buildNumber.trim();
    const build = Number.parseInt(buildText, 10);
    if (buildText && (!Number.isFinite(build) || build <= 0)) {
      setNotice({ tone: "danger", text: "构建号必须是正整数，或留空自动解析" });
      return;
    }
    const form = new FormData();
    form.set("platform", platform);
    if (versionName.trim()) {
      form.set("version_name", versionName.trim());
    }
    if (buildText) {
      form.set("build_number", String(build));
    }
    form.set("release_notes", releaseNotes.trim());
    form.set("published", publishNow ? "true" : "false");
    form.set("file", file);
    setUploading(true);
    setNotice(null);
    // 填了版本号与构建号时走浏览器直传，留空则回退到后端代传以自动解析安装包。
    const direct = Boolean(versionName.trim() && buildText);
    try {
      let created: AppReleaseItem;
      if (direct) {
        created = await uploadDirect(file, {
          versionName: versionName.trim(),
          buildNumber: build,
        });
      } else {
        setStage("上传中");
        setPercent(0);
        created = await apiJson<AppReleaseItem>("/api/admin/app-releases", {
          method: "POST",
          body: form,
        });
      }
      setData((current) =>
        current
          ? { items: [created, ...current.items], total: current.total + 1 }
          : { items: [created], total: 1 },
      );
      setFile(null);
      setVersionName("");
      setBuildNumber("");
      setReleaseNotes("");
      setNotice({
        tone: "success",
        text: created.published
          ? `${created.version_label} 已上传并发布，官网可下载`
          : `${created.version_label} 已上传，尚未发布`,
      });
      const input = document.getElementById("release-file") as HTMLInputElement | null;
      if (input) input.value = "";
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "上传失败，请重试",
      });
    } finally {
      setUploading(false);
      setStage("");
      setPercent(0);
    }
  }

  async function uploadDirect(
    selected: File,
    meta: { versionName: string; buildNumber: number },
  ): Promise<AppReleaseItem> {
    setStage("计算 SHA256");
    setPercent(0);
    const sha256 = await sha256OfFile(selected, (ratio) => setPercent(ratio));

    setStage("申请上传地址");
    const ticket = await apiJson<DirectTicket>("/api/admin/app-releases/presign", {
      method: "POST",
      body: JSON.stringify({
        platform,
        version_name: meta.versionName,
        build_number: meta.buildNumber,
        file_name: selected.name,
        size_bytes: selected.size,
        sha256,
      }),
    });

    setStage("上传到对象存储");
    setPercent(0);
    await putWithProgress(ticket.upload_url, selected, ticket.headers, (ratio) =>
      setPercent(ratio),
    );

    setStage("校验并登记");
    setPercent(1);
    return apiJson<AppReleaseItem>("/api/admin/app-releases/complete", {
      method: "POST",
      body: JSON.stringify({
        platform,
        version_name: meta.versionName,
        build_number: meta.buildNumber,
        file_name: selected.name,
        size_bytes: selected.size,
        sha256,
        storage_key: ticket.storage_key,
        release_notes: releaseNotes.trim(),
        published: publishNow,
      }),
    });
  }

  async function togglePublish(item: AppReleaseItem) {
    setBusy(item.id);
    setNotice(null);
    try {
      const updated = await apiJson<AppReleaseItem>(`/api/admin/app-releases/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({ published: !item.published }),
      });
      setData((current) =>
        current
          ? { ...current, items: current.items.map((row) => (row.id === item.id ? updated : row)) }
          : current,
      );
      setNotice({
        tone: "success",
        text: updated.published ? `${updated.version_label} 已发布` : `${updated.version_label} 已下架`,
      });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "操作失败，请重试",
      });
    } finally {
      setBusy("");
    }
  }

  async function remove(item: AppReleaseItem) {
    if (!window.confirm(`确定删除 ${item.version_label}？删除后不可恢复。`)) return;
    setBusy(item.id);
    setNotice(null);
    try {
      await apiJson<null>(`/api/admin/app-releases/${item.id}`, { method: "DELETE" });
      setData((current) =>
        current
          ? { items: current.items.filter((row) => row.id !== item.id), total: current.total - 1 }
          : current,
      );
      setNotice({ tone: "success", text: `${item.version_label} 已删除` });
    } catch (cause) {
      setNotice({
        tone: "danger",
        text: cause instanceof Error ? cause.message : "删除失败，请重试",
      });
    } finally {
      setBusy("");
    }
  }

  const latestAndroid = data?.items.find((item) => item.platform === "android" && item.published);
  const uploadingPercent =
    stage === "计算 SHA256" || stage === "上传到对象存储";
  const uploadLabel = uploading
    ? `${stage || "上传中"}${uploadingPercent ? ` ${Math.round(percent * 100)}%` : "…"}`
    : "上传版本";

  return (
    <section className="vh-stack-lg">
      <div className="vh-page-head">
        <div>
          <h1 className="vh-page-title">App 版本</h1>
          <p className="vh-page-desc">
            上传安装包并发布；版本号与构建号可以留空，服务器会自动从安装包中解析。
          </p>
        </div>
        <div className="vh-actions">
          <button
            type="button"
            className="vh-btn vh-btn-secondary vh-btn-sm"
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

      <section className="vh-card">
        <div className="vh-card-header">
          <div>
            <h2 className="vh-card-title">上传安装包</h2>
            <p className="vh-card-desc">
              目前线上版本：
              {latestAndroid ? `${latestAndroid.version_label}（${formatSize(latestAndroid.size_bytes)}）` : "暂无已发布版本"}
            </p>
          </div>
        </div>
        <form onSubmit={submit}>
          <div className="vh-form-grid">
            <label className="vh-field">
              <span className="vh-label">平台</span>
              <select
                className="vh-select"
                value={platform}
                onChange={(event) => setPlatform(event.target.value as "android" | "ios")}
              >
                <option value="android">Android（.apk）</option>
                <option value="ios">iOS（.ipa，网页暂不展示）</option>
              </select>
            </label>
            <label className="vh-field">
              <span className="vh-label">版本号</span>
              <input
                className="vh-input"
                value={versionName}
                onChange={(event) => setVersionName(event.target.value)}
                placeholder="留空自动解析，例如 1.4.0"
              />
            </label>
            <label className="vh-field">
              <span className="vh-label">构建号</span>
              <input
                className="vh-input"
                value={buildNumber}
                onChange={(event) => setBuildNumber(event.target.value)}
                placeholder="留空自动解析，例如 2026111903"
                inputMode="numeric"
              />
            </label>
            <label className="vh-field">
              <span className="vh-label">
                安装包<span className="vh-required">*</span>
              </span>
              <input
                id="release-file"
                className="vh-input"
                type="file"
                accept={platform === "android" ? ".apk" : ".ipa"}
                onChange={(event) => {
                  const selected = event.target.files?.[0] ?? null;
                  setFile(selected);
                  if (!selected) return;
                  const lower = selected.name.toLowerCase();
                  if (lower.endsWith(".ipa")) {
                    setPlatform("ios");
                  } else if (lower.endsWith(".apk")) {
                    setPlatform("android");
                  }
                }}
                required
              />
              <span className="vh-hint">
                {file
                  ? `${file.name} · ${formatSize(file.size)}`
                  : "APK 通常 100~300MB，填写版本号与构建号后由浏览器直传对象存储"}
              </span>
            </label>
          </div>
          <p className="vh-hint" style={{ marginBottom: 16 }}>
            版本号与构建号留空时，服务器会读取 APK 的 AndroidManifest / IPA 的 Info.plist
            自动填入；手动填写则优先使用手动值。
          </p>
          <label className="vh-field">
            <span className="vh-label">更新说明</span>
            <textarea
              className="vh-textarea"
              rows={3}
              value={releaseNotes}
              onChange={(event) => setReleaseNotes(event.target.value)}
              placeholder="本次更新内容，会展示在下载页"
            />
          </label>
          <div className="vh-card-footer">
            <label className="vh-check">
              <input
                type="checkbox"
                checked={publishNow}
                onChange={(event) => setPublishNow(event.target.checked)}
              />
              <span className="vh-switch-text">上传后立即发布</span>
            </label>
            <button type="submit" className="vh-btn vh-btn-primary" disabled={uploading}>
              {uploading ? <span className="vh-spinner" /> : <Icon name="plus" size={15} />}
              {uploadLabel}
            </button>
          </div>
        </form>
      </section>

      <section className="vh-card">
        <div className="vh-card-header">
          <div>
            <h2 className="vh-card-title">版本列表</h2>
            <p className="vh-card-desc">共 {data?.total ?? 0} 个版本。</p>
          </div>
        </div>
        {loading && !data ? (
          <div className="vh-loading">
            <span className="vh-spinner" />
            正在加载版本…
          </div>
        ) : null}
        {data && data.items.length === 0 ? <div className="vh-empty">还没有上传过安装包</div> : null}
        {data && data.items.length > 0 ? (
          <div className="vh-table-wrap">
            <table className="vh-table">
              <thead>
                <tr>
                  <th>版本</th>
                  <th>文件</th>
                  <th>状态</th>
                  <th>下载</th>
                  <th className="vh-hide-sm">创建时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="vh-mono">{item.version_label}</div>
                      <div className="vh-role-note">
                        {item.platform === "android" ? "Android" : "iOS"}
                      </div>
                    </td>
                    <td>
                      <div>{item.file_name}</div>
                      <div className="vh-role-note">
                        {formatSize(item.size_bytes)} · SHA256 {item.sha256.slice(0, 12)}…
                      </div>
                    </td>
                    <td>
                      <span className={`vh-pill ${item.published ? "is-success" : ""}`}>
                        <span className={`vh-status-dot ${item.published ? "" : "is-off"}`} />
                        {item.published ? "已发布" : "未发布"}
                      </span>
                      {item.release_notes ? (
                        <div className="vh-role-note">{item.release_notes}</div>
                      ) : null}
                    </td>
                    <td className="is-nowrap">{item.download_count}</td>
                    <td className="vh-hide-sm is-tertiary is-nowrap">
                      {formatDateTime(item.created_at)}
                    </td>
                    <td>
                      <div className="vh-actions">
                        <a
                          className="vh-btn vh-btn-secondary vh-btn-sm"
                          href={`/api/admin/app-releases/${item.id}/download`}
                        >
                          下载
                        </a>
                        <button
                          type="button"
                          className="vh-btn vh-btn-secondary vh-btn-sm"
                          onClick={() => void togglePublish(item)}
                          disabled={busy === item.id}
                        >
                          {item.published ? "下架" : "发布"}
                        </button>
                        <button
                          type="button"
                          className="vh-btn vh-btn-secondary vh-btn-sm"
                          onClick={() => void remove(item)}
                          disabled={busy === item.id}
                        >
                          删除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </section>
  );
}
