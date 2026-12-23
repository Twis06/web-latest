---
name: Ben Li
description: A robotics CV led by six moving line drawings of the machines he built, the sibling of the Capture Volume photography archive.
colors:
  ground: "#e9e9e7"
  deep: "#dcdcd8"
  ink: "#111110"
  mute: "#5d5d59"
  red: "#d8101f"
  ground-night: "#161615"
  deep-night: "#242423"
  ink-night: "#f0f0ed"
  mute-night: "#9d9d98"
  red-night: "#ee3a42"
  line: "#1a1a19"
  paper: "#f7f7f5"
  line-night: "#f1f1ee"
  paper-night: "#1f1f1e"
typography:
  title:
    fontFamily: "Mona Sans, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "clamp(21px, 1.75vw, 26px)"
    fontWeight: 550
    lineHeight: 1.15
    letterSpacing: "-0.022em"
  large:
    fontFamily: "Mona Sans, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "clamp(18px, 1.4vw, 21px)"
    fontWeight: 400
    lineHeight: 1.32
    letterSpacing: "-0.014em"
  body:
    fontFamily: "Mona Sans, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
  small:
    fontFamily: "Mona Sans, Helvetica Neue, Helvetica, Arial, sans-serif"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: 1.55
rounded:
  footage: "3px"
spacing:
  gutter: "clamp(18px, 2.8vw, 44px)"
  page-max: "1880px"
---

# Design System: Ben Li

## Overview

**Creative North Star: "Six Machines at Work"**

The first thing on the page is what Ben has built, working: six machines drawn in one line weight, standing on one ground line, each doing its job in a loop. One thing in each is red: what the machine handles or meets. Only a short name sits underneath. Pressing a machine opens its project below, with the real footage; pressing it again closes it. Nothing is open at first, so no project stands out over the others. Experience, smaller projects and education follow as three short lists. Closed, the whole page is about one laptop screen.

Ben's direction (2026-12-22): show what he does at a glance, without much scrolling; look careful and premium; stay technical. He rejected a slogan with a big hero ("too awkward"), a hairline data table ("not good-looking"), a line-up of photo cut-outs ("a little messy") and five clay models ("a bit odd"; kept on the `clay-lineup` branch). He asked for simple animation that shows the machines moving, the way robotics companies show a policy running. On 2026-12-23 he liked the result and asked for no small text under the machines' names and for no single project lying open on its own.

**Key characteristics**
- The drawings are simplified; the footage below them is the evidence. Neither replaces the other.
- Sameness is the point: one line weight, one flat fill, one ground line, six equal columns. The motion is what differs.
- One typeface, two tones, one red. No rules, boxes, labels in capitals or monospace.

## Colors

A flat pale ground in light mode and near-black at night. Text is `ink` or `mute`. `red` belongs to the drawings, and marks the open project under them and the gate in the flight-test picker; use it nowhere else. Links are ink, weight 550, with a small arrow.

## Typography

Mona Sans at normal width. The name, his field and his degree are one paragraph in one size, the name in ink and the rest in mute. Weight 550 marks titles and links. Four sizes in all.

## Layout

- Six equal columns. The lower edge of each column's drawing is the ground line. Drawings may reach a little past their column, never into the next machine.
- The open project is footage (58) and text (42). Below the line-up, three equal columns.
- From 700 to 999px the six stay abreast with smaller labels. Under 700px they slide sideways, and the edge of the next one shows there is more.

## Components

### Drawing
`machine` on an entry in `content/cv.tsx`: a short name, a description, and one line saying where the motion comes from, shown at the end of the open project. Entries without one go in "More projects".

- `public/cv/machines/line-drawings-3.bin`: all six machines and their motion, 455 KB gzipped. Rename it when it changes.
- `line-<id>-day.webp`, `line-<id>-night.webp`: the first frame, 712 x 880 for a box of 356 x 440 around a column of 236 x 350.
- `app/components/lines.ts` draws them on one WebGL 2 canvas: a line of 1.3px wherever a part, a step in depth or a crease begins, over a flat fill. `use-drawings.ts` places them on their columns and runs the time.

What moves, and why it moves that way:

- **Evolved hands:** four hands from the paper's own design space, with three, four, five and two fingers, closing on the same cube. The motion is computed, and they are not the evolved results.
- **Modular wheel-leg:** Ben's trained terrain policy (`command_router_v6_terrain500`) in MuJoCo, crossing one-sided swells of 50 mm, stairs up to 72 mm, and random blocks up to 24 mm, closed into a loop. A stride that scissors the legs and a levelling term are added on top of the policy's joint targets, within the motors' 2.5 N·m. The ground is a belt of slats: `belt` in the file's header gives its length and the piece on show, and the renderer cuts the slats to that piece.
- **Bottle flip:** a trained policy (`rated-318` in the yam-bottle-flip project) shaking and throwing a bottle with 110 mL of water, recorded in MuJoCo with the motors held to their continuous torque rating. In that model the grip and release are ideal and the water is two moving masses. Swing and flight play at 0.45 of real speed; the arm’s return and the next bottle are added.
- **Drone:** a computed flight path through gates tilted 80 degrees. The attitude follows from the thrust the path needs. Played slower than real time.
- **Dexterous hand:** a reorientation policy turning a cube, recorded in MuJoCo.
- **Joystick:** a small physics simulation of a hand pushing the stick through virtual detents.

The stills are there first and stay wherever the drawings can't move: without scripts, without a GPU, or when a computer can't keep up. The machines turn together by up to 10 degrees as a mouse crosses them. They stop off screen.

### Open project
Plain links to `#id`, so every project has an address and the page works without scripts, where all six are laid out. Choosing a machine scrolls only as far as needed and keeps the names on screen. From the keyboard, focus moves to the project.

### Figures
Clips play while a quarter of them is on screen, scrub under the pointer, open large when pressed, and always have Play / Pause. YouTube loads only on click. Runs are picked from a row of words: the chosen one is ink and underlined.

### Lists
`details` elements: a title, and for jobs and schools one line with the place and dates. The rest, stack included, is inside. The plus beside a title, here and under the machines, says it opens.

## Motion

One curve, `cubic-bezier(0.16, 1, 0.3, 1)`. The drawings loop, with Play / Pause above them. Reduced motion shows the stills and starts clips paused; Play still works.

## Do and don't

- **Do** draw a new machine with the same line and exactly one red thing, and say where its motion comes from.
- **Do** leave a date or a number out rather than guess it.
- **Don't** mix photos or other materials into the line-up.
- **Don't** add a slogan, a second accent, cards, rules or section labels.
- **Don't** present a drawing as a result, or a computed motion as a policy; the footage and the line under it do that.
