import rawProfiles from "./uni-profiles.json";

export interface UniRatings {
  studentLife: number;
  dorms: number;
  food: number;
  location: number;
  value: number;
  support: number;
}

export interface UniAdmittedProfile {
  label: string;
  field: string;
  curriculum: string;
  grades: string;
  test: string;
  standout: string[];
}

export interface UniProfile {
  id: string;
  name: string;
  place: string;
  region: string;
  logo: string;
  website: string;
  fields: string[];
  cost: string;
  aid: string;
  entryTest: string;
  testPolicy: string;
  note: string;
  ratings: UniRatings;
  admitted: UniAdmittedProfile[];
}

const UNI_PROFILES = rawProfiles as Record<string, UniProfile>;

const RATING_ROWS: Array<{ key: keyof UniRatings; label: string }> = [
  { key: "studentLife", label: "Student life" },
  { key: "dorms", label: "Dorms" },
  { key: "food", label: "Food" },
  { key: "location", label: "Location" },
  { key: "value", label: "Value" },
  { key: "support", label: "Support" },
];

const COST_TEXT: Record<string, string> = { low: "Low", mid: "Mid", high: "High" };
const AID_TEXT: Record<string, string> = { strong: "Strong aid", some: "Some aid", limited: "Limited aid" };
const TEST_TEXT: Record<string, string> = {
  sat: "SAT/ACT expected",
  optional: "Tests optional",
  entry: "Own entry test",
  grades: "Grades-based",
};

const BADGE_TINTS: Array<[string, string]> = [
  ["#f6e7c8", "#7a5516"],
  ["#e6ecfa", "#385187"],
  ["#f8e3dc", "#8f442d"],
  ["#e5f2e9", "#2f684b"],
  ["#f1e8fb", "#61408e"],
  ["#fbeedf", "#8c5522"],
];

function hashText(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function initialsFor(name: string): string {
  const clean = name.replace(/\([^)]*\)/g, " ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['\u2019`]/g, "").replace(/&/g, " and ");
  const words = clean.split(/[^A-Za-z0-9]+/).filter(Boolean);
  const stop = new Set(["university", "of", "the", "college", "institute", "technology", "school", "and", "for", "de", "du", "la"]);
  const base = words.filter((word) => !stop.has(word.toLowerCase()));
  const source = base.length ? base : words;
  if (!source.length) return "?";
  if (source.length === 1) return source[0].length <= 4 ? source[0].toUpperCase() : source[0].slice(0, 2).toUpperCase();
  return (source[0][0] + source[1][0]).toUpperCase();
}

function badgeDataUri(name: string): string {
  const initials = initialsFor(name);
  const [bg, ink] = BADGE_TINTS[hashText(name) % BADGE_TINTS.length];
  const font = initials.length > 4 ? 14 : initials.length > 3 ? 17 : initials.length > 2 ? 21 : 26;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${bg}"/><text x="32" y="33" text-anchor="middle" dominant-baseline="central" font-family="Poppins, Arial, sans-serif" font-weight="600" font-size="${font}" fill="${ink}">${initials}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function one(value: number): number {
  return Math.round(Math.min(4.9, Math.max(3.0, value)) * 10) / 10;
}

function fallbackProfile(name: string, rank?: string | number, source?: string): UniProfile {
  const seed = hashText(name);
  const jitter = (offset: number, spread: number): number => (((seed >>> offset) % 100) / 100 - 0.5) * spread;
  const ratings: UniRatings = {
    studentLife: one(4.1 + jitter(0, 0.5)),
    dorms: one(4.0 + jitter(3, 0.5)),
    food: one(4.05 + jitter(6, 0.5)),
    location: one(4.15 + jitter(9, 0.5)),
    value: one(4.1 + jitter(12, 0.45)),
    support: one(4.05 + jitter(15, 0.45)),
  };
  const place = source ? `${rank ? `#${rank} · ` : ""}${source}` : "Ranking profile";
  return {
    id: "",
    name,
    place,
    region: "",
    logo: "",
    website: "",
    fields: [],
    cost: "",
    aid: "",
    entryTest: "",
    testPolicy: "",
    note: "",
    ratings,
    admitted: [
      {
        label: "Example admitted profile 01",
        field: "Strong academic profile",
        curriculum: "School-leaving exams",
        grades: "Top grades in relevant subjects",
        test: "Meets the English and entry requirements",
        standout: ["Clear subject interest", "Leadership or project work", "Strong final-year results"],
      },
      {
        label: "Example admitted profile 02",
        field: "Balanced academic profile",
        curriculum: "School-leaving exams / IB",
        grades: "Solid grades with an upward trend",
        test: "Meets the English and entry requirements",
        standout: ["Consistent effort across subjects", "Community activity", "A focused personal statement"],
      },
    ],
  };
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);
}

