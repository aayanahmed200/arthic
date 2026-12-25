import type { V24Diff, V24Exam, V24Seed } from "./v24-core.js";
import { seed } from "./v24-core.js";
import { curatedAgreementPool } from "./v24-english-agreement.js";
import { curatedExtraGrammarPool } from "./v24-english-extra.js";
import { curatedReadingPool } from "./v24-english-reading.js";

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
  return curatedReadingPool();
}

/* -------------------------------------------------------------------- Grammar */

const REGULAR_VERBS: Array<[base: string, past: string, objects: string[]]> = [
  ["complete", "completed", ["report", "project", "assignment"]],
  ["submit", "submitted", ["report", "assignment", "application"]],
  ["finish", "finished", ["report", "project", "assignment"]],
  ["review", "reviewed", ["report", "proposal", "application"]],
  ["prepare", "prepared", ["report", "proposal", "presentation"]],
  ["deliver", "delivered", ["parcel", "presentation", "order"]],
  ["discuss", "discussed", ["proposal", "report", "plan"]],
  ["repair", "repaired", ["device", "machine", "computer"]],
  ["design", "designed", ["poster", "website", "survey"]],
  ["test", "tested", ["device", "sample", "system"]],
  ["present", "presented", ["report", "proposal", "plan"]],
  ["collect", "collected", ["sample", "form", "parcel"]],
  ["confirm", "confirmed", ["booking", "order", "plan"]],
  ["update", "updated", ["record", "report", "schedule"]],
  ["check", "checked", ["form", "report", "record"]],
  ["publish", "published", ["report", "article", "survey"]],
  ["solve", "solved", ["equation", "problem", "puzzle"]],
];
const MONTHS = ["January", "March", "June", "September", "December"];

