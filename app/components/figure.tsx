"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Clip, Figure as FigureData } from "@/content/cv";
import { FlightTest } from "./flight-test";
import { TaskSet } from "./task-set";
import { attachScrub } from "./scrub";
import { useReducedMotion } from "./use-clip";
import { OPEN_FIGURE } from "./viewer";

const SIZES = "(min-width: 1000px) 58vw, 100vw";
const CELL_SIZES = "(min-width: 1000px) 29vw, 50vw";

/**
 * A figure. Clips play while a quarter of the figure is on screen and fade in over their
 * poster once they actually play; reduced motion keeps them paused.
 * Pressing the figure opens it large in the viewer.
 */
export function Figure({ index, figure }: { index: number; figure: FigureData }) {
  if (figure.media.kind === "flight") {
    const { ratio, angles, runs } = figure.media;
    return <FlightTest index={index} caption={figure.caption} ratio={ratio} angles={angles} runs={runs} hud={figure.hud} />;
  }
  if (figure.media.kind === "set") {
    return <TaskSet index={index} ratio={figure.media.ratio} items={figure.media.items} />;
  }
  return <ClipFigure index={index} figure={figure} />;
}

function ClipFigure({ index, figure }: { index: number; figure: FigureData }) {
  const { media, caption } = figure;
  const box = useRef<HTMLButtonElement>(null);
  const held = useRef(false);
  const sync = useRef<() => void>(() => {});
  const reduced = useReducedMotion();
  // Until the visitor presses Play or Pause, clips follow the motion preference.
  const [choice, setChoice] = useState<boolean | null>(null);
  const paused = choice ?? reduced;

  useEffect(() => {
    if (media.kind === "youtube" || !box.current) return;
    const root = box.current;
    const videos = Array.from(root.querySelectorAll("video"));
    let visible = false;
    sync.current = () => {
      for (const video of videos) {
        if (visible && !held.current) {
          if (!video.getAttribute("src") && video.dataset.src) video.src = video.dataset.src;
          video.muted = true;
          video.play().catch(() => {});
        } else {
          video.pause();
        }
      }
    };

    // The clip fades in over its poster only once it has a frame to show.
    const onPlaying = (event: Event) => (event.target as HTMLElement).setAttribute("data-live", "");
    videos.forEach((video) => video.addEventListener("playing", onPlaying));

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.intersectionRatio >= 0.25;
        sync.current();
      },
      { threshold: [0, 0.25, 0.5] },
    );
    observer.observe(root);
    // A single clip can be scrubbed by hand; leaving it hands playback back.
    const detach = media.kind === "clip" ? attachScrub(root, () => videos[0] ?? null, () => sync.current()) : () => {};
    return () => {
      detach();
      observer.disconnect();
      videos.forEach((video) => video.removeEventListener("playing", onPlaying));
    };
  }, [media.kind]);

  useEffect(() => {
    held.current = paused;
    sync.current();
  }, [paused]);

  return (
    <figure className={media.ratio < 1 ? "figure figure--portrait" : "figure"}>
      <button
        ref={box}
        type="button"
        className="figure__media"
        style={{ aspectRatio: media.ratio }}
        onClick={() => window.dispatchEvent(new CustomEvent(OPEN_FIGURE, { detail: index }))}
        aria-label={`${media.kind === "youtube" ? "Play video" : "Open large"}: ${caption}`}
      >
        {media.kind === "clip" ? <ClipView clip={media} sizes={SIZES} /> : null}
        {media.kind === "grid" ? (
          <span className="figure__grid">
            {media.clips.map((clip) => (
              <span key={clip.src} className="figure__cell">
                <ClipView clip={clip} sizes={CELL_SIZES} />
              </span>
            ))}
          </span>
        ) : null}
        {media.kind === "youtube" ? <Image src={media.poster} alt="" fill sizes={SIZES} /> : null}
        {media.kind === "youtube" ? (
          <span className="figure__play" aria-hidden="true">
            <svg viewBox="0 0 14 16">
              <path d="M0 0 14 8 0 16Z" fill="currentColor" />
            </svg>
          </span>
        ) : null}
        <Hud lines={figure.hud} />
        {media.kind === "clip" ? (
          <span className="figure__scrub" aria-hidden="true">
            <span data-scrub-bar="" />
          </span>
        ) : null}
      </button>
      <div className="figure__row">
        <figcaption className="figure__cap">{caption}</figcaption>
        {media.kind === "youtube" ? null : <PlayButton paused={paused} toggle={() => setChoice(!paused)} />}
      </div>
    </figure>
  );
}

export function PlayButton({ paused, toggle }: { paused: boolean; toggle: () => void }) {
  return (
    <button type="button" className="figure__ctl" onClick={toggle} aria-label={paused ? "Play clip" : "Pause clip"}>
      {paused ? "Play" : "Pause"}
    </button>
  );
}

/** The footage's facts over its lower edge, staggered in on hover, like the photo site's HUD. */
export function Hud({ lines }: { lines?: string[] }) {
  if (!lines?.length) return null;
  return (
    <span className="hud" aria-hidden="true">
      {lines.map((line, i) => (
        <span key={line} className="hud__line" style={{ transitionDelay: `${i * 60}ms` }}>
          {line}
        </span>
      ))}
    </span>
  );
}

function ClipView({ clip, sizes }: { clip: Clip; sizes: string }) {
  return (
    <>
      <Image src={clip.poster} alt={clip.alt} fill sizes={sizes} />
      <video data-src={clip.src} muted loop playsInline preload="none" aria-hidden="true" />
    </>
  );
}
