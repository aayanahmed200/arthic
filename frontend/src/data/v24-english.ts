import type { V24Diff, V24Exam, V24Seed } from "./v24-core.js";
import { seed } from "./v24-core.js";

export interface RawItem {
  topic: string;
  difficulty: V24Diff;
  prompt: string;
  correct: string;
  wrong: [string, string, string];
  explanation: string;
  takeaway: string;
}

export function takePool(
  exam: V24Exam,
  subject: string,
  pool: RawItem[],
  start: number,
  count: number,
): V24Seed[] {
  const slice = pool.slice(start, start + count);
  if (slice.length < count) throw new Error("v24 " + exam + " " + subject + " english pool short: " + slice.length + "/" + count);
  return slice.map((item) =>
    seed(exam, subject, item.topic, item.difficulty, item.prompt, item.correct, item.wrong, item.explanation, item.takeaway));
}

/* ----------------------------------------------------------------- Vocabulary */

const WORDS: Array<[string, string]> = [
  ["abundant", "existing in large amounts"],
  ["accurate", "correct and free from mistakes"],
  ["adapt", "change to fit new conditions"],
  ["adequate", "enough for the purpose"],
  ["adverse", "unfavourable or harmful"],
  ["advocate", "publicly support an idea"],
  ["ambitious", "having a strong desire to achieve something"],
  ["analyse", "examine something in detail"],
  ["ancient", "belonging to the distant past"],
  ["annual", "happening once every year"],
  ["apparent", "clearly visible or easy to understand"],
  ["approach", "a way of dealing with a task"],
  ["appropriate", "suitable for the situation"],
  ["approximate", "close to the real value but not exact"],
  ["arbitrary", "based on personal choice rather than reason"],
  ["authentic", "genuine and true to its origin"],
  ["beneficial", "producing a good result"],
  ["brief", "short in time or length"],
  ["candid", "honest and direct"],
  ["capacity", "the maximum amount that can be held"],
  ["cautious", "careful to avoid danger or mistakes"],
  ["chronic", "lasting for a long time"],
  ["clarify", "make something easier to understand"],
  ["coherent", "clear and logically connected"],
  ["collaborate", "work together with others"],
  ["compensate", "make up for a loss or problem"],
  ["complex", "having many connected parts"],
  ["comprehensive", "covering all or nearly all details"],
  ["conceal", "hide something from view"],
  ["concise", "brief but clear"],
  ["condemn", "express strong disapproval of something"],
  ["confirm", "show that something is true"],
  ["conscious", "aware of what is happening"],
  ["consequence", "a result of an action or event"],
  ["considerable", "large in size or amount"],
  ["consistent", "keeping the same pattern or standard"],
  ["constant", "staying the same over time"],
  ["contradict", "say the opposite of what was said before"],
  ["convenient", "easy to use and saving trouble"],
  ["crucial", "extremely important"],
  ["curious", "eager to learn or know"],
  ["decline", "become smaller or weaker"],
  ["deduce", "reach a conclusion from evidence"],
  ["deliberate", "done on purpose"],
  ["demonstrate", "show clearly how something works"],
  ["dependable", "able to be trusted to do what is needed"],
  ["deteriorate", "become worse in quality"],
  ["diminish", "become smaller or less important"],
  ["distinct", "clearly different or separate"],
  ["diverse", "showing a wide range of differences"],
  ["dominant", "having the most influence or control"],
  ["durable", "able to last for a long time"],
  ["efficient", "working well without wasting resources"],
  ["elaborate", "add more detail to something"],
  ["eliminate", "remove something completely"],
  ["emerge", "appear or become known"],
  ["emphasise", "give special importance to something"],
  ["enable", "make something possible"],
  ["enhance", "improve the quality or value of something"],
  ["enormous", "very large in size or amount"],
  ["essential", "completely necessary"],
  ["evaluate", "judge the value or quality of something"],
  ["evident", "easy to see or understand"],
  ["exceed", "go beyond a limit"],
  ["exclusive", "not shared with others"],
  ["explain", "make an idea clear by giving details"],
  ["extensive", "covering a large area or range"],
  ["facilitate", "make an action easier"],
  ["feasible", "possible to do in practice"],
  ["flexible", "able to change to fit the situation"],
  ["fluctuate", "rise and fall irregularly"],
  ["fragile", "easily broken or damaged"],
  ["frequent", "happening often"],
  ["fundamental", "forming the basic and most important part"],
  ["generate", "produce or create something"],
  ["gradual", "happening slowly in small steps"],
  ["hesitate", "pause before acting because of doubt"],
  ["hostile", "unfriendly and opposed to someone"],
  ["identify", "recognise or name something correctly"],
  ["illustrate", "explain by using an example or picture"],
  ["imminent", "about to happen very soon"],
  ["implement", "put a plan into action"],
  ["imply", "suggest something without saying it directly"],
  ["inevitable", "certain to happen and impossible to avoid"],
  ["infer", "reach a conclusion from available information"],
  ["inhibit", "stop or slow down a process"],
  ["initial", "happening at the beginning"],
  ["innovative", "introducing a new idea or method"],
  ["insufficient", "not enough for what is needed"],
  ["intense", "very strong in degree"],
  ["interpret", "explain the meaning of information"],
  ["isolate", "separate someone or something from others"],
  ["justify", "show that a decision or claim is reasonable"],
  ["legitimate", "allowed by law or reasonable"],
  ["lucid", "clear and easy to understand"],
  ["maintain", "keep something in good condition"],
  ["mandatory", "required by a rule or law"],
  ["meticulous", "showing great care over detail"],
  ["mitigate", "make a problem less severe"],
  ["moderate", "average in size or amount, not extreme"],
  ["negligible", "so small that it is not worth considering"],
  ["obsolete", "no longer used because something newer exists"],
  ["obvious", "easy to notice or understand"],
  ["optimistic", "expecting good things to happen"],
  ["persistent", "continuing firmly despite difficulty"],
  ["plausible", "seeming reasonable or likely to be true"],
  ["practical", "useful and sensible in real situations"],
  ["precise", "exact and accurate in detail"],
  ["predict", "say what will happen in the future"],
  ["predominant", "more common or noticeable than others"],
  ["preliminary", "coming before the main part"],
  ["preserve", "keep something safe from harm or change"],
  ["primary", "first in importance or order"],
  ["prominent", "important and easily noticed"],
  ["proportion", "a part or share of a whole"],
  ["reluctant", "unwilling to do something"],
  ["reliable", "able to be trusted to work well"],
  ["relevant", "closely connected to the matter being discussed"],
  ["reluctance", "unwillingness to do something"],
  ["resilient", "able to recover quickly after difficulty"],
  ["restrict", "limit the size or amount of something"],
  ["retain", "keep or continue to hold something"],
  ["reveal", "make known something that was hidden"],
  ["rigorous", "very careful and thorough"],
  ["scarce", "not enough to meet demand"],
  ["significant", "large or important enough to notice"],
  ["simultaneous", "happening at the same time"],
  ["sophisticated", "advanced and complex in design"],
  ["sparse", "thinly spread or small in amount"],
  ["stable", "not likely to change or fail"],
  ["substantial", "large in amount or importance"],
  ["subtle", "not obvious and requiring careful attention"],
  ["suitable", "right for a particular purpose"],
  ["sustain", "keep something going over time"],
  ["temporary", "lasting for only a short time"],
  ["tenacious", "holding firmly to a goal despite difficulty"],
  ["thorough", "complete and careful in every detail"],
  ["transparent", "clear and easy to see through or understand"],
  ["uncertain", "not sure or not known"],
  ["underestimate", "judge something to be smaller than it really is"],
  ["unanimous", "agreed by everyone in a group"],
  ["unavoidable", "impossible to prevent"],
  ["underlying", "forming the basic cause or foundation"],
  ["utilise", "make practical use of something"],
  ["valid", "based on sound reasoning or fact"],
  ["versatile", "able to do many different things"],
  ["vital", "absolutely necessary for life or success"],
  ["vulnerable", "easily harmed or affected"],
];

