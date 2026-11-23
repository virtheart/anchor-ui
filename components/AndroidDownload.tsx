"use client";

import { useEffect, useState } from "react";

type ReleaseInfo = {
  available: boolean;
  version_label?: string | null;
  size_bytes?: number | null;
  published_at?: string | null;
  release_notes?: string | null;
  download_url?: string | null;
  message?: string | null;
};

function formatSize(bytes: number | null | undefined): string {
  if (!bytes) return "";
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AndroidDownload() {
  const [info, setInfo] = useState<ReleaseInfo | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/public/app/releases/latest?platform=android", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: ReleaseInfo | null) => {
        if (!cancelled) setInfo(data);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (info?.available && info.download_url) {
    return (
      <div className="mt-8">
        <a
          href={info.download_url}
          className="inline-flex items-center gap-2 rounded-full bg-[#0071e3] px-5 py-2 text-sm font-medium text-white transition hover:bg-[#0077ed]"
        >
          下载 Android 版
        </a>
        <p className="mt-3 text-xs text-[#86868b]">
          v{info.version_label}
          {info.size_bytes ? ` · ${formatSize(info.size_bytes)}` : ""}
          {info.published_at
            ? ` · 更新于 ${new Date(info.published_at).toLocaleDateString("zh-CN")}`
            : ""}
        </p>
        {info.release_notes ? (
          <p className="mt-2 text-xs leading-[1.6] text-[#6e6e73]">{info.release_notes}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mt-8">
      <span className="inline-block rounded-full border border-[#d2d2d7] px-5 py-2 text-sm text-[#6e6e73]">
        {info?.message ?? "安装包即将发布"}
      </span>
      {!info && !failed ? (
        <p className="mt-3 text-xs text-[#86868b]">正在获取最新版本…</p>
      ) : null}
      {failed ? <p className="mt-3 text-xs text-[#86868b]">暂时无法获取版本信息，请稍后刷新。</p> : null}
    </div>
  );
}