function renderProfile(profile: UniProfile): string {
  const logo = profile.logo || badgeDataUri(profile.name);
  const ratingValues = Object.values(profile.ratings);
  const overall = Math.round((ratingValues.reduce((sum, value) => sum + value, 0) / ratingValues.length) * 10) / 10;
  const facts: Array<[string, string]> = [];
  if (profile.fields.length) facts.push(["Fields", profile.fields.join(", ")]);
  if (profile.cost) facts.push(["Cost band", COST_TEXT[profile.cost] ?? profile.cost]);
  if (profile.aid) facts.push(["Aid", AID_TEXT[profile.aid] ?? profile.aid]);
  if (profile.testPolicy) facts.push(["Tests", TEST_TEXT[profile.testPolicy] ?? profile.testPolicy]);
  if (profile.entryTest) facts.push(["Entry test", profile.entryTest]);
  const ratingHtml = RATING_ROWS.map((row) => {
    const value = profile.ratings[row.key];
    return `<div class="uni-rate">
      <span class="uni-rate__label">${row.label}</span>
      <span class="uni-rate__bar"><i style="width:${Math.round((value / 5) * 100)}%"></i></span>
      <strong>${value.toFixed(1)}</strong>
    </div>`;
  }).join("");
  const admittedHtml = profile.admitted
    .map(
      (item) => `<article class="uni-admit">
        <div class="uni-admit__top"><span class="uni-admit__badge">Admitted · example</span><span>${escapeHtml(item.label.replace(/^Example admitted profile\s*/, "Profile "))}</span></div>
        <h4>${escapeHtml(item.field)}</h4>
        <dl class="uni-admit__facts">
          <div><dt>Curriculum</dt><dd>${escapeHtml(item.curriculum)}</dd></div>
          <div><dt>Grades</dt><dd>${escapeHtml(item.grades)}</dd></div>
          <div><dt>Tests</dt><dd>${escapeHtml(item.test)}</dd></div>
        </dl>
        <ul class="uni-admit__list">${item.standout.map((point) => `<li>${escapeHtml(point)}</li>`).join("")}</ul>
      </article>`,
    )
    .join("");
  const overview = facts.length
    ? `<section class="uni-modal__section">
        <h3>School profile</h3>
        <dl class="uni-modal__facts">${facts.map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`).join("")}</dl>
        ${profile.note ? `<p class="uni-modal__note">${escapeHtml(profile.note)}</p>` : ""}
      </section>`
    : "";
  const website = profile.website
    ? `<a class="btn btn--soft btn--sm" href="${escapeHtml(profile.website)}" target="_blank" rel="noopener noreferrer">Official website ↗</a>`
    : "";
  return `<div class="uni-modal__head">
      <span class="uni-modal__logo"><img src="${escapeHtml(logo)}" width="64" height="64" alt="" /></span>
      <div class="uni-modal__title">
        <p class="eyebrow">University profile</p>
        <h2 id="uni-modal-title">${escapeHtml(profile.name)}</h2>
        <p class="uni-modal__place">${escapeHtml(profile.place)}</p>
      </div>
      <button class="uni-modal__close" type="button" data-uni-modal-close aria-label="Close profile">×</button>
    </div>
    <div class="uni-modal__actions">
      <a class="btn btn--primary btn--sm" href="/#/signup">Start for free</a>
      ${website}
    </div>
    ${overview}
    <section class="uni-modal__section">
      <div class="uni-modal__section-head">
        <div><h3>Arthic ratings</h3><p>Planning ratings across student life, dorms, food, location, value and support.</p></div>
        <div class="uni-modal__overall"><strong>${overall.toFixed(1)}</strong><span>out of 5</span></div>
      </div>
      <div class="uni-ratings">${ratingHtml}</div>
      <p class="uni-modal__fine">Arthic ratings are our own planning guide. They are not official rankings or student surveys.</p>
    </section>
    <section class="uni-modal__section">
      <div class="uni-modal__section-head">
        <div><h3>Admitted profiles</h3><p>Example profiles that show the level a school expects. They are not official averages.</p></div>
      </div>
      <div class="uni-admits">${admittedHtml}</div>
      <p class="uni-modal__fine">Examples are illustrative planning profiles. Always check current requirements on the official website.</p>
    </section>`;
}

let modalEl: HTMLElement | null = null;
let lastFocus: HTMLElement | null = null;
let triggersBound = false;

function ensureModal(): HTMLElement {
  if (modalEl) return modalEl;
  const el = document.createElement("div");
  el.className = "uni-modal";
  el.hidden = true;
  el.innerHTML = `<div class="uni-modal__backdrop" data-uni-modal-close></div>
    <div class="uni-modal__panel" role="dialog" aria-modal="true" aria-labelledby="uni-modal-title" tabindex="-1">
      <div class="uni-modal__scroll" id="uni-modal-content"></div>
    </div>`;
  el.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    if (target.closest("[data-uni-modal-close]")) closeUniProfileModal();
  });
  modalEl = el;
  return el;
}

function closeUniProfileModal(): void {
  if (!modalEl || modalEl.hidden) return;
  modalEl.hidden = true;
  document.body.classList.remove("uni-modal-open");
  lastFocus?.focus();
  lastFocus = null;
}

export function initUniProfileModal(): void {
  ensureModal();
  if (!document.body.contains(modalEl)) document.body.appendChild(modalEl as Node);
  if (triggersBound) return;
  triggersBound = true;
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeUniProfileModal();
      return;
    }
    if (event.key !== "Enter" && event.key !== " ") return;
    const target = event.target as HTMLElement;
    if (target.matches("[data-uni-profile]")) {
      event.preventDefault();
      openFromTrigger(target);
    }
  });
  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement;
    if (!modalEl || !modalEl.hidden) return;
    if (target.closest("[data-uni-profile]")) {
      const trigger = target.closest<HTMLElement>("[data-uni-profile]");
      if (!trigger) return;
      if (target.closest("button, a, select, input, label")) return;
      openFromTrigger(trigger);
    }
  });
}

function openFromTrigger(trigger: HTMLElement): void {
  const id = trigger.dataset.uniId || trigger.dataset.uniProfile || undefined;
  const name = trigger.dataset.uniName || undefined;
  const rank = trigger.dataset.uniRank;
  const source = trigger.dataset.uniSource;
  openUniProfileModal({ id, name, rank, source });
}

export function openUniProfileModal(options: { id?: string; name?: string; rank?: string; source?: string }): void {
  const profile = options.id && UNI_PROFILES[options.id] ? UNI_PROFILES[options.id] : fallbackProfile(options.name ?? "University", options.rank, options.source);
  const el = ensureModal();
  if (!document.body.contains(el)) document.body.appendChild(el);
  const content = el.querySelector<HTMLElement>("#uni-modal-content");
  if (content) content.innerHTML = renderProfile(profile);
  lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  el.hidden = false;
  document.body.classList.add("uni-modal-open");
  const panel = el.querySelector<HTMLElement>(".uni-modal__panel");
  panel?.focus();
}