const vocabFrames = [
  (w: string) => "What does the word “" + w + "” mean?",
  (w: string) => "Choose the closest meaning of “" + w + "”.",
  (w: string) => "The word “" + w + "” most nearly means:",
  (w: string) => "Select the best meaning for the word “" + w + "”.",
  (w: string) => "Which definition matches the word “" + w + "”?",
  (w: string) => "In a dictionary, “" + w + "” is best defined as:",
  (w: string) => "Give the meaning of the word “" + w + "”.",
];

const CLOSE_WORD_GROUPS: string[][] = [
  ["evident", "obvious", "apparent", "lucid", "transparent"],
  ["brief", "concise"],
  ["thorough", "rigorous", "meticulous"],
  ["essential", "vital", "crucial", "fundamental"],
  ["reliable", "dependable"],
  ["accurate", "precise"],
  ["scarce", "insufficient"],
  ["decline", "diminish", "deteriorate"],
  ["complex", "sophisticated"],
  ["chronic", "durable", "stable"],
  ["preliminary", "initial"],
  ["facilitate", "enable"],
  ["compensate", "mitigate"],
  ["sustain", "maintain", "preserve", "retain"],
];

function wordsAreClose(a: string, b: string): boolean {
  return CLOSE_WORD_GROUPS.some((group) => group.includes(a) && group.includes(b));
}

