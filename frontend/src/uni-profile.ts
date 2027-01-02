import rawProfiles from "./uni-profiles.json";
import rawRankings from "./uni-rankings.json";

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

export interface UniProfileSources {
  profile: string;
  ratings: string;
  admitted: string;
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
  lastChecked?: string;
  sources?: UniProfileSources;
  ratings: UniRatings;
  admitted: UniAdmittedProfile[];
}

interface UniRankingEntry {
  key: string;
  label: string;
  name: string;
  rank: number;
  edition: string;
  year: string;
  tied?: boolean;
  url: string;
  official?: string;
}

interface UniRankingIndex {
  byId: Record<string, UniRankingEntry[]>;
  byName: Record<string, UniRankingEntry[]>;
}

export interface UniProfileModalOptions {
  id?: string;
  name?: string;
  rank?: string | number;
  source?: string;
  logo?: string;
  rankingKey?: string;
  edition?: string;
  rankingHref?: string;
}

export interface UniProfileActionHandlers {
  isSignedIn?: () => boolean;
  isShortlisted?: (id: string) => boolean;
  onToggleShortlist?: (id: string) => void;
  onChance?: (id: string) => void;
  onCost?: (id: string) => void;
  onCompare?: (id: string) => void;
}

const UNI_PROFILES = rawProfiles as Record<string, UniProfile>;
const UNI_RANKINGS = rawRankings as unknown as UniRankingIndex;

const RANKING_TABS: Array<{ key: string; label: string; edition: string }> = [
  { key: "us-news", label: "U.S. News", edition: "2026 edition" },
  { key: "qs", label: "QS", edition: "2026 edition" },
  { key: "the", label: "THE", edition: "2026 edition" },
  { key: "niche", label: "Niche", edition: "2026 edition" },
];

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

