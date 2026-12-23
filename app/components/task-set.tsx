"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { SetItem } from "@/content/cv";
import { Hud, PlayButton } from "./figure";
import { useClip } from "./use-clip";
import { OPEN_FIGURE } from "./viewer";

/*
  A figure that holds several real tests of one project, chosen by tab: pointing at a tab previews
  its clip, pressing keeps it, the clip scrubs under the pointer and opens large in the viewer.
*/

type Props = { index: number; ratio: number; items: SetItem[] };

export function TaskSet({ index, ratio, items }: Props) {
  const [picked, setPicked] = useState(0);
  const [preview, setPreview] = useState<number | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stage = useRef<HTMLButtonElement>(null);
  const item = items[preview ?? picked];

  const { paused, toggle } = useClip(video, stage, item.src);

  const open = () =>
    window.dispatchEvent(
      new CustomEvent(OPEN_FIGURE, {
        detail: { index, media: { kind: "clip", ratio, src: item.src, poster: item.poster, alt: item.alt }, caption: item.alt },
      }),
    );

  return (
    <figure className="figure">
      <button
        ref={stage}
        type="button"
        className="figure__media figure__media--live"
        style={{ aspectRatio: ratio }}
        onClick={open}
        aria-label={`Open large: ${item.alt}`}
      >
        <Image src={item.poster} alt="" fill sizes="(min-width: 1000px) 58vw, 100vw" />
        <video key={item.src} ref={video} src={item.src} poster={item.poster} muted loop playsInline preload="none" aria-hidden="true" data-live="" />
        <Hud lines={item.hud} />
        <span className="figure__scrub" aria-hidden="true">
          <span data-scrub-bar="" />
        </span>
      </button>

      <div className="figure__row">
        <div className="picks" role="group" aria-label="Test" onMouseLeave={() => setPreview(null)}>
          {items.map((it, i) => (
            <button
              key={it.src}
              type="button"
              className="pick"
              aria-pressed={i === (preview ?? picked)}
              onMouseEnter={() => setPreview(i)}
              onFocus={() => setPreview(i)}
              onBlur={() => setPreview(null)}
              onClick={() => {
                setPicked(i);
                setPreview(null);
              }}
            >
              {it.label}
            </button>
          ))}
        </div>
      </div>
      <div className="figure__row">
        <figcaption className="figure__cap" aria-live="polite">
          {item.alt}
        </figcaption>
        <PlayButton paused={paused} toggle={toggle} />
      </div>
    </figure>
  );
}
