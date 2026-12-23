"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { attachScrub } from "./scrub";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export function useReducedMotion() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(REDUCED_MOTION);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
}

/**
 * One looping clip on a stage: it loads and plays only while a quarter of it is on screen, scrubs
 * under a fine pointer, and starts paused under reduced motion until the visitor presses Play.
 */
export function useClip(video: RefObject<HTMLVideoElement | null>, stage: RefObject<HTMLElement | null>, src: string) {
  const reduced = useReducedMotion();
  const [choice, setChoice] = useState<boolean | null>(null);
  const paused = choice ?? reduced;
  const held = useRef(paused);
  const visible = useRef(false);
  const sync = useRef(() => {});

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    sync.current = () => {
      if (visible.current && !held.current) {
        el.muted = true;
        el.play().catch(() => {});
      } else {
        el.pause();
      }
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible.current = entry.intersectionRatio >= 0.25;
        sync.current();
      },
      { threshold: [0, 0.25] },
    );
    observer.observe(el);
    const detach = stage.current ? attachScrub(stage.current, () => video.current, () => sync.current()) : () => {};
    return () => {
      detach();
      observer.disconnect();
    };
  }, [video, stage, src]);

  useEffect(() => {
    held.current = paused;
    sync.current();
  }, [paused]);

  return { paused, toggle: () => setChoice(!paused) };
}

