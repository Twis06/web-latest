"use client";

import { useEffect, useRef, type RefObject } from "react";
import { createLines, type Drawing, type Inks, type Placed } from "./lines";

/** The five machines and their motion, gzipped; made by the studio described in DESIGN.md. */
const FILE = "/cv/machines/line-drawings-2.bin";
/** The column width the machines are framed for. */
const COLUMN = 236;
/** Room under the ground line for what passes below it, in the same pixels. */
const BELOW = 40;
const LINE = 1.3;
/** How far the machines turn as the pointer crosses them, either way. */
const TURN = (10 * Math.PI) / 180;

let file: Promise<ArrayBuffer> | null = null;
const fetchFile = () =>
  (file ??= fetch(FILE)
    .then((response) => {
      if (!response.ok || !response.body) throw new Error("The line drawings did not load");
      return new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    })
    .catch((error) => {
      file = null;
      throw error;
    }));

const colour = (style: CSSStyleDeclaration, name: string) => {
  const hex = style.getPropertyValue(name).trim();
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
};

/**
 * Draws the machines over their stills, all on one canvas, and keeps them moving while they are on
 * screen and not paused. Until the first frame is drawn, and wherever it can't be, the stills stay.
 */
export function useDrawings(stage: RefObject<HTMLElement | null>, canvas: RefObject<HTMLCanvasElement | null>, paused: boolean) {
  const held = useRef(paused);
  const sync = useRef(() => {});

  useEffect(() => {
    const room = stage.current;
    const row = room?.querySelector<HTMLElement>("ul");
    const sheet = canvas.current;
    if (!room || !row || !sheet) return;

    const cells = [...room.querySelectorAll<HTMLElement>("[data-machine]")];
    let lines: ReturnType<typeof createLines> = null;
    let drawings: Drawing[] = [];
    let places: { x: number; y: number; scale: number }[] = [];
    let size = { width: 0, height: 0 };
    let inks: Inks;
    let loading = false;
    let gone = false;
    let visible = false;
    let raf = 0;
    let last = 0;
    let seconds = 0;
    let turn = 0;
    let aim = 0;
    // Computers that can't keep up get fewer pixels, and then the stills. Phones saving power draw a
    // frame every 33 ms by choice, which is fine.
    let limit = 2;
    let pace = 16;

    const measure = () => {
      const box = room.getBoundingClientRect();
      places = cells.map((cell) => {
        const own = cell.getBoundingClientRect();
        return { x: own.left + own.width / 2 - box.left + room.scrollLeft, y: own.bottom - box.top, scale: own.width / COLUMN };
      });
      size = { width: row.offsetWidth, height: Math.ceil(places[0].y + BELOW * places[0].scale) };
      sheet.style.width = `${size.width}px`;
      sheet.style.height = `${size.height}px`;
    };
    const mix = () => {
      const style = getComputedStyle(document.documentElement);
      inks = { ink: colour(style, "--line"), paper: colour(style, "--paper"), red: colour(style, "--red") };
    };

    const draw = () => {
      if (!lines || !drawings.length) return;
      const list: Placed[] = drawings.map((drawing, i) => {
        const { x, y, scale } = places[i];
        const { zoom, place, start } = drawing.head;
        return { drawing, seconds: seconds + start, turn, zoom: zoom * scale, x: x + place[0] * scale, y: y + place[1] * scale };
      });
      const density = Math.min(window.devicePixelRatio || 1, limit);
      lines.draw(list, { ...size, density, fine: density < 1.5 && limit === 2 ? 2 : 1, line: LINE }, inks);
    };

    const step = (time: number) => {
      raf = requestAnimationFrame(step);
      const gap = time - last;
      // Sixty frames a second are plenty on faster screens.
      if (gap < 12) return;
      last = time;
      pace += (Math.min(gap, 200) - pace) * 0.05;
      if (pace > 40) {
        if (limit === 1) return rest();
        limit = 1;
        pace = 16;
      }
      if (!held.current) seconds += Math.min(gap, 100) / 1000;
      turn += (aim - turn) * (1 - Math.exp(-gap / 160));
      if (Math.abs(aim - turn) < 0.0005) turn = aim;
      draw();
      if (held.current && turn === aim) stop();
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };
    const wake = () => {
      if (raf || !visible || !drawings.length || (held.current && turn === aim)) return;
      last = performance.now();
      raf = requestAnimationFrame(step);
    };
    /** Back to the stills for good. */
    const rest = () => {
      stop();
      drawings = [];
      room.removeAttribute("data-live");
      room.setAttribute("data-still", "");
    };

    const begin = () => {
      if (loading || held.current || !visible) return;
      loading = true;
      fetchFile()
        .then((bytes) => {
          if (gone) return;
          lines = createLines(sheet);
          if (!lines) return rest();
          const loaded = new Map(lines.load(bytes).map((drawing) => [drawing.head.name, drawing]));
          drawings = cells.flatMap((cell) => loaded.get(cell.dataset.machine ?? "") ?? []);
          if (drawings.length !== cells.length) return rest();
          measure();
          mix();
          draw();
          room.setAttribute("data-live", "");
          wake();
        })
        .catch(() => {
          if (!gone) rest();
        });
    };
    sync.current = () => {
      begin();
      wake();
    };

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) sync.current();
      else stop();
    });
    seen.observe(room);
    const resized = new ResizeObserver(() => {
      if (!drawings.length) return;
      measure();
      draw();
    });
    resized.observe(room);
    // The switch between light and dark photographs the page at once, so redraw at once.
    const themed = new MutationObserver(() => {
      if (!drawings.length) return;
      mix();
      draw();
    });
    themed.observe(document.documentElement, { attributeFilter: ["data-theme"] });

    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || held.current) return;
      const box = room.getBoundingClientRect();
      aim = -TURN * Math.max(-1, Math.min(1, ((event.clientX - box.left) / box.width) * 2 - 1));
      wake();
    };
    const leave = () => {
      aim = 0;
      wake();
    };
    const lost = () => rest();
    room.addEventListener("pointermove", move);
    room.addEventListener("pointerleave", leave);
    sheet.addEventListener("webglcontextlost", lost);
    return () => {
      gone = true;
      rest();
      room.removeAttribute("data-still");
      seen.disconnect();
      resized.disconnect();
      themed.disconnect();
      room.removeEventListener("pointermove", move);
      room.removeEventListener("pointerleave", leave);
      sheet.removeEventListener("webglcontextlost", lost);
    };
  }, [stage, canvas]);

  useEffect(() => {
    held.current = paused;
    sync.current();
  }, [paused]);
}
