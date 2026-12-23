import type { RawItem } from "./v24-english.js";

function mergeBuckets(buckets: RawItem[][]): RawItem[] {
  const out: RawItem[] = [];
  let index = 0;
  let added = true;
  while (added) {
    added = false;
    for (const bucket of buckets) {
      const item = bucket[index];
      if (!item) continue;
      added = true;
      out.push(item);
    }
    index += 1;
  }
  return out;
}

function bucket(): RawItem[] {
  return [];
}

function push(b: RawItem[], item: RawItem): void {
  b.push(item);
}

const NAMES = ["Ali", "Bilal", "Sara", "Hina", "Omar", "Zara", "Ayesha", "Usman"];

function ordinal(n: number): string {
  const rem = n % 100;
  if (rem >= 11 && rem <= 13) return n + "th";
  if (n % 10 === 1) return n + "st";
  if (n % 10 === 2) return n + "nd";
  if (n % 10 === 3) return n + "rd";
  return n + "th";
}

function fourNames(start: number): [string, string, string, string] {
  return [
    NAMES[start % NAMES.length],
    NAMES[(start + 1) % NAMES.length],
    NAMES[(start + 2) % NAMES.length],
    NAMES[(start + 3) % NAMES.length],
  ];
}

export function logicPool(): RawItem[] {
  const series = bucket();
  for (let start = 2; start <= 30; start += 1) {
    for (let step = 2; step <= 20; step += 1) {
      const s = [start, start + step, start + 2 * step, start + 3 * step];
      const next = start + 4 * step;
      push(series, {
        topic: "Number series", difficulty: "EASY",
        prompt: "What is the next number in the series " + s[0] + ", " + s[1] + ", " + s[2] + ", " + s[3] + "?",
        correct: String(next),
        wrong: [String(next + 1), String(next - 1), String(next + step)],
        explanation: "Each term rises by " + step + ". So the next term is " + s[3] + " + " + step + " = " + next + ".",
        takeaway: "Check the difference between consecutive terms.",
      });
    }
  }
  for (let start = 1; start <= 6; start += 1) {
    for (const r of [2, 3, 4]) {
      const s = [start, start * r, start * r * r, start * r * r * r];
      const next = start * Math.pow(r, 4);
      push(series, {
        topic: "Number series", difficulty: "STANDARD",
        prompt: "Find the next term: " + s.join(", ") + ".",
        correct: String(next),
        wrong: [String(next + r), String(next * 2), String(next - start)],
        explanation: "Each term is multiplied by " + r + ". So the next term is " + s[3] + " x " + r + " = " + next + ".",
        takeaway: "When differences are not constant, check for a constant ratio.",
      });
    }
  }
  for (let n = 2; n <= 15; n += 1) {
    push(series, {
      topic: "Number series", difficulty: "STANDARD",
      prompt: "What is the next number after " + (n * n) + ", " + ((n + 1) * (n + 1)) + ", " + ((n + 2) * (n + 2)) + "?",
      correct: String((n + 3) * (n + 3)),
      wrong: [String((n + 3) * (n + 2)), String((n * n) + 3), String((n + 3) * (n + 3) + 2)],
      explanation: "The numbers are squares of consecutive integers: " + n + "², " + (n + 1) + "², " + (n + 2) + "². The next is " + (n + 3) + "² = " + ((n + 3) * (n + 3)) + ".",
      takeaway: "Recognise square number patterns before calculating differences.",
    });
  }

  const positions = bucket();
  for (let total = 20; total <= 60; total += 4) {
    for (let pos = 3; pos <= 15; pos += 2) {
      if (pos > total) continue;
      const fromRight = total - pos + 1;
      push(positions, {
        topic: "Position and ranking", difficulty: "EASY",
        prompt: "In a row of " + total + " students, " + NAMES[(pos + total) % NAMES.length] + " is " + pos + "th from the left end. What is the position from the right end?",
        correct: (fromRight) + "th",
        wrong: [(fromRight + 1) + "th", (fromRight - 1) + "th", (fromRight + 2) + "th"],
        explanation: "Position from the right = total - position from left + 1 = " + total + " - " + pos + " + 1 = " + fromRight + ".",
        takeaway: "Use total - left position + 1 to find the position from the right.",
      });
    }
  }

  const order = bucket();
  // Race times: 30 unique data sets, asking for first, last or second place.
  for (let i = 0; i < 30; i += 1) {
    const names = fourNames(i * 3);
    const t = 50 + i;
    const times = [t + 2, t, t + 3, t + 1];
    const ranked = [1, 3, 0, 2];
    const target = i % 3;
    const pick = target === 0 ? ranked[0] : target === 1 ? ranked[3] : ranked[1];
    const ask = target === 0 ? "Who finished first?" : target === 1 ? "Who finished last?" : "Who finished second?";
    const correct = names[pick];
    const wrong = names.filter((name) => name !== correct) as [string, string, string];
    push(order, {
      topic: "Ordering", difficulty: "EASY",
      prompt: "In a race, the times were: " + names[0] + " " + times[0] + " s, " + names[1] + " " + times[1] + " s, " + names[2] + " " + times[2] + " s and " + names[3] + " " + times[3] + " s. " + ask,
      correct,
      wrong,
      explanation: "The order from first to last is " + ranked.map((k) => names[k] + " (" + times[k] + " s)").join(", ") + ". So " + correct + " has the requested place.",
      takeaway: "A lower time means a higher place in a race.",
    });
  }
  // Quiz scores: 30 unique data sets, asking for highest, lowest or second highest.
  for (let i = 0; i < 30; i += 1) {
    const names = fourNames(i * 3 + 1);
    const base = 60 + i;
    const scores = [base + 6, base + 2, base + 8, base + 4];
    const ranked = [2, 0, 3, 1];
    const target = i % 3;
    const pick = target === 0 ? ranked[0] : target === 1 ? ranked[3] : ranked[1];
    const ask = target === 0 ? "Who scored the highest?" : target === 1 ? "Who scored the lowest?" : "Who scored the second highest?";
    const correct = names[pick];
    const wrong = names.filter((name) => name !== correct) as [string, string, string];
    push(order, {
      topic: "Ordering", difficulty: "EASY",
      prompt: "In a quiz, the scores were: " + names[0] + " " + scores[0] + ", " + names[1] + " " + scores[1] + ", " + names[2] + " " + scores[2] + " and " + names[3] + " " + scores[3] + ". " + ask,
      correct,
      wrong,
      explanation: "The order from highest to lowest is " + ranked.map((k) => names[k] + " (" + scores[k] + ")").join(", ") + ". So " + correct + " has the requested place.",
      takeaway: "Sort the scores from highest to lowest before you read the place.",
    });
  }
  // Savings amounts: 30 unique data sets, asking for most, least or second most.
  for (let i = 0; i < 30; i += 1) {
    const names = fourNames(i * 3 + 2);
    const base = 1000 + i * 100;
    const amounts = [base + 600, base + 200, base + 900, base + 400];
    const ranked = [2, 0, 3, 1];
    const target = i % 3;
    const pick = target === 0 ? ranked[0] : target === 1 ? ranked[3] : ranked[1];
    const ask = target === 0 ? "Who saved the most?" : target === 1 ? "Who saved the least?" : "Who saved the second most?";
    const correct = names[pick];
    const wrong = names.filter((name) => name !== correct) as [string, string, string];
    push(order, {
      topic: "Ordering", difficulty: "EASY",
      prompt: "In a savings challenge, the amounts were: " + names[0] + " Rs " + amounts[0] + ", " + names[1] + " Rs " + amounts[1] + ", " + names[2] + " Rs " + amounts[2] + " and " + names[3] + " Rs " + amounts[3] + ". " + ask,
      correct,
      wrong,
      explanation: "The order from most to least saved is " + ranked.map((k) => names[k] + " (Rs " + amounts[k] + ")").join(", ") + ". So " + correct + " has the requested place.",
      takeaway: "Compare each amount before you pick the place asked in the question.",
    });
  }
  const triples: Array<[string, string, string]> = [];
  for (let a = 0; a < NAMES.length; a += 1) {
    for (let b = 0; b < NAMES.length; b += 1) {
      if (b === a) continue;
      for (let c = 0; c < NAMES.length; c += 1) {
        if (c === a || c === b) continue;
        triples.push([NAMES[a], NAMES[b], NAMES[c]]);
      }
    }
  }
  // Age comparison chains: oldest, youngest and middle person.
  for (let i = 0; i < 30; i += 1) {
    const [a, b, c] = triples[i];
    const mode = i % 4;
    const clues = mode === 2
      ? a + " is younger than " + b + ". " + b + " is younger than " + c + "."
      : a + " is older than " + b + ". " + b + " is older than " + c + ".";
    const ask = mode === 0 ? "Who is the oldest?" : mode === 1 ? "Who is the youngest?" : mode === 2 ? "Who is the oldest?" : "Who is in the middle?";
    const correct = mode === 0 ? a : mode === 1 ? c : mode === 2 ? c : b;
    const chain = mode === 2 ? c + ", " + b + ", " + a : a + ", " + b + ", " + c;
    const others = [a, b, c].filter((name) => name !== correct);
    const wrong: [string, string, string] = [others[0], others[1], "Cannot be decided"];
    push(order, {
      topic: "Ordering", difficulty: "STANDARD",
      prompt: clues + " " + ask,
      correct,
      wrong,
      explanation: "The older-to-younger order is " + chain + ". So " + correct + " is " + (mode === 3 ? "in the middle" : "the " + (mode === 1 ? "youngest" : "oldest")) + ".",
      takeaway: "Put the comparisons in one chain from oldest to youngest.",
    });
  }
  // Row positions: 30 unique rows with a shift to the right.
  for (let i = 0; i < 30; i += 1) {
    const names = fourNames(i * 3 + 1);
    const total = 24 + i;
    const pos = 5 + (i % 9);
    const shift = 2 + (i % 5);
    const answer = pos + shift;
    push(order, {
      topic: "Ordering", difficulty: "EASY",
      prompt: "In a row of " + total + " students, " + names[0] + " is " + ordinal(pos) + " from the left. " + names[1] + " stands " + shift + " places to the right of " + names[0] + ". What is " + names[1] + "'s position from the left?",
      correct: ordinal(answer),
      wrong: [ordinal(answer + 1), ordinal(answer - 1), ordinal(pos)],
      explanation: "Move " + shift + " places to the right from position " + pos + ": " + pos + " + " + shift + " = " + answer + ". So " + names[1] + " is " + ordinal(answer) + " from the left.",
      takeaway: "Moving right increases the left-to-right position.",
    });
  }
  // Two-clue deductions: 30 unique combinations that share one person.
  for (let i = 0; i < 30; i += 1) {
    const [a, b, c] = triples[30 + i];
    const mode = i % 3;
    let prompt: string;
    let correct: string;
    let wrong: [string, string, string];
    let explanation: string;
    if (mode === 0) {
      prompt = a + " is older than " + b + ". " + c + " is younger than " + b + ". Which statement must be true?";
      correct = a + " is older than " + c + ".";
      wrong = [c + " is older than " + a + ".", b + " is older than " + a + ".", c + " is older than " + b + "."];
      explanation = a + " is older than " + b + ", and " + c + " is younger than " + b + ". So " + a + " must be older than " + c + ".";
    } else if (mode === 1) {
      prompt = a + " scored higher than " + b + ". " + c + " scored lower than " + b + ". Which statement must be true?";
      correct = a + " scored higher than " + c + ".";
      wrong = [c + " scored higher than " + a + ".", b + " scored higher than " + a + ".", c + " scored higher than " + b + "."];
      explanation = a + " scored higher than " + b + ", and " + c + " scored lower than " + b + ". So " + a + " must have scored higher than " + c + ".";
    } else {
      prompt = a + " arrived before " + b + ". " + c + " arrived after " + b + ". Which statement must be true?";
      correct = a + " arrived before " + c + ".";
      wrong = [c + " arrived before " + a + ".", b + " arrived before " + a + ".", c + " arrived before " + b + "."];
      explanation = a + " arrived before " + b + ", and " + c + " arrived after " + b + ". So " + a + " must have arrived before " + c + ".";
    }
    push(order, {
      topic: "Ordering", difficulty: "STANDARD",
      prompt, correct, wrong, explanation,
      takeaway: "Link the two clues through the person they share.",
    });
  }

  const syllogism = bucket();
  const classes = ["engineers", "doctors", "teachers", "lawyers", "artists", "farmers", "pilots"];
  for (let i = 0; i < classes.length; i += 1) {
    for (let j = 0; j < classes.length; j += 1) {
      if (i === j) continue;
      for (let k = 0; k < classes.length; k += 1) {
        if (k === i || k === j) continue;
        if (syllogism.length >= 150) break;
        const A = classes[i][0].toUpperCase() + classes[i].slice(1);
        const B = classes[j];
        const C = classes[k];
        push(syllogism, {
          topic: "Syllogisms", difficulty: "STANDARD",
          prompt: "All " + classes[i] + " are " + B + ". All " + B + " are " + C + ". Which conclusion must be true?",
          correct: "All " + classes[i] + " are " + C + ".",
          wrong: ["All " + C + " are " + classes[i] + ".", "Some " + classes[i] + " are not " + C + ".", "No " + classes[i] + " are " + C + "."],
          explanation: "Every " + classes[i] + " belongs to " + B + ", and every " + B + " belongs to " + C + ". So every " + classes[i] + " also belongs to " + C + ".",
          takeaway: "Chain two universal statements in the same direction.",
        });
        void A;
      }
    }
  }
  for (const [a, b, c] of [["engineers", "doctors", "surgeons"], ["teachers", "artists", "singers"], ["lawyers", "writers", "editors"], ["farmers", "traders", "drivers"]]) {
    push(syllogism, {
      topic: "Syllogisms", difficulty: "STANDARD",
      prompt: "No " + a + " are " + b + ". All " + c + " are " + a + ". Which conclusion follows?",
      correct: "No " + c + " are " + b + ".",
      wrong: ["All " + b + " are " + c + ".", "Some " + c + " are " + b + ".", "All " + a + " are " + c + "."],
      explanation: "Every " + c + " belongs to " + a + ", and no " + a + " belongs to " + b + ". So no " + c + " can belong to " + b + ".",
      takeaway: "Trace the class overlap before choosing a conclusion.",
    });
  }

  const sets = bucket();
  for (const a of [12, 15, 18, 20, 24, 25, 30, 35, 40]) {
    for (const b of [10, 12, 14, 16, 20, 22, 25, 28]) {
      for (const both of [2, 4, 5, 6, 8, 10]) {
        if (both >= a || both >= b) continue;
        if (sets.length >= 120) break;
        const union = a + b - both;
        push(sets, {
          topic: "Set counting", difficulty: "STANDARD",
          prompt: "Among a group of students, " + a + " play cricket, " + b + " play hockey and " + both + " play both games. How many students play at least one game?",
          correct: String(union),
          wrong: [String(a + b), String(union + both + 1), String(Math.abs(a - b) || 1)],
          explanation: "Add both groups and subtract the overlap once: " + a + " + " + b + " - " + both + " = " + union + ".",
          takeaway: "Subtract the overlap once when counting the union of two groups.",
        });
      }
    }
  }

  const directions = bucket();
  for (const d1 of [3, 4, 5, 6, 8, 10]) {
    for (const d2 of [2, 4, 5, 6, 8]) {
      for (const d3 of [1, 2, 3, 4]) {
        if (directions.length >= 90) break;
        push(directions, {
          topic: "Direction and distance", difficulty: "STANDARD",
          prompt: "A person walks " + d1 + " km north, then " + d2 + " km east, then " + d3 + " km south. How far east is the person from the starting point?",
          correct: d2 + " km",
          wrong: [(d1 + d2) + " km", (d1 + d2 + d3) + " km", (d1 + d2 + d3 + 1) + " km"],
          explanation: "Only the eastward move changes the distance east. The north and south moves change the north-south position, not the eastward position, so it is " + d2 + " km.",
          takeaway: "Track east-west and north-south movement separately.",
        });
      }
    }
  }
  for (const d1 of [3, 4, 5, 6, 8, 10]) {
    for (const d2 of [2, 4, 6, 8, 10]) {
      if (directions.length >= 130) break;
      push(directions, {
        topic: "Direction and distance", difficulty: "STANDARD",
        prompt: "A cyclist rides " + d2 + " km north and then " + d1 + " km east. What is the straight-line distance from the start?",
        correct: fmtSq(d2 * d2 + d1 * d1) + " km",
        wrong: [(d1 + d2) + " km", Math.abs(d1 - d2) + " km", fmtSq(d2 * d2 + d1 * d1 + 1) + " km"] as [string, string, string],
        explanation: "The north and east legs make a right triangle. Distance = √(" + d2 + "² + " + d1 + "²) = " + fmtSq(d2 * d2 + d1 * d1) + " km.",
        takeaway: "Use Pythagoras for two perpendicular legs.",
      });
    }
  }

  const rules = bucket();
  for (let t = 0; t < 24; t += 1) {
    const hour = 9 + Math.floor(t / 6);
    const minute = (t * 5) % 60;
    const time = String(hour).padStart(2, "0") + ":" + String(minute).padStart(2, "0");
    push(rules, {
      topic: "Conditional rules", difficulty: "EASY",
      prompt: "A school processes every form received before 5:00 pm on the same day. Form F" + t + " arrived at " + time + ". What follows from the rule?",
      correct: "Form F" + t + " is processed on the same day.",
      wrong: ["Form F" + t + " is approved.", "Form F" + t + " is rejected.", "Form F" + t + " is processed the next day."],
      explanation: "The form arrived at " + time + ", which is before 5:00 pm, so it meets the stated condition and is processed on the same day. Approval is not implied.",
      takeaway: "Apply the stated rule exactly and do not add outcomes it does not mention.",
    });
  }
  for (const [place, item] of [["library", "book"], ["office", "file"], ["store", "order"], ["clinic", "record"]]) {
    for (let n = 1; n <= 12; n += 1) {
      push(rules, {
        topic: "Conditional rules", difficulty: "STANDARD",
        prompt: "If a " + item + " is returned late to the " + place + ", a fee of Rs " + (n * 50) + " applies. " + "A student returned a " + item + " " + (n + 2) + " days late. What applies?",
        correct: "A late fee of Rs " + (n * 50) + " applies.",
        wrong: ["No fee applies.", "A fee of Rs " + (n * 50 + 50) + " applies.", "The " + item + " is not accepted."],
        explanation: "The rule sets a flat fee of Rs " + (n * 50) + " for a late " + item + ". The number of days does not change the listed fee.",
        takeaway: "Use only the fee stated in the rule.",
      });
    }
  }

  return mergeBuckets([series, positions, order, syllogism, sets, directions, rules]);
}

