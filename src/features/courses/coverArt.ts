import { coverFamily } from "./coverFamily.ts";

/**
 * What a course cover shows, worked out from the course title and category alone, so a course
 * added tomorrow gets a cover without anyone drawing one. The look is the one DATA+ uses for the
 * course images on dataplusrwanda.com. Everything here is in "design units": the original
 * artwork is 1600 by 1000, and CourseThumb scales it to the tile.
 */
export const COVER_PEOPLE = ["geo", "excel", "ai", "python", "mel", "data", "r", "grant"] as const;
export type CoverPerson = (typeof COVER_PEOPLE)[number];

/** A person's place on the cover, measured from the right and bottom edges. */
export type Placement = { person: CoverPerson; right: number; bottom: number; width: number; height: number };

/** Two circle colourings, so the person always stands out from the circle behind them. */
export type CoverTone = "lime" | "sage";
export type CoverScene = { tone: CoverTone; people: Placement[] };

const solo = (tone: CoverTone, person: CoverPerson, right: number, width: number, height: number): CoverScene => ({
  tone,
  people: [{ person, right, bottom: 0, width, height }],
});

const SOLO: Record<CoverPerson, CoverScene> = {
  geo: solo("lime", "geo", 65, 622, 930),
  excel: solo("sage", "excel", 21, 692, 930),
  ai: solo("lime", "ai", -15, 750, 930),
  python: solo("sage", "python", -14, 955, 955),
  // These two pictures end at their right edge, so they run just past the edge of the cover.
  mel: solo("lime", "mel", -3, 886, 855),
  r: solo("lime", "r", -3, 737, 930),
  data: solo("sage", "data", 24, 706, 940),
  grant: solo("sage", "grant", 4, 826, 900),
};

/** Group pictures, back to front. */
const GROUPS = {
  bootcamp: {
    tone: "lime",
    people: [
      { person: "geo", right: 313, bottom: -5, width: 522, height: 780 },
      { person: "ai", right: -91, bottom: -5, width: 629, height: 780 },
      { person: "data", right: 56, bottom: 0, width: 661, height: 880 },
    ],
  },
  delegation: {
    tone: "sage",
    people: [
      { person: "python", right: -205, bottom: -10, width: 860, height: 860 },
      { person: "r", right: 142, bottom: 0, width: 658, height: 830 },
    ],
  },
  executives: {
    tone: "lime",
    people: [
      { person: "excel", right: -115, bottom: -5, width: 610, height: 820 },
      { person: "grant", right: 34, bottom: 0, width: 808, height: 880 },
    ],
  },
} satisfies Record<string, CoverScene>;

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const BEFORE = "(?<![\\p{L}\\p{N}])";
const AFTER = "(?![\\p{L}\\p{N}])";
const anyOf = (words: string[]) => new RegExp(`${BEFORE}(?:${words.map(escape).join("|")})${AFTER}`, "iu");

const GROUP_RULES: { group: keyof typeof GROUPS; test: RegExp }[] = [
  { group: "bootcamp", test: anyOf(["bootcamp", "boot camp", "bootcamps"]) },
  { group: "delegation", test: anyOf(["delegation", "délégation", "sudan", "sudanese", "soudan", "soudanaise"]) },
  { group: "executives", test: anyOf(["executive", "executives", "leaders", "leadership", "dirigeants", "cadres"]) },
];

/** The tool or subject named first in a title decides who is on the cover. */
const PERSON_WORDS: Record<CoverPerson, string[]> = {
  geo: ["geospatial", "géospatial", "géospatiale", "gis", "sig", "qgis", "arcgis", "mapping", "cartographie", "spatial", "remote sensing"],
  excel: ["excel", "power bi", "tableau", "spreadsheet", "spreadsheets", "dashboard", "dashboards"],
  ai: ["ai", "ia", "artificial intelligence", "intelligence artificielle", "machine learning", "chatgpt", "generative", "project management", "gestion de projet"],
  python: ["python"],
  mel: ["monitoring", "evaluation", "suivi", "évaluation", "m&e", "mel", "meal", "kobo", "kobotoolbox", "odk"],
  data: ["data management", "gestion des données", "sql", "database", "databases", "data entry", "data collection"],
  r: ["r", "stata", "spss", "statistics", "statistiques", "biostatistics"],
  grant: ["grant", "grants", "proposal", "proposals", "proposition", "research", "recherche", "taxation", "tax", "loan", "contract"],
};

