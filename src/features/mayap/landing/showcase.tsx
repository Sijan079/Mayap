"use client";

import { useEffect, useRef, useState } from "react";

// "Why we built Mayap": three reasons that take turns, each with a screenshot of the real app (invented data).

const HOLD_MS = 3000;
const REDUCED = "(prefers-reduced-motion: reduce)";

const slides = [
  { file: "search", ms: 5400, title: "Everything in one place", text: "Type a name to find anyone in the church.", alt: "Searching for a name in the People list" },
  { file: "person", ms: 5000, title: "Always up to date", text: "Open a person to see their phone, email and team.", alt: "Opening a person to see their details" },
  { file: "teams", ms: 5000, title: "Clear who cares", text: "Each team shows its leader, so you know who to ask.", alt: "The Teams list with each team leader" },
];

// A browser keeps one animation clock per address, so a GIF shown again stays on its last frame.
// A fresh blob address for each showing starts it from the beginning without downloading it again.
function Recording({ file, alt }: { file: string; alt: string }) {
  const [src, setSrc] = useState<string>();

  useEffect(() => {
    let url: string | undefined;
    let gone = false;
    const still = `/brand/landing/${file}.png`;
    const load = window.matchMedia(REDUCED).matches
      ? Promise.resolve(still)
      : fetch(`/brand/landing/${file}.gif`, { cache: "force-cache" }).then(async (response) => {
          if (!response.ok) return still;
          const blob = await response.blob();
          return gone ? still : (url = URL.createObjectURL(blob));
        });
    load.catch(() => still).then((next) => {
      if (!gone) setSrc(next);
    });
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file]);

  return (
    // eslint-disable-next-line @next/next/no-img-element -- animated screenshot, served as it is
    <img src={src} alt={alt} width={961} height={770} className="h-full w-full object-cover object-left-top [@media(prefers-color-scheme:dark)]:brightness-90" />
  );
}

export default function Showcase() {
  // runs[i] restarts slide i's recording. Only the slide coming in changes, so the one fading out stays as it is.
  const [{ active, runs }, setShow] = useState({ active: 0, runs: slides.map(() => 0) });
  const run = runs[active];
  const show = (pick: (current: number) => number) =>
    setShow((previous) => {
      const next = pick(previous.active);
      return { active: next, runs: previous.runs.map((count, index) => (index === next ? count + 1 : count)) };
    });
  const [playing, setPlaying] = useState(false);
  const root = useRef<HTMLElement>(null);

  // Start when the section is on screen, and not at all for people who turn motion off.
  useEffect(() => {
    const node = root.current;
    if (!node || window.matchMedia(REDUCED).matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      setPlaying(entry.isIntersecting);
      if (entry.isIntersecting) show((current) => current);
    }, { threshold: 0.2 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => show((current) => (current + 1) % slides.length), slides[active].ms + HOLD_MS);
    return () => clearTimeout(timer);
  }, [playing, active, run]);

  return (
    <section ref={root} className="mx-auto max-w-[1120px] px-6 py-[clamp(56px,12vw,112px)]">
      {/* Phone: title, screenshot, reasons. Wide: title and reasons on the left, screenshot on the right. */}
      <div className="grid gap-6 lg:grid-cols-[2fr_3fr] lg:grid-rows-[auto_1fr] lg:gap-x-16 lg:gap-y-8">
        <h2 className="m-0 text-[clamp(30px,8vw,44px)] font-bold leading-[1.1] tracking-[-0.02em] lg:col-start-1">Why we built Mayap</h2>

        <div className="relative aspect-[5/4] self-start overflow-hidden rounded-[20px] border border-my-line bg-my-card shadow-my-popover lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {slides.map((slide, index) => (
            <div key={slide.file} aria-hidden={index !== active} className={`absolute inset-0 transition-opacity duration-700 motion-reduce:transition-none ${index === active ? "opacity-100" : "opacity-0"}`}>
              <Recording key={runs[index]} file={slide.file} alt={slide.alt} />
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2 lg:col-start-1">
          {slides.map((slide, index) => {
            const on = index === active;
            return (
              <button
                key={slide.file}
                type="button"
                aria-pressed={on}
                onClick={() => show(() => index)}
                className={`relative flex flex-col overflow-hidden rounded-2xl border-2 px-5 py-4 text-left transition-colors duration-500 sm:px-[22px] sm:py-5 ${on ? "border-my-line bg-my-card shadow-my-popover" : "border-transparent hover:bg-my-card"}`}
              >
                <span className="flex items-center gap-3.5">
                  <span className={`inline-flex h-10 w-10 flex-none items-center justify-center rounded-full font-my-display text-xl font-bold ${on ? "bg-my-marigold text-my-on-marigold" : "bg-my-line text-my-ink-mid"}`}>{index + 1}</span>
                  <span className="font-my-display text-[22px] font-bold leading-7 sm:text-[26px] sm:leading-8">{slide.title}</span>
                </span>
                <span className={`grid transition-[grid-template-rows,opacity] duration-500 motion-reduce:transition-none ${on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
                  <span className="min-h-0 overflow-hidden">
                    <span className="block pl-[54px] pt-3 text-lg leading-7 text-my-ink-mid">{slide.text}</span>
                  </span>
                </span>
                {on && playing ? <span key={run} aria-hidden="true" className="absolute bottom-0 left-0 h-1 w-full origin-left animate-[landing-progress_linear_forwards] bg-my-marigold" style={{ animationDuration: `${slide.ms + HOLD_MS}ms` }} /> : null}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
