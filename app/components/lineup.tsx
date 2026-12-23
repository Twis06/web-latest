"use client";

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";
import type { Machine } from "@/content/cv";
import { useReducedMotion } from "./use-clip";
import { useDrawings } from "./use-drawings";

/*
  Five of the machines, drawn in line and moving on one ground line. Pressing one opens its project
  underneath, and pressing it again closes it. They are plain links to those projects, and each has
  a still, so the page works without scripts too.
*/

export type LineupItem = { id: string; title: string; machine: Machine };

export function Lineup({ items, children }: { items: LineupItem[]; children: ReactNode[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const panels = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  // Until the visitor presses Play or Pause, the machines follow the motion preference.
  const reduced = useReducedMotion();
  const [choice, setChoice] = useState<boolean | null>(null);
  const paused = choice ?? reduced;
  useDrawings(stage, canvas, paused);

  // A link to a project opens it, whether it stands here or is listed below.
  useEffect(() => {
    const follow = () => {
      const id = window.location.hash.slice(1);
      const i = items.findIndex((item) => item.id === id);
      if (i >= 0) setOpen(i);
      const listed = id ? document.getElementById(id) : null;
      if (listed instanceof HTMLDetailsElement) listed.open = true;
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [items]);

  const choose = (event: MouseEvent, i: number) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    if (i === open) {
      setOpen(null);
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
      return;
    }
    setOpen(i);
    window.history.replaceState(null, "", `#${items[i].id}`);
    const byKeyboard = event.detail === 0;
    requestAnimationFrame(() => {
      const panel = panels.current?.children[i] as HTMLElement | undefined;
      if (!panel) return;
      if (byKeyboard) panel.focus({ preventScroll: true });
      // Bring the project into view, but never push the machines' names off the top.
      const box = panel.getBoundingClientRect();
      const names = stage.current?.querySelector(".machine__label")?.getBoundingClientRect().height ?? 0;
      const over = Math.min(box.bottom - window.innerHeight + 24, box.top - names - 40);
      if (over > 0) window.scrollBy({ top: over });
    });
  };

  return (
    <section id="projects" className="lineup" aria-label="Projects">
      <div className="stage" ref={stage}>
        <ul className="stage__row">
          {items.map((item, i) => (
            <li key={item.id} className="machine">
              <a href={`#${item.id}`} className="machine__link" aria-labelledby={`${item.id}-name`} aria-expanded={i === open} onClick={(event) => choose(event, i)}>
                <span className="machine__drawing" data-machine={item.id}>
                  <span
                    className="machine__still"
                    role="img"
                    aria-label={item.machine.alt}
                    style={{ "--day": `url(/cv/machines/line-${item.id}-day.webp)`, "--night": `url(/cv/machines/line-${item.id}-night.webp)` } as CSSProperties}
                  />
                </span>
                <span className="machine__label" id={`${item.id}-name`}>
                  <span className="machine__title">{item.machine.name}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <canvas ref={canvas} className="stage__canvas" aria-hidden="true" />
      </div>
      <button type="button" className="stage__ctl" onClick={() => setChoice(!paused)} aria-label={paused ? "Play drawings" : "Pause drawings"}>
        {paused ? "Play" : "Pause"}
      </button>

      <div ref={panels} className="panels">
        {children.map((child, i) => (
          <article key={items[i].id} id={items[i].id} className="project" aria-label={items[i].title} tabIndex={-1} data-open={i === open ? "" : undefined}>
            {child}
          </article>
        ))}
      </div>
    </section>
  );
}
