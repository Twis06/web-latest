import { Fragment } from "react";
import type { Entry } from "@/content/cv";
import { profile, sections } from "@/content/cv";
import { Arrow } from "./components/arrow";
import { Contact } from "./components/contact";
import { Figure } from "./components/figure";
import { Lineup } from "./components/lineup";
import { ThemeToggle } from "./components/theme-toggle";
import { Viewer, type ViewerFigure } from "./components/viewer";

const entriesOf = (id: string) => sections.find((section) => section.id === id)?.entries ?? [];

const projects = entriesOf("projects");
const machines = projects.filter((entry) => entry.machine);
const lists = [
  { id: "experience", title: "Experience", entries: entriesOf("experience") },
  { id: "more-projects", title: "More projects", entries: projects.filter((entry) => !entry.machine) },
  { id: "education", title: "Education", entries: entriesOf("education") },
];

// The viewer steps through every figure in the order the page shows them.
const pictured = [...machines, ...lists.flatMap((list) => list.entries)].filter((entry) => entry.figure);
const viewerFigures: ViewerFigure[] = pictured.map((entry) => ({
  title: entry.title,
  caption: entry.figure!.caption,
  media: entry.figure!.media,
}));

const span = (when?: Entry["when"]) => when?.join(" to ").replace("to Now", "to now");

/** When a project was made and what with. An employer's dates stand beside its name instead. */
const dated = ({ org, when, meta }: Entry) => [org ? undefined : span(when), meta].filter(Boolean).join(". ");

export default function Home() {
  const updated = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(new Date());

  return (
    <div className="page">
      <header className="head">
        <div className="head__who">
          <h1>{profile.name}</h1>
          <p>{profile.focus}</p>
          <p>{profile.line}</p>
        </div>
        <div className="head__links">
          <Contact email={profile.email} github={profile.github} photography={profile.photography} />
          <ThemeToggle />
        </div>
      </header>

      <Lineup items={machines.map((entry) => ({ id: entry.id, title: entry.title, machine: entry.machine! }))}>
        {machines.map((entry) => (
          <Fragment key={entry.id}>
            <Media entry={entry} />
            <div className="project__text">
              <h2 className="project__title">{entry.title}</h2>
              <EntryBody entry={entry} motion={entry.machine!.motion} />
            </div>
          </Fragment>
        ))}
      </Lineup>

      <div className="lists">
        {lists.map((list) => (
          <section key={list.id} id={list.id} className="list">
            <h2 className="list__title">{list.title}</h2>
            {list.entries.map((entry) => (
              <details key={entry.id} id={entry.id} className="item">
                <summary>
                  <Heading entry={entry} />
                </summary>
                <div className="item__body">
                  <EntryBody entry={entry} />
                  <Media entry={entry} />
                </div>
              </details>
            ))}
          </section>
        ))}
      </div>

      <footer className="foot">Updated {updated}</footer>

      <Viewer figures={viewerFigures} />
    </div>
  );
}

function Media({ entry }: { entry: Entry }) {
  return entry.figure ? <Figure index={pictured.indexOf(entry)} figure={entry.figure} /> : null;
}

function Heading({ entry }: { entry: Entry }) {
  const place = typeof entry.org === "object" ? entry.org.label : entry.org;
  return (
    <>
      <span className="item__title">{entry.title}</span>
      {place ? <span className="item__sub">{[place, span(entry.when)].filter(Boolean).join(", ")}</span> : null}
    </>
  );
}

/** What an entry says once opened: byline, what was done, links and press, then date, stack and the drawing's source. */
function EntryBody({ entry, motion }: { entry: Entry; motion?: string }) {
  const { org, authors, venue, links = [], press, points } = entry;
  const out = typeof org === "object" ? [org, ...links] : links;

  return (
    <>
      {authors ? (
        <p className="byline">
          {authors.map((author, i) => (
            <Fragment key={author}>
              {i ? ", " : null}
              {author === profile.author ? <b>{author}</b> : author}
            </Fragment>
          ))}
          . {venue}
        </p>
      ) : null}
      <ul className="points">
        {points.map((point, i) => (
          <li key={i}>{point}</li>
        ))}
      </ul>
      {out.length ? <Links links={out} /> : null}
      {press ? <Links label="Press" links={press} /> : null}
      <div className="stack">
        <p>{dated(entry)}</p>
        {motion ? <p>{motion}</p> : null}
      </div>
    </>
  );
}

function Links({ label, links }: { label?: string; links: { label: string; href: string }[] }) {
  return (
    <p className="links">
      {label ? <span className="links__name">{label}</span> : null}
      {links.map((link) => (
        <a key={link.href} className="out" href={link.href} target="_blank" rel="noopener noreferrer">
          {link.label}
          <Arrow />
        </a>
      ))}
    </p>
  );
}
