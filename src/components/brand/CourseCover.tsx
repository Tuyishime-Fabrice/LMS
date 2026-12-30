import { useMemo } from "react";
import { cn } from "@/lib/utils";

/**
 * Course covers drawn from the DATA+ logo's own parts: bars, the curved
 * elbow, the D and the four-point star. Every subject has its own
 * composition and the course title seeds the details, so a course without a
 * photograph still gets a cover that is recognisably its own.
 */
type Palette = { ground: string; a: string; b: string; c: string; accent: string };

const c = (name: string, alpha?: number) => (alpha === undefined ? `hsl(var(--${name}))` : `hsl(var(--${name}) / ${alpha})`);
const PALETTES: Record<"forest" | "eucalyptus" | "sage" | "ivory" | "deep", Palette> = {
  forest: { ground: c("forest"), a: c("eucalyptus"), b: c("forest-raised"), c: c("ivory"), accent: c("lime") },
  eucalyptus: { ground: c("eucalyptus"), a: c("forest"), b: c("sage"), c: c("ivory"), accent: c("lime") },
  sage: { ground: c("sage"), a: c("forest"), b: c("eucalyptus"), c: c("ivory"), accent: c("lime") },
  ivory: { ground: c("muted"), a: c("forest"), b: c("eucalyptus"), c: c("sage"), accent: c("lime") },
  deep: { ground: c("forest-deep"), a: c("sage"), b: c("eucalyptus"), c: c("forest-raised"), accent: c("lime") },
};

function seedFrom(text: string) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  // One mixing step per draw keeps neighbouring titles visually distinct.
  return () => {
    hash = (hash + 0x6d2b79f5) | 0;
    hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
    hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
    return ((hash ^= hash >>> 16) >>> 0) / 4294967296;
  };
}

type Draw = (random: () => number, p: Palette) => JSX.Element;

/** Data and analytics: columns, with the reading line stepping across them. */
const columns: Draw = (random, p) => {
  const base = [70, 110, 90, 150, 125, 185, 160, 205];
  const lit = 4 + Math.floor(random() * 3);
  return (
    <>
      {base.map((height, i) => {
        const h = Math.round((height + (random() - 0.5) * 36) / 10) * 10;
        return <rect key={i} x={i * 50 + 6} y={250 - h} width={38} height={h} fill={i === lit ? p.accent : i % 3 === 1 ? p.a : p.b} />;
      })}
      <path d="M0 176H81a26 26 0 0 0 26-26v-14a26 26 0 0 1 26-26h74a26 26 0 0 0 26-26V70a26 26 0 0 1 26-26H400" fill="none" stroke={p.c} strokeWidth="11" />
    </>
  );
};

/** Monitoring and evaluation: measured rings closing in on a target. */
const rings: Draw = (random, p) => {
  const left = random() > 0.5;
  const x = left ? 110 : 290;
  const tones = [p.b, p.a, p.c, p.a];
  return (
    <>
      {[250, 196, 142, 88].map((r, i) => (
        <circle key={r} cx={x} cy={250} r={r} fill="none" stroke={tones[i]} strokeWidth={26} />
      ))}
      <path d={`M${x} 250V${250 - 36}a36 36 0 0 1 36 36Z`} fill={p.accent} />
      <path d={`M${x} 250V${250 - 36}a36 36 0 0 0 -36 36Z`} fill={p.c} />
    </>
  );
};

/** AI and digital skills: the star at the heart of the mark, at scale. */
const star: Draw = (random, p) => {
  const x = 200 + Math.round((random() - 0.5) * 120);
  const y = 125;
  return (
    <>
      <rect x={0} y={0} width={x - 18} height={y - 17} rx={0} fill={p.b} />
      <rect x={x + 18} y={y + 17} width={400} height={200} fill={p.b} />
      <path d={`M${x - 18} -40V${y - 109}a92 92 0 0 1 -92 92H-20v34H${x - 110}a92 92 0 0 1 92 92V300h36V${y + 109}a92 92 0 0 1 92 -92H420v-34H${x + 110}a92 92 0 0 1 -92 -92V-40Z`} fill={p.a} />
      <circle cx={x} cy={y} r={20} fill={p.accent} />
    </>
  );
};

/** Project management: work laid out in time, one item now in progress. */
const timeline: Draw = (random, p) => {
  const rows = [[20, 130], [96, 150], [170, 96], [214, 150], [300, 130]];
  const lit = 1 + Math.floor(random() * 3);
  return (
    <>
      {[80, 160, 240, 320].map((x) => <rect key={x} x={x} y={0} width={1.5} height={250} fill={p.a} opacity={0.22} />)}
      {rows.map(([x, w], i) => (
        <rect key={i} x={x} y={24 + i * 44} width={w + Math.round(random() * 24)} height={26} rx={4} fill={i === lit ? p.accent : i % 2 ? p.a : p.c} />
      ))}
    </>
  );
};

/** Business and finance: steps that build on one another. */
const steps: Draw = (random, p) => {
  const lift = Math.round(random() * 16);
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M${-20 + i * 96} ${290 - i * 14}V${214 - i * 48 - lift}a44 44 0 0 1 44 -44H${420}`}
          fill="none"
          stroke={[p.a, p.b, p.c, p.accent][i]}
          strokeWidth={30}
        />
      ))}
    </>
  );
};

/** Anything else: the silhouette of the D, cropped close. */
const silhouette: Draw = (random, p) => {
  const flip = random() > 0.5;
  return (
    <g transform={flip ? "translate(400 0) scale(-1 1)" : undefined}>
      <path d="M40 -30H190a155 155 0 0 1 0 310H40Z" fill={p.a} />
      <path d="M40 40H176a85 85 0 0 1 0 170H40Z" fill={p.b} />
      <rect x={0} y={112} width={150} height={26} fill={p.accent} />
      <rect x={372} y={0} width={28} height={250} fill={p.c} />
    </g>
  );
};

const SUBJECTS: Array<{ match: RegExp; draw: Draw; palettes: Palette[] }> = [
  { match: /\b(mel|m&e|monitor|evaluat|research|survey)/i, draw: rings, palettes: [PALETTES.sage, PALETTES.forest] },
  { match: /\b(ai|artificial|machine|deep learning|digital|language model|automation)\b/i, draw: star, palettes: [PALETTES.ivory, PALETTES.deep] },
  { match: /\b(project|agile|scrum|deliver|operations)/i, draw: timeline, palettes: [PALETTES.eucalyptus, PALETTES.ivory] },
  { match: /\b(financ|business|account|econom|entrepreneur|market)/i, draw: steps, palettes: [PALETTES.deep, PALETTES.sage] },
  { match: /\b(data|analy|python|sql|power ?bi|excel|statist|dashboard|visuali)/i, draw: columns, palettes: [PALETTES.forest, PALETTES.eucalyptus, PALETTES.ivory] },
];

export function CourseCover({ title, category, className }: { title: string; category?: string | null; className?: string }) {
  const cover = useMemo(() => {
    const random = seedFrom(title || "DATA+");
    const subject = SUBJECTS.find((entry) => category && entry.match.test(category)) || SUBJECTS.find((entry) => entry.match.test(title));
    const palettes = subject?.palettes || [PALETTES.forest, PALETTES.sage];
    const palette = palettes[Math.floor(random() * palettes.length)];
    return { ground: palette.ground, art: (subject?.draw || silhouette)(random, palette) };
  }, [title, category]);
  return (
    <svg viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice" className={cn("block h-full w-full", className)} aria-hidden style={{ background: cover.ground }}>
      {cover.art}
    </svg>
  );
}