export function grammarPool(): RawItem[] {
  const items: RawItem[] = [];
  const buckets: RawItem[][] = [];

  // Hand-written subject-verb agreement and mixed grammar items.
  buckets.push(curatedAgreementPool());
  buckets.push(curatedExtraGrammarPool());

  // Future perfect
  const tenses: RawItem[] = [];
  const subjects = [
    "Ayesha", "Bilal", "our team", "the research group", "the office staff", "the students",
    "the newly hired staff", "the design team", "the field workers", "the volunteers",
    "the lab assistant", "the project manager", "the writing team", "the student council",
    "the IT department", "the review panel", "the workshop supervisor",
  ];
  const tenseFrames: Array<(month: string, noun: string, subject: string) => string> = [
    (month, noun, subject) => "By next " + month + ", " + subject + " ___ the " + noun + ".",
    (month, noun, subject) => "Before next " + month + " ends, " + subject + " ___ the " + noun + ".",
    (month, noun, subject) => "By the end of next " + month + ", " + subject + " ___ the " + noun + ".",
    (month, noun, subject) => "By the time next " + month + " arrives, " + subject + " ___ the " + noun + ".",
  ];
  let tenseIndex = 0;
  let verbIndex = 0;
  for (const [base, past, objects] of REGULAR_VERBS) {
    const subject = subjects[verbIndex % subjects.length];
    verbIndex += 1;
    for (const month of MONTHS) {
      for (const noun of objects) {
        const frame = tenseFrames[tenseIndex % tenseFrames.length];
        tenseIndex += 1;
        tenses.push({
          topic: "Verb tense",
          difficulty: "STANDARD",
          prompt: "“" + frame(month, noun, subject) + "”",
          correct: "will have " + past,
          wrong: ["will " + base, "has " + past, "was " + past],
          explanation: "The sentence sets a future deadline, so the future perfect “will have " + past + "” is correct.",
          takeaway: "Use future perfect for an action finished before a future deadline.",
        });
      }
    }
  }
  buckets.push(tenses);

  // Third conditional
  const conditionals: RawItem[] = [];
  const conditionalFrames: Array<(noun: string, subject: string) => string> = [
    (noun, subject) => "If " + subject + " ___ the " + noun + " earlier, the delay would have been avoided.",
    (noun, subject) => "If " + subject + " ___ the " + noun + " on time, the office would have been ready sooner.",
    (noun, subject) => "The manager would have accepted the " + noun + " if " + subject + " ___ it before Friday.",
    (noun, subject) => "If " + subject + " ___ the " + noun + " in time, the event would have gone ahead.",
  ];
  let conditionalIndex = 0;
  verbIndex = 0;
  for (const [base, past, objects] of REGULAR_VERBS) {
    const subject = subjects[verbIndex % subjects.length];
    verbIndex += 1;
    for (const noun of objects) {
      const frame = conditionalFrames[conditionalIndex % conditionalFrames.length];
      conditionalIndex += 1;
      conditionals.push({
        topic: "Conditional structures",
        difficulty: "STANDARD",
        prompt: "“" + frame(noun, subject) + "”",
        correct: "had " + past,
        wrong: ["would " + base, "has " + past, "was " + past],
        explanation: "The sentence describes an unreal past condition. Since the result clause uses “would have”, the if-clause needs the past perfect “had " + past + "”.",
        takeaway: "Match a third-conditional result with past perfect in the if-clause.",
      });
    }
  }
  buckets.push(conditionals);

  // Prepositions: fixed phrases in natural sentences.
  const prepositions: RawItem[] = [];
  const prepSets: Array<[word: string, correct: string, wrong: [string, string, string], sentences: string[]]> = [
    ["interested", "in", ["on", "at", "with"], [
      "The student is interested ___ the new robotics course.",
      "Several parents were interested ___ the after-school club.",
      "My cousin is interested ___ learning Japanese.",
      "The team is interested ___ working with local schools.",
      "She is interested ___ the history of art.",
      "The company is interested ___ opening a branch here.",
    ]],
    ["good", "at", ["in", "on", "for"], [
      "Mina is good ___ solving number puzzles.",
      "Our team is good ___ planning short projects.",
      "He is good ___ explaining difficult ideas.",
      "The new teacher is good ___ keeping students focused.",
      "She is good ___ drawing maps.",
      "They are good ___ working under pressure.",
    ]],
    ["afraid", "of", ["from", "with", "at"], [
      "The little boy is afraid ___ the dark.",
      "Many students are afraid ___ making mistakes.",
      "She is afraid ___ dogs.",
      "The team is afraid ___ missing the deadline.",
      "He is afraid ___ speaking in public.",
      "The puppy is afraid ___ loud noises.",
    ]],
    ["capable", "of", ["to", "for", "in"], [
      "The team is capable ___ finishing the task on time.",
      "She is capable ___ leading the group.",
      "The old machine is capable ___ printing 100 pages a minute.",
      "The students are capable ___ better work.",
      "He is capable ___ fixing the fault alone.",
      "Our office is capable ___ handling more cases.",
    ]],
    ["responsible", "for", ["of", "to", "with"], [
      "The manager is responsible ___ the weekly report.",
      "Each monitor is responsible ___ one group.",
      "The team is responsible ___ checking the final figures.",
      "She is responsible ___ training new staff.",
      "The office is responsible ___ issuing the cards.",
      "Who is responsible ___ booking the room?",
    ]],
    ["similar", "to", ["with", "for", "from"], [
      "This design is similar ___ the first one.",
      "Her answer is similar ___ mine.",
      "The new rules are similar ___ the old ones.",
      "This fruit tastes similar ___ a pear.",
      "His writing style is similar ___ his sister's.",
      "The second plan is similar ___ the first plan.",
    ]],
    ["different", "from", ["to", "than", "with"], [
      "Her answer is different ___ mine.",
      "This plan is different ___ the first one.",
      "The two systems are different ___ each other.",
      "Life in a village is different ___ life in a city.",
      "His second book is different ___ his first.",
      "The new rule is different ___ the old rule.",
    ]],
    ["ready", "for", ["to", "with", "at"], [
      "The players are ready ___ the final match.",
      "Dinner is ready ___ the guests.",
      "She is ready ___ the interview.",
      "The report is ready ___ review.",
      "We are ready ___ the next step.",
      "The team is ready ___ the challenge.",
    ]],
    ["famous", "for", ["of", "with", "by"], [
      "The city is famous ___ its old gardens.",
      "This town is famous ___ its handmade carpets.",
      "The writer is famous ___ her short stories.",
      "The restaurant is famous ___ its fresh bread.",
      "The country is famous ___ its mountain roads.",
      "He is famous ___ his work on climate.",
    ]],
    ["worried", "about", ["of", "for", "with"], [
      "The parents are worried ___ the exam results.",
      "She is worried ___ missing the bus.",
      "The team is worried ___ the short deadline.",
      "He is worried ___ his sick friend.",
      "Many people are worried ___ rising prices.",
      "The teacher is worried ___ the low attendance.",
    ]],
    ["satisfied", "with", ["of", "for", "about"], [
      "The customer is satisfied ___ the service.",
      "The teacher was satisfied ___ our progress.",
      "The manager is satisfied ___ the final report.",
      "Are you satisfied ___ your new room?",
      "The team is satisfied ___ the test results.",
      "She was satisfied ___ the quick reply.",
    ]],
    ["aware", "of", ["to", "with", "for"], [
      "The staff are aware ___ the new rule.",
      "She is aware ___ the risk.",
      "The students are aware ___ the change in date.",
      "He was not aware ___ the mistake.",
      "The driver is aware ___ the road closure.",
      "We are aware ___ the problem.",
    ]],
    ["proud", "of", ["for", "with", "in"], [
      "The teacher is proud ___ her students.",
      "The team is proud ___ its clean record.",
      "He is proud ___ his new shop.",
      "She was proud ___ finishing the race.",
      "The school is proud ___ its science lab.",
      "They are proud ___ their local team.",
    ]],
    ["keen", "on", ["for", "at", "in"], [
      "He is keen ___ joining the debate team.",
      "She is keen ___ learning to swim.",
      "The students are keen ___ the trip.",
      "Our club is keen ___ new members.",
      "He is keen ___ playing cricket.",
      "She is keen ___ the idea of a study group.",
    ]],
    ["suitable", "for", ["to", "with", "in"], [
      "This book is suitable ___ young readers.",
      "The room is suitable ___ a small class.",
      "This film is suitable ___ children.",
      "The job is suitable ___ a careful worker.",
      "These shoes are suitable ___ long walks.",
      "The plan is suitable ___ our small budget.",
    ]],
    ["familiar", "with", ["of", "to", "for"], [
      "She is familiar ___ the software.",
      "The staff are familiar ___ the new system.",
      "He is familiar ___ the old rules.",
      "Are you familiar ___ this map?",
      "The students are familiar ___ the poem.",
      "The engineer is familiar ___ this machine.",
    ]],
    ["serious", "about", ["of", "for", "on"], [
      "He is serious ___ learning French.",
      "She is serious ___ her studies.",
      "They are serious ___ the new project.",
      "The team is serious ___ winning the cup.",
      "She is serious ___ changing her career.",
      "He is serious ___ the offer.",
    ]],
    ["open", "to", ["for", "at", "with"], [
      "The committee is open ___ new ideas.",
      "She is open ___ a change of plan.",
      "The manager is open ___ your suggestions.",
      "The team is open ___ working with others.",
      "He is open ___ a fair deal.",
      "The school is open ___ new ways of teaching.",
    ]],
    ["useful", "for", ["to", "with", "at"], [
      "This guide is useful ___ new members.",
      "A timer is useful ___ daily revision.",
      "This card is useful ___ opening doors.",
      "The notes are useful ___ exam practice.",
      "Maps are useful ___ long trips.",
      "The new app is useful ___ tracking tasks.",
    ]],
    ["close", "to", ["with", "for", "from"], [
      "The library is close ___ the station.",
      "Our house is close ___ the park.",
      "The shop is close ___ the school.",
      "The new clinic stands close ___ the bus stop.",
      "She sat close ___ the window.",
      "The two sisters are close ___ each other.",
    ]],
  ];
  for (const [word, correctPrep, wrongPreps, sentences] of prepSets) {
    for (const sentence of sentences) {
      prepositions.push({
        topic: "Prepositions",
        difficulty: "EASY",
        prompt: "“" + sentence + "”",
        correct: correctPrep,
        wrong: [wrongPreps[0], wrongPreps[1], wrongPreps[2]],
        explanation: "The standard phrase is “" + word + " " + correctPrep + "”. Other prepositions do not fit this phrase.",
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
    links.push({
      topic: "Logical connectors",
      difficulty: "EASY",
      prompt: "“" + sentence + "”",
      correct,
      wrong: [wrong[0], wrong[1], wrong[2]],
      explanation: "The two clauses need the link “" + correct + "”. " + reason + " The other connectors do not fit this relationship.",
      takeaway: "Check whether two clauses agree, contrast or show a cause-and-effect link.",
    });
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
