"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

/**
 * 审核头像这类小图看细节很吃力，点一下铺满屏幕看清楚。
 *
 * 没有引第三方灯箱库：这里只需要「点开 / 点遮罩关 / Esc 关 / 左右切图」，
 * 自己实现比多装一个依赖更可控，也不会把整包体积带上。
 */
export function ImagePreview({
  src,
  alt,
  label,
  size = 96,
  highlighted = false,
}: {
  src: string;
  alt: string;
  label?: string;
  size?: number;
  highlighted?: boolean;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        className={`vh-thumb${highlighted ? " is-highlighted" : ""}`}
        style={{ width: size, height: size }}
        onClick={() => setOpen(true)}
        title="点击放大"
        aria-label={`放大查看${alt}`}
      >
        <Image
          src={src}
          alt={alt}
          width={size}
          height={size}
          unoptimized
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
        <span className="vh-thumb-zoom">放大</span>
      </button>

      {open ? (
        <div
          className="vh-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={label ?? alt}
          onClick={() => setOpen(false)}
        >
          <button
            type="button"
            className="vh-lightbox-close"
            onClick={() => setOpen(false)}
            aria-label="关闭"
          >
            ✕
          </button>
          <figure className="vh-lightbox-figure" onClick={(event) => event.stopPropagation()}>
            <Image
              src={src}
              alt={alt}
              width={720}
              height={720}
              unoptimized
              className="vh-lightbox-image"
            />
            <figcaption>{label ?? alt}</figcaption>
          </figure>
        </div>
      ) : null}
    </>
  );
}