const PERSON_RULES = COVER_PEOPLE.map((person) => ({ person, test: anyOf(PERSON_WORDS[person]) }));

/** Small stable hash, so a title with no known subject always gets the same person. */
function hash(text: string): number {
  let value = 7;
  for (const letter of text) value = (value * 31 + (letter.codePointAt(0) ?? 0)) >>> 0;
  return value;
}

/* The person for Excel stays out of the general pool: most catalogues have an Excel course beside a general one. */
const FAMILY_POOL: Record<ReturnType<typeof coverFamily>, readonly CoverPerson[]> = {
  geo: ["geo"],
  me: ["mel"],
  ai: ["ai"],
  research: ["grant"],
  data: ["data", "python", "r", "grant", "ai"],
};

/** The person whose subject comes first in the title, or null when the title names none. */
function personFor(title: string): CoverPerson | null {
  let best: { person: CoverPerson; at: number } | null = null;
  for (const { person, test } of PERSON_RULES) {
    const at = title.search(test);
    if (at >= 0 && (!best || at < best.at)) best = { person, at };
  }
  return best?.person ?? null;
}

export function coverScene(course: { title: string; category?: string | null }): CoverScene {
  const group = GROUP_RULES.find((rule) => rule.test.test(course.title));
  if (group) return GROUPS[group.group];
  return SOLO[coverLead(course)];
}

/** One person for small tiles, where a group would be too small to read. */
export function coverLead(course: { title: string; category?: string | null }): CoverPerson {
  const group = GROUP_RULES.find((rule) => rule.test.test(course.title));
  if (group) return GROUPS[group.group].people[GROUPS[group.group].people.length - 1].person;
  const named = personFor(course.title);
  if (named) return named;
  const pool = FAMILY_POOL[coverFamily(course)];
  return pool[hash(course.title.trim().toLowerCase()) % pool.length];
}

/** The part of the title set in lime: the most specific subject it names, else its first real word. */
const HIGHLIGHTS: RegExp[] = [
  anyOf(["bootcamp"]),
  anyOf(["applied ai", "machine learning", "power bi", "artificial intelligence", "intelligence artificielle", "geospatial", "géospatial", "géospatiale", "qgis", "arcgis", "gis", "sig", "excel", "python", "sql", "tableau", "r", "stata", "spss", "kobotoolbox", "kobo", "ai", "ia", "monitoring", "suivi", "m&e", "grant", "grants", "research", "recherche", "taxation", "statistics", "statistiques"]),
  anyOf(["data", "données", "analysis", "analytics", "analyse"]),
];
const SMALL_WORDS = new Set(["the", "a", "an", "to", "for", "of", "and", "in", "on", "with", "le", "la", "les", "l", "un", "une", "des", "du", "de", "pour", "et", "en", "à", "au", "aux"]);

export function coverHighlight(title: string): [start: number, end: number] {
  for (const pattern of HIGHLIGHTS) {
    const match = pattern.exec(title);
    if (match) return [match.index, match.index + match[0].length];
  }
  for (const match of title.matchAll(/[\p{L}\p{N}]+/gu)) {
    if (!SMALL_WORDS.has(match[0].toLowerCase())) return [match.index, match.index + match[0].length];
  }
  return [0, 0];
}

