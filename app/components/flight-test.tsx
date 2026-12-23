"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { FlightRun } from "@/content/cv";
import { Hud, PlayButton } from "./figure";
import { useClip } from "./use-clip";
import { OPEN_FIGURE } from "./viewer";

/*
  The drone flight tests as a small explorer (after the framevisualize project): choose the frame's
  tilt, then a takeoff point; hovering a point previews its run, pressing it keeps it, and pressing
  the clip opens it large. Every run is a real recording.
*/

type Props = {
  index: number;
  caption: string;
  ratio: number;
  angles: number[];
  runs: FlightRun[];
  hud?: string[];
};

// Opens on the run the line-up shows: takeoff point 3, steepest tilt.
const FIRST = 3;
const POINTS = Array.from({ length: 10 }, (_, i) => i + 1);

export function FlightTest({ index, caption, ratio, angles, runs, hud }: Props) {
  const [angle, setAngle] = useState(angles[angles.length - 1]);
  const [picked, setPicked] = useState(FIRST);
  const [preview, setPreview] = useState<number | null>(null);
  const video = useRef<HTMLVideoElement>(null);
  const stage = useRef<HTMLButtonElement>(null);

  const atAngle = runs.filter((run) => run.angle === angle);
  const run = atAngle.find((r) => r.id === (preview ?? picked)) ?? atAngle.find((r) => r.id === picked) ?? atAngle[0];

  const { paused, toggle } = useClip(video, stage, run.src);

  const chooseAngle = (next: number) => {
    setAngle(next);
    setPreview(null);
    if (!runs.some((r) => r.angle === next && r.id === picked)) {
      setPicked(runs.find((r) => r.angle === next)?.id ?? 1);
    }
  };

  const open = () =>
    window.dispatchEvent(
      new CustomEvent(OPEN_FIGURE, {
        detail: {
          index,
          media: { kind: "clip", ratio, src: run.src, poster: run.poster, alt: `Takeoff point ${run.id}, frame tilted ${run.angle}°` },
          caption: `Takeoff point ${run.id} through a frame tilted ${run.angle}°`,
        },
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
        aria-label={`Open large: takeoff point ${run.id}, frame tilted ${run.angle}°`}
      >
        {/* The run's first frame sits under the clip, so a switch never flashes empty. */}
        <Image src={run.poster} alt="" fill sizes="(min-width: 1000px) 58vw, 100vw" />
        <video key={run.src} ref={video} src={run.src} poster={run.poster} muted loop playsInline preload="none" aria-hidden="true" data-live="" />
        <Hud lines={[`Frame tilt ${run.angle}°`, `Takeoff point ${run.id}`, ...(hud ?? [])]} />
        <span className="figure__scrub" aria-hidden="true">
          <span data-scrub-bar="" />
        </span>
      </button>

      <div className="figure__row">
        <div className="picks" role="group" aria-label="Frame tilt">
          <TiltGlyph angle={angle} />
          {angles.map((a) => (
            <button key={a} type="button" className="pick" aria-pressed={a === angle} onClick={() => chooseAngle(a)}>
              {a}°
            </button>
          ))}
        </div>
        <div className="picks picks--points" role="group" aria-label="Takeoff point" onMouseLeave={() => setPreview(null)}>
          <span className="picks__name">Takeoff</span>
          {POINTS.map((id) => {
            const recorded = atAngle.some((r) => r.id === id);
            return (
              <button
                key={id}
                type="button"
                className="pick"
                disabled={!recorded}
                aria-pressed={recorded && id === run.id}
                aria-label={recorded ? `Takeoff point ${id}` : `Takeoff point ${id}, not recorded at ${angle}°`}
                onMouseEnter={() => recorded && setPreview(id)}
                onFocus={() => recorded && setPreview(id)}
                onBlur={() => setPreview(null)}
                onClick={() => {
                  setPicked(id);
                  setPreview(null);
                }}
              >
                {id}
              </button>
            );
          })}
        </div>
      </div>
      <div className="figure__row">
        <figcaption className="figure__cap">{caption}</figcaption>
        <PlayButton paused={paused} toggle={toggle} />
      </div>
    </figure>
  );
}

/** A side view of the frame at its tilt, with the flight line passing through it. */
function TiltGlyph({ angle }: { angle: number }) {
  return (
    <svg className="tilt" viewBox="0 0 44 28" aria-hidden="true">
      <path d="M1 25 Q 12 15 22 14 T 43 8" className="tilt__path" />
      <line x1="10" y1="14" x2="34" y2="14" className="tilt__frame" style={{ transform: `rotate(${-angle}deg)` }} />
    </svg>
  );
}
