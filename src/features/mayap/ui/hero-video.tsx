"use client";

import { useEffect, useRef } from "react";

// Five short loops that cross-fade behind the landing hero. Two video elements swap places so the next
// clip is already loaded when the current one ends. Hidden for people who ask for less motion.
const CLIPS = [1, 2, 3, 4, 5].map((n) => `/brand/hero/hero-${n}.mp4`);
const FADE_MS = 1200;

export default function HeroVideo() {
  const first = useRef<HTMLVideoElement>(null);
  const second = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const a0 = first.current;
    const b0 = second.current;
    if (!a0 || !b0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const videos = [a0, b0];
    let current = 0;
    let index = 0;
    let busy = false;
    let swapTimer: number | undefined;

    videos.forEach((video) => {
      video.style.transition = `opacity ${FADE_MS}ms ease-in-out`;
    });
    a0.style.opacity = "1";
    a0.style.zIndex = "2";
    b0.style.opacity = "0";
    b0.style.zIndex = "1";
    a0.src = CLIPS[0];
    void a0.play().catch(() => undefined);
    b0.src = CLIPS[1];
    b0.load();

    const tick = () => {
      const a = videos[current];
      const b = videos[1 - current];
      if (busy || !a.duration || a.duration - a.currentTime > 1.4) return;
      busy = true;
      index = (index + 1) % CLIPS.length;
      b.currentTime = 0;
      void b.play().catch(() => undefined);
      b.style.zIndex = "3";
      a.style.zIndex = "2";
      b.style.opacity = "1";
      swapTimer = window.setTimeout(() => {
        a.pause();
        a.style.transition = "none";
        a.style.opacity = "0";
        a.style.zIndex = "1";
        a.src = CLIPS[(index + 1) % CLIPS.length];
        a.load();
        requestAnimationFrame(() => {
          a.style.transition = `opacity ${FADE_MS}ms ease-in-out`;
        });
        current = 1 - current;
        busy = false;
      }, FADE_MS + 100);
    };
    const timer = window.setInterval(tick, 150);
    return () => {
      window.clearInterval(timer);
      if (swapTimer) window.clearTimeout(swapTimer);
    };
  }, []);

  return (
    <div aria-hidden="true" className="absolute inset-0 isolate motion-reduce:hidden">
      <video ref={first} muted playsInline preload="auto" tabIndex={-1} className="absolute inset-0 h-full w-full object-cover" />
      <video ref={second} muted playsInline preload="auto" tabIndex={-1} className="absolute inset-0 h-full w-full object-cover" />
    </div>
  );
}
