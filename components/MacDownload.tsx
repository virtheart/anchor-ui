"use client";

import { useCallback, useEffect, useState } from "react";

interface Meta {
  enabled: boolean;
  release: { version: string; size: number; sha256: string; notes: string; createdAt: number } | null;
  remaining: number;
  limit: number;
  windowMinutes: number;
  retryAfterSeconds: number;
}

interface Notice {
  tone: "warning" | "error";
  title: string;
  body: string;
  /** 需要等待的秒数；> 0 时弹窗内显示倒计时 */
  retry?: number;
}

const fmtSize = (bytes: number) => {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${Math.max(1, Math.ceil(bytes / 1024))} KB`;
};

const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/** 把服务端 303 回传的错误码翻译成弹窗文案。 */
function noticeForCode(code: string, retry: number, m: Meta): Notice | null {
  const minutes = Math.max(1, Math.ceil((retry || m.windowMinutes * 60) / 60));
  if (code === "rate_limited") {
    return {
      tone: "warning",
      title: "下载过于频繁",
      body: `同一 IP 段（同一网络）${m.windowMinutes} 分钟内最多下载 ${m.limit} 次，次数已用完。请 ${minutes} 分钟后再试，或更换网络下载。`,
      retry: retry || m.windowMinutes * 60,
    };
  }
  if (code === "disabled") return { tone: "warning", title: "下载暂未开放", body: "管理员已暂停安装包下载，请稍后再试。" };
  if (code === "unavailable") return { tone: "warning", title: "安装包即将发布", body: "当前还没有可下载的版本，请稍后再来看看。" };
  if (code === "missing") return { tone: "error", title: "安装包文件缺失", body: "服务器上找不到该版本文件，请联系管理员重新上传。" };
  return null;
}

/** 用隐藏链接触发原生下载；不加 download 属性，以便服务端 303 时能正常跳转回下载页。 */
function triggerBrowserDownload() {
  const a = document.createElement("a");
  a.href = "/api/download/macos";
  a.rel = "noopener";
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/** 下载页的 macOS 卡片：版本与剩余次数都来自服务端，限流在下载接口上强制。 */
export default function MacDownload() {
  const [meta, setMeta] = useState<Meta | null>(null);
  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const loadMeta = useCallback(async (): Promise<Meta | null> => {
    try {
      const r = await fetch("/api/download/macos/meta", { cache: "no-store" });
      if (!r.ok) return null;
      const m = (await r.json()) as Meta;
      setMeta(m);
      return m;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    // 从下载接口 303 回来时带上原因：用弹窗说明，而不是把错误文本留在页面上
    const params = new URLSearchParams(window.location.search);
    const code = params.get("download");
    const retry = Math.max(0, Number(params.get("retry") || 0));
    if (code) window.history.replaceState({}, "", window.location.pathname);

    let alive = true;
    void fetch("/api/download/macos/meta", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<Meta>) : null))
      .then((m) => {
        if (!alive || !m) return;
        setMeta(m);
        if (code) setNotice(noticeForCode(code, retry, m));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // 下载完成回到本页（或切回标签页）时刷新剩余次数，避免显示过期数字
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") void loadMeta();
    };
    window.addEventListener("pageshow", refresh);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [loadMeta]);

  const rateNotice = (m: Meta, retry: number): Notice => ({
    tone: "warning",
    title: "下载过于频繁",
    body: `同一 IP 段（同一网络）${m.windowMinutes} 分钟内最多下载 ${m.limit} 次，当前次数已用完。请稍后再试，或使用其它网络下载。`,
    retry: retry || m.windowMinutes * 60,
  });

  const startDownload = async () => {
    if (!meta) return;
    if (meta.remaining <= 0) {
      setNotice(rateNotice(meta, meta.retryAfterSeconds));
      return;
    }
    setChecking(true);
    try {
      // 页面上的剩余次数可能已过期（多标签页、上次下载后返回），点下载前再核一次
      const fresh = await loadMeta();
      if (!fresh) {
        setNotice({ tone: "error", title: "暂时无法下载", body: "网络请求失败，请检查网络后重试。" });
        return;
      }
      if (!fresh.enabled) {
        setNotice({ tone: "warning", title: "下载暂未开放", body: "管理员已暂停安装包下载，请稍后再试。" });
        return;
      }
      if (!fresh.release) {
        setNotice({ tone: "warning", title: "安装包即将发布", body: "当前还没有可下载的版本，请稍后再来看看。" });
        return;
      }
      if (fresh.remaining <= 0) {
        setNotice(rateNotice(fresh, fresh.retryAfterSeconds));
        return;
      }
      // 校验通过才真正触发下载。用隐藏链接而不是 location.href：
      // 交给浏览器原生下载（可断点续传、不占内存），页面也不会被卸载。
      triggerBrowserDownload();
    } finally {
      setChecking(false);
    }
  };

  if (!meta) {
    return <span className="mt-8 inline-block rounded-full border border-[#d2d2d7] px-5 py-2 text-sm text-[#6e6e73]">加载中…</span>;
  }
  if (!meta.enabled) {
    return <span className="mt-8 inline-block rounded-full border border-[#d2d2d7] px-5 py-2 text-sm text-[#6e6e73]">下载暂未开放</span>;
  }
  if (!meta.release) {
    return <span className="mt-8 inline-block rounded-full border border-[#d2d2d7] px-5 py-2 text-sm text-[#6e6e73]">安装包即将发布</span>;
  }

  const blocked = meta.remaining <= 0;

  return (
    <div>
      <div className="mt-5 flex flex-wrap items-center gap-2 text-[13px] text-[#86868b]">
        <span className="rounded-full bg-white px-2.5 py-1 font-medium text-[#1d1d1f]">v{meta.release.version}</span>
        <span>{fmtSize(meta.release.size)}</span>
        <span>·</span>
        <span>{new Date(meta.release.createdAt).toLocaleDateString("zh-CN")}</span>
      </div>
      {meta.release.notes && (
        <p className="mt-3 whitespace-pre-line text-[14px] leading-[1.6] text-[#6e6e73]">{meta.release.notes}</p>
      )}
      <button
        type="button"
        onClick={() => void startDownload()}
        disabled={checking}
        aria-disabled={blocked}
        className={`mt-6 inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium text-white transition ${
          blocked ? "bg-[#a1a1a6]" : "bg-[#0071e3] hover:bg-[#0077ed]"
        } ${checking ? "opacity-70" : ""}`}
      >
        {checking ? "检查中…" : "下载 macOS 安装包"}
      </button>
      <p className="mt-3 text-xs leading-[1.6] text-[#86868b]">
        {blocked
          ? `下载过于频繁，请 ${meta.windowMinutes} 分钟后再试`
          : `同一 IP 段 ${meta.windowMinutes} 分钟内可下载 ${meta.limit} 次，当前剩余 ${meta.remaining} 次`}
      </p>

      {notice && (
        <DownloadNotice
          notice={notice}
          onClose={() => {
            setNotice(null);
            void loadMeta();
          }}
          onRetry={() => {
            setNotice(null);
            void startDownload();
          }}
        />
      )}
    </div>
  );
}

function DownloadNotice({ notice, onClose, onRetry }: { notice: Notice; onClose: () => void; onRetry: () => void }) {
  const [left, setLeft] = useState(notice.retry ?? 0);

  useEffect(() => {
    if (!notice.retry) return;
    const t = setInterval(() => setLeft((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [notice.retry]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const canRetry = !notice.retry || left === 0;

  return (    <div
      role="dialog"
      aria-modal="true"
      aria-label={notice.title}
      className="fixed inset-0 z-[100] grid place-items-center bg-black/25 px-5 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[400px] rounded-[22px] bg-white p-7 text-center shadow-[0_24px_70px_rgba(0,0,0,0.22)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={`mx-auto grid h-11 w-11 place-items-center rounded-full ${
            notice.tone === "error" ? "bg-[#fdecec] text-[#c0322f]" : "bg-[#fff4e5] text-[#b26a00]"
          }`}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5v5.5" />
            <path d="M12 16.4v.2" />
          </svg>
        </div>
        <h3 className="mt-4 text-[19px] font-semibold tracking-[-0.02em] text-[#1d1d1f]">{notice.title}</h3>
        <p className="mt-2 text-[14px] leading-[1.65] text-[#6e6e73]">{notice.body}</p>
        {!!notice.retry && (
          <p className="mt-4 rounded-xl bg-[#f5f5f7] py-2.5 text-[13px] text-[#424245]">
            {left > 0 ? (
              <>还需等待 <span className="font-semibold tabular-nums">{mmss(left)}</span></>
            ) : (
              <>等待时间已结束，可以重新下载</>
            )}
          </p>
        )}
        <button
          type="button"
          onClick={canRetry && notice.retry ? onRetry : onClose}
          className="mt-5 w-full rounded-full bg-[#0071e3] py-2.5 text-[14px] font-medium text-white transition hover:bg-[#0077ed]"
        >
          {canRetry && notice.retry ? "重新下载" : "我知道了"}
        </button>
      </div>
    </div>
  );
}