export function vocabPool(): RawItem[] {
  const items: RawItem[] = [];
  for (let f = 0; f < vocabFrames.length; f += 1) {
    for (let i = 0; i < WORDS.length; i += 1) {
      const [word, meaning] = WORDS[i];
      const wrong: string[] = [];
      const taken = new Set([meaning]);
      // Skip candidate meanings that are too close to the word or to each other.
      for (const offset of [13, 29, 47, 7, 19, 37, 53, 59, 67, 73, 83, 97]) {
        const [otherWord, otherMeaning] = WORDS[(i + offset) % WORDS.length];
        if (taken.has(otherMeaning) || wordsAreClose(word, otherWord)) continue;
        taken.add(otherMeaning);
        wrong.push(otherMeaning);
        if (wrong.length === 3) break;
      }
      if (wrong.length < 3) continue;
      items.push({
        topic: "Vocabulary in context",
        difficulty: "EASY",
        prompt: vocabFrames[f](word),
        correct: meaning,
        wrong: [wrong[0], wrong[1], wrong[2]],
        explanation: "“" + word[0].toUpperCase() + word.slice(1) + "” means " + meaning + ". The other choices describe different ideas.",
        takeaway: "Learn each word with a short meaning you can recall quickly.",
      });
    }
  }
  return items;
}

/* ----------------------------------------------------------------- Analogies */

const PAIRS: Array<[string, string]> = [
  ["concise", "brief"], ["abundant", "plentiful"], ["candid", "honest"], ["meticulous", "careful"],
  ["resilient", "tough"], ["obsolete", "outdated"], ["lucid", "clear"], ["tenacious", "persistent"],
  ["scarce", "rare"], ["rigorous", "thorough"], ["feasible", "workable"], ["evident", "obvious"],
  ["imminent", "near"], ["versatile", "adaptable"], ["diverse", "varied"], ["fragile", "delicate"],
  ["reluctant", "unwilling"], ["substantial", "considerable"], ["subtle", "slight"], ["vital", "essential"],
  ["hostile", "unfriendly"], ["gradual", "slow"], ["correct", "accurate"], ["expand", "enlarge"],
  ["diminish", "decrease"], ["initiate", "begin"], ["conceal", "hide"], ["reveal", "disclose"],
  ["maintain", "preserve"], ["eliminate", "remove"], ["generate", "produce"], ["evaluate", "assess"],
  ["inhibit", "restrain"], ["justify", "defend"], ["predict", "forecast"], ["adapt", "adjust"],
  ["utilise", "use"], ["clarify", "explain"], ["retain", "keep"], ["sustain", "support"],
];

