import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(here, "../public/logos");

// Original monogram tiles for Arthic. These are not official university marks.
const schools = [
  // Pakistan
  ["lums", "LUMS", "arch", "#1e3a5f", "#e8eff6"],
  ["nust", "NUST", "arch", "#8a4b1f", "#f7eee5"],
  ["fast", "FAST", "arch", "#0e6b5c", "#e7f4f0"],
  ["giki", "GIKI", "arch", "#1f4e79", "#e9f1f8"],
  ["iba", "IBA", "arch", "#6a1f2b", "#f7eaec"],
  ["habib", "HU", "arch", "#2c3e50", "#ecf0f4"],
  ["aku", "AKU", "arch", "#1c5d4f", "#e7f3ef"],
  ["comsats", "CUI", "arch", "#2a5d3a", "#eaf3ec"],
  ["uet", "UET", "arch", "#7a1f2b", "#f7ebed"],
  ["pu", "PU", "arch", "#5b2a6e", "#f2ebf6"],
  ["air", "AU", "arch", "#1d4e89", "#e8f1f9"],
  ["ned", "NED", "arch", "#8a5a1f", "#f8f0e6"],
  // United States
  ["mit", "MIT", "circle", "#a31f34", "#f7e9eb"],
  ["stanford", "SU", "circle", "#8c1515", "#f7e9e8"],
  ["harvard", "HU", "circle", "#a41034", "#f8e9ed"],
  ["berkeley", "UC", "circle", "#1f4e79", "#e9f1f8"],
  ["ucla", "UCLA", "circle", "#2774ae", "#eaf2fa"],
  ["nyu", "NYU", "circle", "#57068c", "#f1eaf8"],
  ["bu", "BU", "circle", "#b3141c", "#faeaea"],
  ["asu", "ASU", "circle", "#8c1d40", "#f7eaf0"],
  // United Kingdom
  ["oxford", "OX", "shield", "#1f3a5f", "#e9eff6"],
  ["cambridge", "CAM", "shield", "#3f6b7a", "#eaf2f4"],
  ["imperial", "IC", "shield", "#003e74", "#e8eff6"],
  ["ucl", "UCL", "shield", "#1d2a5c", "#ebeef8"],
  ["edinburgh", "ED", "shield", "#7a1f2b", "#f6eaec"],
  ["manchester", "MAN", "shield", "#6b2c5f", "#f4ebf2"],
  ["qmul", "QM", "shield", "#1f4e5f", "#e8f2f5"],
  // Canada
  ["toronto", "UofT", "hex", "#1f3a6e", "#eaeff8"],
  ["ubc", "UBC", "hex", "#1c4f82", "#e8f0f8"],
  ["mcgill", "MCG", "hex", "#a6192e", "#f8e9eb"],
  ["waterloo", "UW", "hex", "#1e4d3a", "#e9f3ee"],
  // Europe
  ["tudelft", "TUD", "round", "#0b6a8a", "#e7f3f8"],
  ["bocconi", "BOC", "round", "#1f2a5c", "#e9ecf7"],
  ["trinity", "TCD", "round", "#1f3a5f", "#e9eff6"],
  ["tum", "TUM", "round", "#1e5b8a", "#e8f1f8"],
  ["uva", "UvA", "round", "#b34a1f", "#f9eee7"],
];

function shape(type, color) {
  if (type === "circle") return `<circle cx="32" cy="32" r="23" fill="${color}"/><path d="M15 25c8-9 25-12 35-4" fill="none" stroke="#ffffff" stroke-opacity=".14" stroke-width="3" stroke-linecap="round"/>`;
  if (type === "shield") return `<path d="M32 7 53 14v20c0 11-9 19-21 23C20 53 11 45 11 34V14L32 7Z" fill="${color}"/><path d="M32 7 53 14v7L32 14 11 21v-7L32 7Z" fill="#ffffff" fill-opacity=".15"/>`;
  if (type === "arch") return `<path d="M11 27c0-10 9-17 21-17s21 7 21 17v17c0 5-4 9-9 9H20c-5 0-9-4-9-9V27Z" fill="${color}"/><path d="M22 15c6-4 14-4 20 0" fill="none" stroke="#ffffff" stroke-opacity=".18" stroke-width="3" stroke-linecap="round"/>`;
  if (type === "hex") return `<path d="M32 7 53 19v26L32 57 11 45V19L32 7Z" fill="${color}"/><path d="M32 7 53 19v7L32 14 11 26v-7L32 7Z" fill="#ffffff" fill-opacity=".15"/>`;
  return `<rect x="10" y="10" width="44" height="44" rx="14" fill="${color}"/><path d="M17 21c7-6 22-8 30-2" fill="none" stroke="#ffffff" stroke-opacity=".16" stroke-width="3" stroke-linecap="round"/>`;
}

await mkdir(outDir, { recursive: true });

for (const [id, initials, type, color, bg] of schools) {
  const size = initials.length >= 4 ? 14 : initials.length === 3 ? 17 : 22;
  const y = type === "shield" ? 31 : type === "arch" ? 34 : 33;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="${initials} monogram">
<rect width="64" height="64" rx="16" fill="${bg}"/>
${shape(type, color)}
<text x="32" y="${y}" text-anchor="middle" dominant-baseline="central" font-family="Georgia, 'Times New Roman', serif" font-weight="700" font-size="${size}" fill="#ffffff" letter-spacing="0">${initials}</text>
</svg>
`;
  await writeFile(resolve(outDir, `${id}.svg`), svg, "utf8");
}

console.log(`Wrote ${schools.length} logos to ${outDir}`);
