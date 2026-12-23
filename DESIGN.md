---
name: Ben Li
description: A robotics CV led by five clay models of the machines he built, the sibling of the Capture Volume photography archive.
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

**Creative North Star: "Five Clay Models"**

The first thing on the page is what Ben has built: five models in one white clay, each on the same disc, under the same light and seen from the same angle. One part of each is red: the thing the machine handles or drives. A short name and one fact sit underneath. Pressing a model opens its project below, with the real footage; the first is open from the start. Experience, smaller projects and education follow as three short lists. The whole page is under two screens on a laptop.

Ben's direction (2026-12-22): show what he does at a glance, without much scrolling; look careful and premium; stay technical. He rejected a slogan with a big hero ("too awkward"), a hairline data table ("not good-looking") and a line-up of photo cut-outs ("a little messy"). He liked making and editing the images, and asked for them more abstract, more refined and much tidier.

**Key characteristics**
- The models are abstract; the footage below them is the evidence. Neither replaces the other.
- Sameness is the point: one material, one disc, one camera, one light, five equal columns.
- One typeface, two tones, one red. No rules, boxes, labels in capitals or monospace.

## Colors

A flat pale ground in light mode and near-black at night. Text is `ink` or `mute`. `red` belongs to the models, and marks the open project under them and the gate in the flight-test picker; use it nowhere else. Links are ink, weight 550, with a small arrow.

## Typography

Mona Sans at normal width. The name, his field and his degree are one paragraph in one size, the name in ink and the rest in mute. Weight 550 marks titles and links. Four sizes in all.

## Layout

- Five equal columns. The pictures are cropped to the disc, so its edges line up with the column, the text below it and the page margin.
- The open project is footage (58) and text (42). Below it, three equal columns.
- From 700 to 999px the five stay abreast with smaller labels. Under 700px they slide sideways, and the edge of the next one shows there is more.

## Components

### Model
`machine` on an entry in `content/cv.tsx`: a short name, a still (812 × 1176, transparent) and a sheet of 21 turning frames (7 × 3, three degrees apart, 440 × 498 each). Entries without one go in "More projects". The page draws the shadow under the disc, the same for all.

All five come from one Blender studio: clay `(.74, .735, .72)`, red `#d8101f`, 100mm lens, 14° above, 30° to the side, a disc 1.84 units across and models about 2.1 high.

- **Evolved hand:** a new design from the paper's own design space, with four fingers like the printed rotator. It is not one of the evolved results.
- **Wheel-legged robot:** rebuilt from the CAD model's dimensions, with its own wheels.
- **Drone, dexterous hand, joystick:** simplified models after the real machines.

The five turn together as the pointer crosses them, up to 30° each way, and settle back to the still. The sheets (1 MB in all) load on the first approach, on mouse devices only.

### Open project
Plain links to `#id`, so every project has an address and the page works without scripts, where all five are laid out. Choosing a machine scrolls only as far as needed and keeps the names on screen. From the keyboard, focus moves to the project.

### Figures
Clips play while a quarter of them is on screen, scrub under the pointer, open large when pressed, and always have Play / Pause. YouTube loads only on click. Runs are picked from a row of words: the chosen one is ink and underlined.

### Lists
`details` elements: title, place and dates, then stack. Education has nothing to open and shows everything.

## Motion

One curve, `cubic-bezier(0.16, 1, 0.3, 1)`. Nothing on the stage moves until the pointer does. Reduced motion holds the models still and starts clips paused.

## Do and don't

- **Do** render a new model in the same studio, with exactly one red part.
- **Do** leave a date or a number out rather than guess it.
- **Don't** mix photos or other materials into the line-up.
- **Don't** add a slogan, a second accent, cards, rules or section labels.
- **Don't** present a model as a photo or a result; the footage does that.