function fmtSq(value: number): string {
  const root = Math.sqrt(value);
  return Number.isInteger(root) ? String(root) : Number(root.toFixed(2)).toString();
}

export function analyticalPool(): RawItem[] {
  const institutions = ["A school", "A college", "A district office", "A health centre", "A company", "A university", "A town council", "A training centre", "A hospital", "A research team", "A supermarket", "A transport company"];
  const interventions = [
    "a new training programme", "a revised timetable", "a free shuttle service", "a weekly advice clinic",
    "a new online system", "a fee discount", "a new feedback form", "a shorter working week",
  ];
  const outcomes = [
    { clause: "test scores improved", effect: "a rise in test scores", measure: "scores" },
    { clause: "staff attendance rose", effect: "a rise in staff attendance", measure: "attendance" },
    { clause: "reported errors fell", effect: "a fall in reported errors", measure: "error rates" },
    { clause: "customer numbers increased", effect: "an increase in customer numbers", measure: "customer numbers" },
    { clause: "response times dropped", effect: "a drop in response times", measure: "response times" },
  ];
  const weaken = bucket();
  const testClaim = bucket();
  for (const inst of institutions) {
    for (const change of interventions) {
      for (const { clause: outcome, effect, measure } of outcomes) {
        const who = inst.toLowerCase().replace(/^a /, "the ");
        weaken.push({
          topic: "Evaluating evidence", difficulty: "CHALLENGING",
          prompt: inst + " introduced " + change + ". Soon after, " + outcome + ". Which fact most weakens the claim that " + change + " caused the change in " + measure + "?",
          correct: "Similar places that did not use " + change + " showed the same trend in " + measure + " over the same period.",
          wrong: ["The change was described in a short notice.", "Some people heard about the change by email.", "The change was announced by the head of " + who + "."],
          explanation: "If places without the change showed the same trend in " + measure + " at the same time, another shared cause may explain it. The other details do not affect whether the change caused the result.",
          takeaway: "Look for a control comparison or an alternative cause before crediting a change.",
        });
        testClaim.push({
          topic: "Research design", difficulty: "CHALLENGING",
          prompt: inst + " says " + change + " led to " + effect + ". Which evidence would best test that claim?",
          correct: "Compare " + measure + " before and after the change with similar places that did not make the change.",
          wrong: ["Ask the manager whether the change felt useful.", "Read a slogan about how modern the change is.", "Count the number of pages in the change plan."],
          explanation: "A before-and-after comparison with a similar control group tests the claim directly. Opinions and descriptions do not measure the effect.",
          takeaway: "Test a causal claim with outcome data and a fair comparison group.",
        });
        if (weaken.length >= 420) break;
      }
      if (weaken.length >= 420) break;
    }
    if (weaken.length >= 420) break;
  }
  const data = bucket();
  const pairs: Array<[string, string, string]> = [
    ["a city adds more buses", "traffic falls on that route", "The added service may have helped reduce traffic on that route."],
    ["a school adds evening tutorials", "average marks rise", "Tutorials may have helped some students score higher."],
    ["a clinic sends reminder messages", "missed appointments fall", "Reminders may have helped some patients attend."],
    ["a shop lowers prices", "weekly sales increase", "Lower prices may have led some customers to buy more."],
    ["a library opens earlier", "morning visitors rise", "Earlier hours may have made the library easier to use in the morning."],
    ["a plant adds a night shift", "output rises", "The extra shift may have increased total output."],
    ["a council plants trees", "summer street temperature drops", "The trees may have helped cool those streets."],
    ["an office adds a second server", "page load times fall", "The extra server may have reduced delays for users."],
    ["a university offers online notes", "course satisfaction rises", "Online notes may have helped some students follow the course."],
    ["a gym offers morning classes", "more members join", "Morning classes may have attracted some new members."],
    ["a farm uses drip irrigation", "water use falls", "Drip irrigation may have reduced water loss."],
    ["a bank opens a new branch", "local service visits rise", "The new branch may have made banking easier for local people."],
  ];
  for (const [change, outcome, inference] of pairs) {
    for (const frame of [
      "Which conclusion is best supported?",
      "What is the most reasonable inference?",
      "Which statement does the information support?",
      "Which claim stays within the evidence?",
    ]) {
      data.push({
        topic: "Drawing inferences", difficulty: "STANDARD",
        prompt: "After " + change + ", reports show that " + outcome + ". " + frame,
        correct: inference,
        wrong: [
          "The change definitely caused the result for every person involved.",
          "The change is the only possible explanation anywhere.",
          "The result proves that nothing else changed during that period.",
        ],
        explanation: "The data supports a cautious link in that setting: " + inference + " It does not prove the cause for everyone.",
        takeaway: "Use cautious words such as “may” for an inference drawn from one report.",
      });
    }
  }
  for (const [change, outcome] of pairs) {
    for (const frame of ["Which fact would most weaken the claim?", "Which finding would cast the most doubt on the claim?"]) {
      data.push({
        topic: "Evaluating evidence", difficulty: "CHALLENGING",
        prompt: "A manager claims that when " + change + ", " + outcome + " because of that change. " + frame,
        correct: "The same change in outcome occurred before the change and in places that did not make it.",
        wrong: ["The manager gave a short interview about the change.", "The change was easy to explain in one meeting.", "The change was supported by most of the staff."],
        explanation: "A pattern that already existed before the change, and appeared where the change was absent, weakens the claim that the change caused it.",
        takeaway: "Check whether the outcome was already changing before the intervention.",
      });
    }
  }
  return mergeBuckets([weaken, testClaim, data]);
}