export function analogyPool(): RawItem[] {
  const items: RawItem[] = [];
  const allWords = PAIRS.flat();
  for (let i = 0; i < PAIRS.length; i += 1) {
    for (let j = 0; j < PAIRS.length; j += 1) {
      if (i === j) continue;
      const [a1, a2] = PAIRS[i];
      const [b1, b2] = PAIRS[j];
      const wrong: [string, string, string] = [
        allWords[(j * 3 + 5) % allWords.length],
        allWords[(j * 3 + 11) % allWords.length],
        allWords[(j * 3 + 17) % allWords.length],
      ];
      if (new Set([b2, ...wrong]).size < 4) continue;
      items.push({
        topic: "Analogies",
        difficulty: "STANDARD",
        prompt: "Choose the word that completes the relationship: “" + a1 + " : " + a2 + " :: " + b1 + " : ___”.",
        correct: b2,
        wrong,
        explanation: "“" + a1 + "” and “" + a2 + "” are close in meaning. “" + b1 + "” has the same relationship with “" + b2 + "”.",
        takeaway: "Name the relationship in the first pair, then apply the same link to the second.",
      });
      if (items.length >= 420) return items;
    }
  }
  return items;
}

/* --------------------------------------------------------- Reading and inference */

export function readingPool(): RawItem[] {
  const places = ["A town library", "A university clinic", "A district school", "A transport office", "A community centre"];
  const changes = [
    "adds evening opening hours",
    "introduces a free shuttle service",
    "starts a weekly study workshop",
    "opens an extra advice desk",
  ];
  const outcomes = [
    ["visitor numbers rise", "The change may have made the service easier to use."],
    ["reported waiting times fall", "The change may have reduced delays for some users."],
    ["feedback scores improve", "The change may have improved the experience for some users."],
    ["complaints about access drop", "The change may have made access easier for some people."],
  ];
  const items: RawItem[] = [];
  for (let p = 0; p < places.length; p += 1) {
    for (let c = 0; c < changes.length; c += 1) {
      for (let o = 0; o < outcomes.length; o += 1) {
        const outcome = outcomes[o][0];
        const support = outcomes[o][1];
        items.push({
          topic: "Reading inference",
          difficulty: "STANDARD",
          prompt: places[p] + " " + changes[c] + ". Four weeks later, records show that " + outcome + ". Which conclusion is best supported?",
          correct: support,
          wrong: [
            "The change definitely caused every other service to fail.",
            "Every person who used the service was fully satisfied.",
            "The change is the only possible explanation in the whole district.",
          ],
          explanation: "The record shows " + outcome + " after the change. That supports a limited, cautious conclusion, not a claim about every person or every cause.",
          takeaway: "Choose the conclusion that stays within the evidence given.",
        });
      }
    }
  }
  return items;
}

/* -------------------------------------------------------------------- Grammar */

const PLURAL_NOUNS = [
  "reports", "letters", "applications", "proposals", "invoices", "parcels", "students", "teachers",
  "books", "folders", "schedules", "notices", "requests", "payments", "records", "samples",
  "devices", "tickets", "forms", "plans", "projects", "surveys", "results", "claims",
  "answers", "messages", "chapters", "charts", "essays", "posters", "diagrams", "summaries",
];
const PLACE_PHRASES = [
  "", "on the main desk", "in the office", "from the first group", "sent last week",
  "listed in the guide", "shared with the class", "on the noticeboard", "in the archive",
  "from the senior team", "for the new term", "in the folder",
];
const REGULAR_VERBS: Array<[base: string, past: string]> = [
  ["complete", "completed"], ["submit", "submitted"], ["finish", "finished"], ["review", "reviewed"],
  ["prepare", "prepared"], ["deliver", "delivered"], ["discuss", "discussed"], ["repair", "repaired"],
  ["design", "designed"], ["test", "tested"], ["present", "presented"], ["collect", "collected"],
  ["arrange", "arranged"], ["confirm", "confirmed"], ["update", "updated"], ["check", "checked"],
  ["publish", "published"], ["solve", "solved"],
];
const MONTHS = ["January", "March", "June", "September", "December"];
const OBJECTS = ["report", "project", "survey", "assignment", "review", "schedule"];

