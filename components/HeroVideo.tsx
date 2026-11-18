"use client";

import { useEffect, useRef } from "react";

/** 首页 Hero 宣传片：静音自动循环，封面帧兜底，浏览器拒绝自动播放时保留原生播放控件。 */
export default function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    // React 的 muted 属性在 SSR 阶段不会可靠地写进 HTML，这里显式赋值以确保静音自动播放被允许。
    video.muted = true;
    // 尊重系统的「减少动态效果」偏好。
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    void video.play().catch(() => {
      // 自动播放被拦截时保持封面，用户仍可通过原生控件手动播放。
    });
  }, []);

  return (
    <figure className="mx-auto max-w-[1080px] px-6 pb-20">
      <div className="overflow-hidden rounded-[24px] bg-black shadow-[0_24px_70px_-20px_rgba(0,0,0,0.28)] ring-1 ring-black/[0.06]">
        <video
          ref={ref}
          className="block aspect-video w-full"
          poster="/anchor-promo-poster.jpg"
          controls
          loop
          muted
          playsInline
          preload="metadata"
          aria-label="HostBox 30 秒产品介绍视频"
        >
          <source src="/anchor-promo.mp4" type="video/mp4" />
          您的浏览器不支持视频播放。
        </video>
      </div>
      <figcaption className="mt-5 text-center text-sm text-[#6e6e73]">
        30 秒，看看 HostBox 怎么把提醒稳稳落地。
      </figcaption>
    </figure>
  );
}
