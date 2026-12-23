"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from "react";
import type { Machine } from "@/content/cv";
import { useReducedMotion } from "./use-clip";

/*
  Five models of the machines, rendered in one clay under one light, each on the same disc. Pressing
  one opens its project underneath; the first is open from the start. They are plain links to those
  projects, so the page still works without scripts.
*/

export type LineupItem = { id: string; title: string; note?: string; machine: Machine };

/** Every still is the same picture size, so the discs line up. */
const STILL = { width: 812, height: 1176 };
/** Every model was also rendered turning, three degrees a frame, on one sheet of the same layout. */
const TURN = { frames: 21, columns: 7, rows: 3 };
const REST = (TURN.frames - 1) / 2;

export function Lineup({ items, children }: { items: LineupItem[]; children: ReactNode[] }) {
  const [open, setOpen] = useState(0);
  const panels = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLUListElement>(null);
  useTurntables(stage);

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
    <section id="projects" aria-label="Projects">
      <ul className="stage" ref={stage}>
        {items.map((item, i) => (
          <li key={item.id} className="machine">
            <a href={`#${item.id}`} className="machine__link" aria-labelledby={`${item.id}-name`} aria-current={i === open ? "true" : undefined} onClick={(event) => choose(event, i)}>
              <span className="machine__object">
                <Image src={item.machine.src} alt={item.machine.alt} {...STILL} sizes="(min-width: 1000px) 18vw, 160px" priority draggable={false} />
                <span className="machine__turn" data-sheet={item.machine.turn} aria-hidden="true" />
              </span>
              <span className="machine__label" id={`${item.id}-name`}>
                <span className="machine__title">{item.machine.name}</span>
                {item.note ? <span className="machine__note"> {item.note}</span> : null}
              </span>
            </a>
          </li>
        ))}
      </ul>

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

/*
  The five discs turn together as the pointer crosses the stage, and settle back when it leaves. The
  sheets load on the first approach, and the turning starts once all of them are ready.
*/
function useTurntables(stage: RefObject<HTMLUListElement | null>) {
  const reduced = useReducedMotion();

  useEffect(() => {
    const row = stage.current;
    if (!row || reduced || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const cells = [...row.querySelectorAll<HTMLElement>("[data-sheet]")];
    let loading = false;
    let ready = false;
    let raf = 0;
    let at = REST;
    let aim = REST;

    const draw = () => {
      at += (aim - at) * 0.12;
      if (Math.abs(aim - at) < 0.05) at = aim;
      const k = Math.round(at);
      const place = `${((k % TURN.columns) / (TURN.columns - 1)) * 100}% ${(Math.floor(k / TURN.columns) / (TURN.rows - 1)) * 100}%`;
      for (const cell of cells) cell.style.backgroundPosition = place;
      // Facing front again, the sharper still takes over.
      row.toggleAttribute("data-turning", k !== REST);
      raf = at === aim ? 0 : requestAnimationFrame(draw);
    };
    const wake = () => {
      if (ready && !raf) raf = requestAnimationFrame(draw);
    };
    const load = () => {
      if (loading) return;
      loading = true;
      Promise.all(
        cells.map((cell) => {
          const sheet = new window.Image();
          sheet.src = cell.dataset.sheet ?? "";
          return sheet.decode().then(() => {
            cell.style.backgroundImage = `url(${sheet.src})`;
          });
        }),
      )
        .then(() => {
          ready = true;
          wake();
        })
        .catch(() => {});
    };
    const move = (event: PointerEvent) => {
      load();
      const box = row.getBoundingClientRect();
      const t = ((event.clientX - box.left) / box.width) * 2 - 1;
      aim = REST + Math.max(-1, Math.min(1, t)) * REST;
      wake();
    };
    const leave = () => {
      aim = REST;
      wake();
    };
    row.addEventListener("pointermove", move);
    row.addEventListener("pointerleave", leave);
    return () => {
      row.removeEventListener("pointermove", move);
      row.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
      row.removeAttribute("data-turning");
    };
  }, [stage, reduced]);
}