/* Letter widths of Montserrat Bold, in hundredths of the font size. Letters not listed count as 66. */
const WIDTHS: Record<string, number> = {
  A: 77, B: 76, C: 72, D: 83, E: 67, F: 64, G: 77, H: 81, I: 33, J: 54, K: 74, L: 60, M: 96, N: 81, O: 84, P: 73, Q: 84, R: 74,
  S: 64, T: 62, U: 79, V: 75, W: 116, X: 71, Y: 68, Z: 67, a: 62, b: 69, c: 59, d: 69, e: 63, f: 39, g: 70, h: 69, i: 30, j: 31,
  k: 66, l: 30, m: 105, n: 69, o: 66, p: 69, q: 69, r: 43, s: 53, t: 44, u: 69, v: 60, w: 94, x: 60, y: 60, z: 54, " ": 28,
  "&": 73, "+": 60, "-": 39, ",": 26, ".": 26, ":": 26, ";": 26, "'": 23, "’": 26, "(": 36, ")": 36, "/": 39, "1": 39,
};
const widthOf = (text: string) => [...text].reduce((sum, letter) => sum + (WIDTHS[letter] ?? 66), 0) / 100;

export type TitleLine = { text: string; lit: boolean }[];
export type CoverTitle = { size: number; lines: TitleLine[] };

/** Title sizes on the website covers run from 128 down to 92; longer titles go smaller. */
const SIZES = [128, 118, 108, 100, 92, 84, 76, 68, 60];
const COLUMN = 745;
const HEIGHT = 400;
const LEADING = 1.02;

type Word = { text: string; start: number };

function wrap(words: Word[], size: number): Word[][] {
  const limit = COLUMN / size;
  const lines: Word[][] = [];
  let width = 0;
  for (const word of words) {
    const wide = widthOf(word.text);
    if (lines.length && width + WIDTHS[" "] / 100 + wide <= limit) {
      lines[lines.length - 1].push(word);
      width += WIDTHS[" "] / 100 + wide;
    } else {
      lines.push([word]);
      width = wide;
    }
  }
  return lines;
}

/** The largest size at which the whole title fits its column, already broken into lines. */
export function coverTitle(rawTitle: string): CoverTitle {
  const title = rawTitle.replace(/\s+/g, " ").trim();
  const words: Word[] = [...title.matchAll(/\S+/g)].map((match) => ({ text: match[0], start: match.index }));
  const [from, to] = coverHighlight(title);
  const fits = (size: number) => {
    const lines = wrap(words, size);
    return lines.length * size * LEADING <= HEIGHT && words.every((word) => widthOf(word.text) * size <= COLUMN);
  };
  const size = SIZES.find(fits) ?? SIZES[SIZES.length - 1];
  const most = Math.floor(HEIGHT / (size * LEADING));
  const wrapped = wrap(words, size);
  const lines = wrapped.slice(0, most).map((line): TitleLine => {
    const start = line[0].start;
    const end = line[line.length - 1].start + line[line.length - 1].text.length;
    // A comma right after the lit word is lit with it, as on the website's Monitoring cover.
    const litEnd = title[to] === "," ? to + 1 : to;
    const a = Math.min(Math.max(from, start), end);
    const b = Math.min(Math.max(litEnd, start), end);
    return [
      { text: title.slice(start, a), lit: false },
      { text: title.slice(a, b), lit: true },
      { text: title.slice(b, end), lit: false },
    ].filter((part) => part.text);
  });
  if (wrapped.length > most) lines[most - 1].push({ text: "…", lit: false });
  return { size, lines };
}

/** Where each person's face is in their picture, as shares of its width and height, for small tiles. */
export const COVER_FACE: Record<CoverPerson, { x: number; top: number; zoom: number }> = {
  geo: { x: 0.47, top: 0, zoom: 2.1 },
  excel: { x: 0.4, top: 0.005, zoom: 2.1 },
  ai: { x: 0.54, top: 0.005, zoom: 2.1 },
  python: { x: 0.49, top: 0.058, zoom: 2.2 },
  mel: { x: 0.46, top: 0, zoom: 1.25 },
  data: { x: 0.465, top: 0, zoom: 2.1 },
  r: { x: 0.425, top: 0, zoom: 2.1 },
  grant: { x: 0.465, top: 0.058, zoom: 2.2 },
};

/** Width over height of each person's picture. */
export const coverRatio = (person: CoverPerson) => SOLO[person].people[0].width / SOLO[person].people[0].height;

/** The tone a person is shown on when alone. */
export const coverTone = (person: CoverPerson) => SOLO[person].tone;