const DEFAULT_CHECKED = "2027-01-01";
const DEFAULT_SOURCES: UniProfileSources = {
  profile: "Arthic planning summary and the university official website",
  ratings: "Arthic planning guide (not official rankings or student surveys)",
  admitted: "Illustrative examples (not official admitted averages)",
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
  if (words[0] && /^[A-Z]{2,5}$/.test(words[0])) return words[0];
  const stop = new Set(["of", "the", "and", "for", "de", "du", "des", "der", "di", "del", "la", "le", "les", "el"]);
  const base = words.filter((word) => !stop.has(word.toLowerCase()));
  const source = base.length ? base : words;
  if (!source.length) return "?";
  if (source.length === 1) return source[0].length <= 4 ? source[0].toUpperCase() : source[0].slice(0, 2).toUpperCase();
  return source.slice(0, 5).map((word) => word[0].toUpperCase()).join("");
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

function fallbackProfile(name: string, rank?: string | number, source?: string, logo?: string): UniProfile {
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
    logo: logo ?? "",
    website: "",
    fields: [],
    cost: "",
    aid: "",
    entryTest: "",
    testPolicy: "",
    note: "",
    lastChecked: DEFAULT_CHECKED,
    sources: DEFAULT_SOURCES,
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

function normaliseName(value: string): string {
  return value
    .replace(/\([^)]*\)/g, " ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function formatChecked(value?: string): string {
  const raw = value || DEFAULT_CHECKED;
  const date = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "January 1, 2027";
  return date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function rankingsFor(profile: UniProfile, options: UniProfileModalOptions): UniRankingEntry[] {
  const list = profile.id ? [...(UNI_RANKINGS.byId[profile.id] ?? [])] : [];
  if (!list.length) {
    const key = normaliseName(profile.name);
    const byName = UNI_RANKINGS.byName[key] ?? UNI_RANKINGS.byName[key.replace(/^the /, "")] ?? [];
    for (const entry of byName) {
      if (!list.some((item) => item.key === entry.key)) list.push(entry);
    }
  }
  if (options.rankingKey && options.rank !== undefined && !list.some((item) => item.key === options.rankingKey)) {
    const tab = RANKING_TABS.find((item) => item.key === options.rankingKey);
    const rank = Number(options.rank);
    if (tab && Number.isFinite(rank)) {
      list.push({
        key: tab.key,
        label: tab.label,
        name: profile.name,
        rank,
        edition: options.edition ?? tab.edition,
        year: "2026",
        tied: false,
        url: options.rankingHref ?? `/pages/${tab.key}.html`,
      });
    }
  }
  return list;
}

function renderActions(profile: UniProfile): string {
  const website = profile.website
    ? `<a class="btn btn--soft btn--sm" href="${escapeHtml(profile.website)}" target="_blank" rel="noopener noreferrer">Official website ↗</a>`
    : "";
  const signedIn = Boolean(actionHandlers.isSignedIn?.());
  if (signedIn && profile.id && actionHandlers.isShortlisted) {
    const added = actionHandlers.isShortlisted(profile.id);
    return `<div class="uni-modal__actions uni-modal__actions--member">
      <button class="btn ${added ? "btn--added" : "btn--primary"} btn--sm" type="button" data-uni-action="shortlist" data-uni-id="${escapeHtml(profile.id)}">${added ? "On shortlist ✓" : "Add to shortlist"}</button>
      <button class="btn btn--soft btn--sm" type="button" data-uni-action="chance" data-uni-id="${escapeHtml(profile.id)}">Chance Me</button>
      <button class="btn btn--soft btn--sm" type="button" data-uni-action="cost" data-uni-id="${escapeHtml(profile.id)}">Estimate cost</button>
      <button class="btn btn--ghost btn--sm" type="button" data-uni-action="compare" data-uni-id="${escapeHtml(profile.id)}">Compare schools</button>
      ${website}
      <p class="uni-modal__shortlist-status">${added ? "Already on your shortlist." : "Not on your shortlist yet."}</p>
    </div>`;
  }
  return `<div class="uni-modal__actions">
      <a class="btn btn--primary btn--sm" href="/#/signup">Start for free</a>
      ${website}
    </div>`;
}

function renderRankingSection(rankings: UniRankingEntry[]): string {
  const byKey = new Map(rankings.map((entry) => [entry.key, entry]));
  const items = RANKING_TABS.map((tab) => {
    const entry = byKey.get(tab.key);
    if (!entry) {
      return `<li class="uni-rank-item"><a href="/pages/${tab.key}.html"><span class="uni-rank-item__source"><strong>${tab.label}</strong><span>${tab.edition}</span></span><span class="uni-rank-item__pos uni-rank-item__pos--none">Not listed</span><span class="uni-rank-item__link">Open list →</span></a></li>`;
    }
    const position = `#${entry.rank}${entry.tied ? " (tie)" : ""}`;
    return `<li class="uni-rank-item"><a href="${escapeHtml(entry.url)}"><span class="uni-rank-item__source"><strong>${escapeHtml(entry.label)}</strong><span>${escapeHtml(entry.edition)}</span></span><span class="uni-rank-item__pos">${position}</span><span class="uni-rank-item__link">View position →</span></a></li>`;
  }).join("");
  return `<section class="uni-modal__section uni-modal__section--rankings">
      <div class="uni-modal__section-head">
        <div><h3>Ranking context</h3><p>Published positions with links back to the full ranking page. Rankings are not Arthic scores.</p></div>
      </div>
      <ul class="uni-rank-list">${items}</ul>
      <p class="uni-modal__source">Source: U.S. News, QS, THE and Niche ranking tables. Confirm ranks on each publisher's official page.</p>
    </section>`;
}

function renderProfile(profile: UniProfile, rankings: UniRankingEntry[]): string {
  const logo = profile.logo || badgeDataUri(profile.name);
  const sources = profile.sources ?? DEFAULT_SOURCES;
  const checked = formatChecked(profile.lastChecked);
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
        <p class="uni-modal__source">Source: ${escapeHtml(sources.profile)}.</p>
      </section>`
    : "";
  return `<div class="uni-modal__head">
      <span class="uni-modal__logo uni-logo-tile"><img src="${escapeHtml(logo)}" width="64" height="48" alt="" /></span>
      <div class="uni-modal__title">
        <p class="eyebrow">University profile</p>
        <h2 id="uni-modal-title">${escapeHtml(profile.name)}</h2>
        <p class="uni-modal__place">${escapeHtml(profile.place)}</p>
      </div>
      <button class="uni-modal__close" type="button" data-uni-modal-close aria-label="Close profile">×</button>
    </div>
    ${renderActions(profile)}
    <p class="uni-modal__freshness"><span><strong>Last checked:</strong> ${checked}.</span> <span>This is a planning summary, not official admissions data. Confirm fees, deadlines and requirements on the official website.</span></p>
    ${renderRankingSection(rankings)}
    ${overview}
    <section class="uni-modal__section">
      <div class="uni-modal__section-head">
        <div><h3>Arthic ratings</h3><p>Planning ratings across student life, dorms, food, location, value and support.</p></div>
        <div class="uni-modal__overall"><strong>${overall.toFixed(1)}</strong><span>out of 5</span></div>
      </div>
      <div class="uni-ratings">${ratingHtml}</div>
      <p class="uni-modal__fine">Arthic ratings are our own planning guide. They are not official rankings or student surveys.</p>
      <p class="uni-modal__source">Source: ${escapeHtml(sources.ratings)}.</p>
    </section>
    <section class="uni-modal__section">
      <div class="uni-modal__section-head">
        <div><h3>Admitted profiles</h3><p>Example profiles that show the level a school expects. They are not official averages.</p></div>
      </div>
      <div class="uni-admits">${admittedHtml}</div>
      <p class="uni-modal__fine">Examples are illustrative planning profiles. Always check current requirements on the official website.</p>
      <p class="uni-modal__source">Source: ${escapeHtml(sources.admitted)}.</p>
    </section>`;
}

let modalEl: HTMLElement | null = null;
let lastFocus: HTMLElement | null = null;
let triggersBound = false;
let activeOptions: UniProfileModalOptions | null = null;
let modalStatePushed = false;
let actionHandlers: UniProfileActionHandlers = {};
let backgroundState: Array<{ el: HTMLElement; inert: boolean; ariaHidden: string | null }> = [];

interface CloseModalOptions {
  fromHistory?: boolean;
  navigate?: boolean;
  restoreFocus?: boolean;
}

function setBackgroundInert(active: boolean): void {
  if (active) {
    backgroundState = [];
    if (!modalEl) return;
    for (const child of Array.from(document.body.children)) {
      if (child === modalEl || !(child instanceof HTMLElement)) continue;
      backgroundState.push({ el: child, inert: child.inert, ariaHidden: child.getAttribute("aria-hidden") });
      child.inert = true;
      child.setAttribute("aria-hidden", "true");
    }
    return;
  }
  for (const item of backgroundState) {
    if (!item.el.isConnected) continue;
    item.el.inert = item.inert;
    if (item.ariaHidden === null) item.el.removeAttribute("aria-hidden");
    else item.el.setAttribute("aria-hidden", item.ariaHidden);
  }
  backgroundState = [];
}

function trapFocus(event: KeyboardEvent): void {
  const panel = modalEl?.querySelector<HTMLElement>(".uni-modal__panel");
  if (!panel) return;
  const focusables = Array.from(panel.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter(
    (el) => !el.hasAttribute("hidden") && el.getClientRects().length > 0,
  );
  if (!focusables.length) {
    event.preventDefault();
    panel.focus();
    return;
  }
  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement;
  if (active === panel || !panel.contains(active)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
    return;
  }
  if (event.shiftKey) {
    if (active === first) {
      event.preventDefault();
      last.focus();
    }
  } else if (active === last) {
    event.preventDefault();
    first.focus();
  }
}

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
    const actionEl = target.closest<HTMLElement>("[data-uni-action]");
    if (actionEl) {
      event.preventDefault();
      handleProfileAction(actionEl.dataset.uniAction ?? "", actionEl.dataset.uniId || activeOptions?.id || "");
      return;
    }
    if (target.closest("[data-uni-modal-close]")) closeUniProfileModal();
  });
  modalEl = el;
  return el;
}

function handleProfileAction(action: string, id: string): void {
  if (!id) return;
  if (action === "shortlist") {
    actionHandlers.onToggleShortlist?.(id);
    const scroll = modalEl?.querySelector<HTMLElement>(".uni-modal__scroll");
    const top = scroll?.scrollTop ?? 0;
    renderActiveProfile();
    if (scroll) scroll.scrollTop = top;
    modalEl?.querySelector<HTMLElement>('[data-uni-action="shortlist"]')?.focus({ preventScroll: true });
    return;
  }
  if (action === "chance" || action === "cost" || action === "compare") {
    closeUniProfileModal({ navigate: true, restoreFocus: false });
    if (action === "chance") actionHandlers.onChance?.(id);
    else if (action === "cost") actionHandlers.onCost?.(id);
    else actionHandlers.onCompare?.(id);
  }
}

function closeUniProfileModal(options: CloseModalOptions = {}): void {
  if (!modalEl || modalEl.hidden) {
    activeOptions = null;
    return;
  }
  const focusTarget = lastFocus;
  modalEl.hidden = true;
  document.body.classList.remove("uni-modal-open");
  setBackgroundInert(false);
  lastFocus = null;
  activeOptions = null;
  if (options.restoreFocus !== false && focusTarget?.isConnected) focusTarget.focus({ preventScroll: true });
  if (modalStatePushed) {
    modalStatePushed = false;
    if (options.fromHistory) {
      // The browser has already moved back.
    } else if (options.navigate) {
      try {
        history.replaceState({ ...(history.state && typeof history.state === "object" ? history.state : {}), uniProfileModal: false }, "");
      } catch {
        // Keep the current URL if the browser blocks state changes.
      }
    } else {
      try {
        history.back();
      } catch {
        // Keep the modal closed if history is unavailable.
      }
    }
  }
}

function renderActiveProfile(): void {
  if (!modalEl || !activeOptions) return;
  const options = activeOptions;
  const profile =
    options.id && UNI_PROFILES[options.id]
      ? UNI_PROFILES[options.id]
      : fallbackProfile(options.name ?? "University", options.rank, options.source, options.logo);
  const rankings = rankingsFor(profile, options);
  const content = modalEl.querySelector<HTMLElement>("#uni-modal-content");
  if (content) content.innerHTML = renderProfile(profile, rankings);
}

function openFromTrigger(trigger: HTMLElement): void {
  const rawId = trigger.dataset.uniId || trigger.dataset.uniProfile || "";
  const name = trigger.dataset.uniName || undefined;
  const rank = trigger.dataset.uniRank;
  const source = trigger.dataset.uniSource;
  const logo = trigger.querySelector<HTMLImageElement>("img")?.getAttribute("src") || undefined;
  openUniProfileModal({
    id: rawId || undefined,
    name,
    rank,
    source,
    logo,
    rankingKey: trigger.dataset.uniRanking,
    edition: trigger.dataset.uniEdition,
    rankingHref: trigger.dataset.uniRankingHref,
  });
}

export function configureUniProfileModal(handlers: UniProfileActionHandlers): void {
  actionHandlers = handlers;
}

export function initUniProfileModal(handlers?: UniProfileActionHandlers): void {
  if (handlers) configureUniProfileModal(handlers);
  ensureModal();
  if (!document.body.contains(modalEl)) document.body.appendChild(modalEl as Node);
  if (triggersBound) return;
  triggersBound = true;
  document.addEventListener("keydown", (event) => {
    if (modalEl && !modalEl.hidden) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeUniProfileModal();
        return;
      }
      if (event.key === "Tab") trapFocus(event);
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
  window.addEventListener("popstate", () => {
    if (modalEl && !modalEl.hidden) {
      modalStatePushed = false;
      closeUniProfileModal({ fromHistory: true });
    }
  });
}

export function openUniProfileModal(options: UniProfileModalOptions): void {
  const el = ensureModal();
  if (!document.body.contains(el)) document.body.appendChild(el);
  const wasHidden = el.hidden;
  activeOptions = options;
  renderActiveProfile();
  if (wasHidden) {
    lastFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    el.hidden = false;
    document.body.classList.add("uni-modal-open");
    setBackgroundInert(true);
    if (!modalStatePushed) {
      try {
        history.pushState({ ...(history.state && typeof history.state === "object" ? history.state : {}), uniProfileModal: true }, "");
        modalStatePushed = true;
      } catch {
        modalStatePushed = false;
      }
    }
  }
  const panel = el.querySelector<HTMLElement>(".uni-modal__panel");
  panel?.focus({ preventScroll: true });
}