export function grammarPool(): RawItem[] {
  const items: RawItem[] = [];
  const buckets: RawItem[][] = [];

  // Subject-verb agreement
  const agreement: RawItem[] = [];
  const frames: Array<{ make: (n: string, p: string) => string; correct: string; wrong: [string, string, string]; explain: string; rule: string }> = [
    {
      make: (n, p) => "Each of the " + n + (p ? " " + p : "") + " ___ ready for review.",
      correct: "is",
      wrong: ["are", "were", "have been"],
      explain: "The subject is “each”, which is singular, so the present verb “is” agrees with it.",
      rule: "Words such as each and every take a singular verb.",
    },
    {
      make: (n, p) => "Each of the " + n + (p ? " " + p : "") + " ___ verified before submission.",
      correct: "was",
      wrong: ["were", "are", "have"],
      explain: "“Each” is singular, so the past passive form “was verified” is correct.",
      rule: "Keep the verb singular after “each of the …”.",
    },
    {
      make: (n, p) => "Every one of the " + n + (p ? " " + p : "") + " ___ a separate label.",
      correct: "has",
      wrong: ["have", "are", "were"],
      explain: "“Every one” is singular and takes “has”, not “have”.",
      rule: "“Every one of …” is singular even before a plural noun.",
    },
    {
      make: (n, p) => "One of the " + n + (p ? " " + p : "") + " ___ missing from the file.",
      correct: "is",
      wrong: ["are", "were", "have"],
      explain: "The subject is “one”, which is singular; the plural noun after “of” does not change it.",
      rule: "In “one of the + plural noun”, the verb agrees with “one”.",
    },
  ];
  for (const n of PLURAL_NOUNS.slice(0, 16)) {
    for (const p of PLACE_PHRASES) {
      for (const frame of frames) {
        agreement.push({
          topic: "Subject–verb agreement",
          difficulty: "EASY",
          prompt: "Choose the correct verb: “" + frame.make(n, p) + "”",
          correct: frame.correct,
          wrong: frame.wrong,
          explanation: frame.explain,
          takeaway: frame.rule,
        });
      }
    }
  }
  buckets.push(agreement);

  // Future perfect and third conditional
  const tenses: RawItem[] = [];
  for (const [base, past] of REGULAR_VERBS) {
    for (const month of MONTHS) {
      for (const noun of OBJECTS.slice(0, 3)) {
        tenses.push({
          topic: "Verb tense",
          difficulty: "STANDARD",
          prompt: "Choose the correct form of “" + base + "”: “By next " + month + ", she ___ the " + noun + ".”",
          correct: "will have " + past,
          wrong: ["will " + base, "has " + past, "was " + past],
          explanation: "“By next " + month + "” names a deadline in the future, so the future perfect “will have " + past + "” is correct.",
          takeaway: "Use future perfect for an action finished before a future deadline.",
        });
      }
    }
  }
  buckets.push(tenses);
  const conditionals: RawItem[] = [];
  for (const [base, past] of REGULAR_VERBS) {
    for (const noun of OBJECTS) {
      conditionals.push({
        topic: "Conditional structures",
        difficulty: "STANDARD",
        prompt: "Use the past perfect of “" + base + "”: “If she ___ the " + noun + " earlier, she would have avoided the delay.”",
        correct: "had " + past,
        wrong: ["would " + base, "has " + past, "was " + past],
        explanation: "The result clause uses “would have avoided”, so the if-clause needs the past perfect “had " + past + "”. This is a third conditional.",
        takeaway: "Match a third-conditional result with past perfect in the if-clause.",
      });
    }
  }
  buckets.push(conditionals);

  // Prepositions and connectors
  const prepositions: RawItem[] = [];
  const preps: Array<[string, string, string[]]> = [
    ["interested", "in", ["on", "at", "with"]],
    ["good", "at", ["in", "on", "for"]],
    ["afraid", "of", ["from", "with", "at"]],
    ["capable", "of", ["to", "for", "in"]],
    ["responsible", "for", ["of", "to", "with"]],
    ["similar", "to", ["with", "for", "from"]],
    ["different", "from", ["to", "than", "with"]],
    ["ready", "for", ["to", "with", "at"]],
    ["famous", "for", ["of", "with", "by"]],
    ["worried", "about", ["of", "for", "with"]],
    ["satisfied", "with", ["of", "for", "about"]],
    ["aware", "of", ["to", "with", "for"]],
    ["proud", "of", ["for", "with", "in"]],
    ["keen", "on", ["for", "at", "in"]],
    ["suitable", "for", ["to", "with", "in"]],
    ["familiar", "with", ["of", "to", "for"]],
    ["serious", "about", ["of", "for", "on"]],
    ["open", "to", ["for", "at", "with"]],
    ["useful", "for", ["to", "with", "at"]],
    ["close", "to", ["with", "for", "from"]],
  ];
  const subjects = ["the student", "the committee", "the researcher", "the team", "the manager", "the applicant"];
  for (const [word, correctPrep, wrongPreps] of preps) {
    for (const subject of subjects) {
      prepositions.push({
        topic: "Prepositions",
        difficulty: "EASY",
        prompt: "Choose the correct preposition: “" + subject[0].toUpperCase() + subject.slice(1) + " is " + word + " ___ the new plan.”",
        correct: correctPrep,
        wrong: [wrongPreps[0], wrongPreps[1], wrongPreps[2]],
        explanation: "The standard phrase is “" + word + " " + correctPrep + "”. Other prepositions do not fit this collocation.",
        takeaway: "Learn common adjective phrases with their fixed preposition.",
      });
    }
  }
  buckets.push(prepositions);
  const connectors: Array<[string, string, string[], string]> = [
    ["The road was flooded; ___, the bus took a longer route.", "as a result", ["in contrast", "for instance", "similarly"], "The flooded road causes the longer route, so the link shows a result."],
    ["The proposal was rejected; ___, the team revised it.", "however", ["therefore", "for example", "meanwhile"], "Rejecting the proposal contrasts with revising it, so the link shows contrast."],
    ["The room was small; ___, it was bright and clean.", "nevertheless", ["because", "so", "for instance"], "The second clause contrasts with the first, so the link shows contrast."],
    ["The lecture was long; ___, several students took notes.", "meanwhile", ["however", "therefore", "for example"], "The note-taking happened during the long lecture, so the link shows time."],
    ["Students must bring a card; ___, they cannot enter the hall.", "otherwise", ["moreover", "similarly", "for instance"], "The card is a condition for entry, so the link shows what happens without it."],
    ["The test was easy; ___, most students finished early.", "consequently", ["however", "instead", "besides"], "Finishing early is a result of the easy test, so the link shows a result."],
    ["The first plan was costly; ___, the second was cheaper.", "in contrast", ["as a result", "for example", "therefore"], "The two plans are compared as opposites, so the link shows contrast."],
    ["He worked late; ___, he missed the last bus.", "as a result", ["however", "for instance", "similarly"], "Missing the bus is a result of working late, so the link shows a result."],
    ["The library opens early; ___, it closes at six.", "in addition", ["however", "because", "otherwise"], "The closing time adds a second fact, so the link adds information."],
    ["The sample was small; ___, the results are only a guide.", "therefore", ["for example", "similarly", "meanwhile"], "The small sample is the reason for the caution, so the link shows a result."],
  ];
  const links: RawItem[] = [];
  for (const [sentence, correct, wrong, reason] of connectors) {
    for (let v = 0; v < 6; v += 1) {
      const prefix = ["", "Read the sentence carefully: ", "Select the best connector: ", "Choose the correct link: ", "Pick the best word: ", "Complete the sentence: "][v];
      links.push({
        topic: "Logical connectors",
        difficulty: "EASY",
        prompt: prefix + "“" + sentence + "”",
        correct,
        wrong: [wrong[0], wrong[1], wrong[2]],
        explanation: "The two clauses need the link “" + correct + "”. " + reason + " The other connectors do not fit this relationship.",
        takeaway: "Check whether two clauses agree, contrast or show a cause-and-effect link.",
      });
    }
  }
  buckets.push(links);

  // Mix topics so every exam sees a spread instead of one long topic block.
  let index = 0;
  let added = true;
  while (added) {
    added = false;
    for (const bucket of buckets) {
      const item = bucket[index];
      if (!item) continue;
      added = true;
      items.push(item);
    }
    index += 1;
  }
  return items;
}
