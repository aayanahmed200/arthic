import { buildGroups, fmt, numeric, type TopicGroup, type V24Exam, type V24Seed } from "./v24-core.js";

type Item = [string, string, [string, string, string], string, string];
type Group = TopicGroup;

function add(group: Group, item: Item): void {
  group.items.push(item);
}

const contexts: Record<V24Exam, string[]> = {
  LCAT: ["A college library", "A student society", "A campus bookshop", "A hostel kitchen"],
  NET: ["A science workshop", "A university lab", "A student council", "A transport service"],
  CSS: ["A district office", "A public department", "A household budget", "A regional market"],
  MDCAT: ["A health centre", "A medical store", "A clinic kitchen", "A college dispensary"],
};

function percentGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Percentages", difficulty: "EASY", items: [] };
  const totals = [200, 400, 500, 600, 800, 1000, 1200, 1500, 2000, 2400, 2500, 3000, 3600, 4000, 5000];
  const rates = [5, 10, 12, 15, 20, 25, 30, 35, 40, 45, 50, 60, 75];
  const verbs: Record<V24Exam, string> = {
    LCAT: "How many",
    NET: "What number is",
    CSS: "Find the amount that is",
    MDCAT: "What is",
  };
  for (let c = 0; c < contexts[exam].length; c += 1) {
    for (let t = 0; t < totals.length; t += 1) {
      for (let r = 0; r < rates.length; r += 1) {
        const total = totals[t];
        const rate = rates[r];
        const value = (total * rate) / 100;
        if (!Number.isInteger(value)) continue;
        const noun = exam === "CSS" ? "units" : "members";
        const prompt = contexts[exam][c] + " has " + fmt(total) + " " + noun + ". " + verbs[exam] + " " +
          rate + "% of " + fmt(total) + "?";
        if (exam === "CSS") {
          add(group, [prompt, fmt(value), numeric(value, Math.max(1, total / 25), "", 0).wrong,
            fmt(total) + " x " + rate + "/100 = " + fmt(value) + ". Divide by 100 after multiplying by the rate.",
            "To find a percentage of an amount, multiply by the rate and divide by 100."]);
        } else {
          add(group, [prompt, fmt(value), numeric(value, Math.max(1, total / 20), "", 0).wrong,
            fmt(total) + " x " + rate + "/100 = " + fmt(value) + ". Multiply the total by the decimal form of " + rate + "%.",
            "Turn the percentage into a decimal, then multiply by the whole."]);
        }
        if (group.items.length > 420) return group;
      }
    }
  }
  return group;
}

function equationGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Linear equations", difficulty: "EASY", items: [] };
  const wraps: Record<V24Exam, string> = {
    LCAT: "If {a}x + {b} = {c}, what is x?",
    NET: "Solve {a}x + {b} = {c} for x.",
    CSS: "What is the value of x in {a}x + {b} = {c}?",
    MDCAT: "Find x when {a}x + {b} = {c}.",
  };
  for (let x = 2; x <= 12; x += 1) {
    for (let a = 2; a <= 9; a += 1) {
      for (let b = 1; b <= 24; b += 1) {
        const c = a * x + b;
        const prompt = wraps[exam].replace("{a}", String(a)).replace("{b}", String(b)).replace("{c}", String(c));
        add(group, [prompt, String(x), numeric(x, 1, "", 0).wrong,
          "Subtract " + b + " from both sides to get " + a + "x = " + (c - b) + ". Divide by " + a + " to get x = " + x + ".",
          "Use inverse operations on both sides to isolate x."]);
        if (group.items.length >= 220) return group;
      }
    }
  }
  return group;
}

function ratioGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Ratios", difficulty: "STANDARD", items: [] };
  const wraps: Record<V24Exam, string> = {
    LCAT: "A fund of Rs {total} is shared in the ratio {a} : {b}. How much is the larger share?",
    NET: "A grant of Rs {total} is divided between two labs in the ratio {a} : {b}. What is the larger share?",
    CSS: "Rs {total} is allocated to two offices in the ratio {a} : {b}. Find the larger allocation.",
    MDCAT: "A budget of Rs {total} is split between two wards in the ratio {a} : {b}. What is the larger share?",
  };
  for (let a = 2; a <= 7; a += 1) {
    for (let b = a + 1; b <= 9; b += 1) {
      const sum = a + b;
      for (let k = 5; k <= 90; k += 1) {
        if (k % sum !== 0) continue;
        const total = k * 10;
        const larger = (total / sum) * b;
        const prompt = wraps[exam].replace("{total}", fmt(total)).replace("{a}", String(a)).replace("{b}", String(b));
        const ratioWrong = numeric(larger, total / sum, "", 0).wrong.map((v) => "Rs " + v) as [string, string, string];
        add(group, [prompt, "Rs " + fmt(larger), ratioWrong,
          "Add the ratio parts: " + a + " + " + b + " = " + sum + ". One part is " + fmt(total) + " / " + sum +
            " = " + fmt(total / sum) + ". The larger share is " + b + " x " + fmt(total / sum) + " = Rs " + fmt(larger) + ".",
          "Add the ratio parts first, find one part, then multiply."]);
        if (group.items.length >= 180) return group;
      }
    }
  }
  return group;
}

function averageGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Averages", difficulty: "STANDARD", items: [] };
  const wraps: Record<V24Exam, string> = {
    LCAT: "The mean of {n} test scores is {mean}. {k} scores are {list}. What is the remaining score?",
    NET: "A data set of {n} readings has mean {mean}. The first {k} readings are {list}. Find the last reading.",
    CSS: "The average of {n} monthly values is {mean}. {k} values are {list}. What is the missing value?",
    MDCAT: "The average of {n} observations is {mean}. {k} observations are {list}. What is the last observation?",
  };
  for (let n = 5; n <= 9; n += 1) {
    for (let mean = 12; mean <= 48; mean += 3) {
      const total = n * mean;
      for (let k = n - 1; k >= 2; k -= 1) {
        const known: number[] = [];
        const base = mean - 6;
        let sum = 0;
        for (let i = 0; i < k; i += 1) {
          const value = base + i * 3 + (n % 2);
          known.push(value);
          sum += value;
        }
        const missing = total - sum;
        if (missing <= 0 || missing > 120) continue;
        const prompt = wraps[exam].replace("{n}", String(n)).replace("{mean}", String(mean))
          .replace("{k}", String(k)).replace("{list}", known.join(", "));
        add(group, [prompt, String(missing), numeric(missing, 2, "", 0).wrong,
          "The total is " + n + " x " + mean + " = " + total + ". The known values add to " + sum + ". The missing value is " +
            total + " - " + sum + " = " + missing + ".",
          "Multiply the mean by the count to get the total, then subtract the known values."]);
        if (group.items.length >= 160) return group;
      }
    }
  }
  return group;
}

function speedGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Speed, distance and time", difficulty: "STANDARD", items: [] };
  const wraps: Record<V24Exam, string> = {
    LCAT: "A shuttle covers {d} km in {t} hours. What is its average speed?",
    NET: "A test vehicle travels {d} km in {t} hours. Calculate its average speed.",
    CSS: "A delivery van covers {d} km in {t} hours. Find its average speed in km/h.",
    MDCAT: "An ambulance covers {d} km in {t} hours. What is its average speed?",
  };
  for (let speed = 30; speed <= 120; speed += 5) {
    for (const t of [1.5, 2, 2.5, 3, 4, 5]) {
      const d = speed * t;
      if (!Number.isInteger(d)) continue;
      const prompt = wraps[exam].replace("{d}", fmt(d)).replace("{t}", fmt(t, 1));
      add(group, [prompt, fmt(speed) + " km/h", numeric(speed, 5, " km/h", 0).wrong,
        "Average speed = distance / time = " + fmt(d) + " / " + fmt(t, 1) + " = " + speed + " km/h.",
        "Average speed equals total distance divided by total time."]);
      if (group.items.length >= 120) return group;
    }
  }
  return group;
}

function discountGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Percentage change", difficulty: "EASY", items: [] };
  const wraps: Record<V24Exam, string> = {
    LCAT: "An item costs Rs {p} before a {r}% discount. What is the sale price?",
    NET: "A device priced at Rs {p} is reduced by {r}%. Find the new price.",
    CSS: "A supply costing Rs {p} is bought at a {r}% discount. What is the amount paid?",
    MDCAT: "A kit costs Rs {p}. With a {r}% discount, what is the final price?",
  };
  for (let p = 1200; p <= 6000; p += 200) {
    for (const r of [5, 10, 12, 15, 20, 25, 30, 35]) {
      const cut = (p * r) / 100;
      if (!Number.isInteger(cut)) continue;
      const sale = p - cut;
      const prompt = wraps[exam].replace("{p}", fmt(p)).replace("{r}", String(r));
      const saleWrong = numeric(sale, Math.max(10, p / 25), "", 0).wrong.map((v) => "Rs " + v) as [string, string, string];
      add(group, [prompt, "Rs " + fmt(sale), saleWrong,
        "The discount is " + r + "% of Rs " + fmt(p) + " = Rs " + fmt(cut) + ". Sale price = " + fmt(p) + " - " + fmt(cut) +
          " = Rs " + fmt(sale) + ".",
        "Subtract the discount from the original price."]);
      if (group.items.length >= 110) return group;
    }
  }
  return group;
}

function geometryGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Geometry and area", difficulty: "EASY", items: [] };
  const wraps: Record<V24Exam, string> = {
    LCAT: "A rectangular noticeboard is {l} m long and {w} m wide. What is its area?",
    NET: "A rectangular plate measures {l} m by {w} m. Find its area.",
    CSS: "A rectangular plot is {l} m long and {w} m wide. What is its area in square metres?",
    MDCAT: "A rectangular tray has length {l} m and width {w} m. What is its area?",
  };
  for (let l = 3; l <= 18; l += 1) {
    for (let w = 1; w <= 12; w += 1) {
      if (w === l) continue;
      const area = l * w;
      const prompt = wraps[exam].replace("{l}", String(l)).replace("{w}", String(w));
      add(group, [prompt, fmt(area) + " m²", numeric(area, Math.max(1, w), " m²", 0).wrong,
        "Area = length x width = " + l + " x " + w + " = " + area + " m².",
        "The area of a rectangle is length multiplied by width."]);
      if (group.items.length >= 90) return group;
    }
  }
  return group;
}

function probabilityGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Basic probability", difficulty: "STANDARD", items: [] };
  const wraps: Record<V24Exam, string> = {
    LCAT: "A bag holds {r} red, {b} blue and {y} yellow counters. One counter is drawn at random. What is the probability it is blue?",
    NET: "A box contains {r} red, {b} blue and {y} yellow tokens. One token is picked at random. Find the probability of a blue token.",
    CSS: "An urn has {r} red, {b} blue and {y} yellow balls. One ball is taken at random. What is the probability that it is blue?",
    MDCAT: "A jar contains {r} red, {b} blue and {y} yellow beads. One bead is selected at random. What is the probability it is blue?",
  };
  const itemNoun: Record<V24Exam, string> = { LCAT: "counters", NET: "tokens", CSS: "balls", MDCAT: "beads" };
  for (let r = 2; r <= 9; r += 1) {
    for (let b = 2; b <= 9; b += 1) {
      for (let y = 1; y <= 5; y += 1) {
        const total = r + b + y;
        const gcd = (a: number, c: number): number => (c === 0 ? a : gcd(c, a % c));
        const g = gcd(b, total);
        const correct = (b / g) + "/" + (total / g);
        const wrong: [string, string, string] = [(r / gcd(r, total)) + "/" + (total / gcd(r, total)), ((b + 1) / total).toFixed(2), ((b - 1) / total).toFixed(2)];
        if (new Set([correct, ...wrong]).size < 4) continue;
        const prompt = wraps[exam].replace("{r}", String(r)).replace("{b}", String(b)).replace("{y}", String(y));
        const frac = b + "/" + total;
        add(group, [prompt, correct, wrong,
          "Total " + itemNoun[exam] + " = " + r + " + " + b + " + " + y + " = " + total + ". Blue " + itemNoun[exam] + " = " + b +
            ", so probability = " + frac + (correct === frac ? "" : " = " + correct) + ".",
          "Probability is favourable outcomes divided by total outcomes."]);
        if (group.items.length >= 100) return group;
      }
    }
  }
  return group;
}

function sequenceGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Number patterns", difficulty: "EASY", items: [] };
  const wraps: Record<V24Exam, string> = {
    LCAT: "What number comes next in the pattern {s}, {s2}, {s3}, {s4}?",
    NET: "Find the next term of the sequence {s}, {s2}, {s3}, {s4}.",
    CSS: "Complete the series: {s}, {s2}, {s3}, {s4}, ___.",
    MDCAT: "Which number comes next: {s}, {s2}, {s3}, {s4}?",
  };
  for (let start = 3; start <= 15; start += 1) {
    for (let step = 3; step <= 12; step += 1) {
      const nums = [start, start + step, start + 2 * step, start + 3 * step];
      const next = start + 4 * step;
      const prompt = wraps[exam].replace("{s}", String(nums[0])).replace("{s2}", String(nums[1]))
        .replace("{s3}", String(nums[2])).replace("{s4}", String(nums[3]));
      add(group, [prompt, String(next), numeric(next, step, "", 0).wrong,
        "Each term increases by " + step + ". So the next term is " + nums[3] + " + " + step + " = " + next + ".",
        "Find the constant difference between consecutive terms."]);
      if (group.items.length >= 70) return group;
    }
  }
  return group;
}

function challengingGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Multi-step problems", difficulty: "CHALLENGING", items: [] };
  const changeWraps: Record<V24Exam, string> = {
    LCAT: "A fee of Rs {s} rises by {up}% and then falls by {down}%. What is the final amount?",
    NET: "A price starts at Rs {s}, increases by {up}% and then decreases by {down}%. Find the final price.",
    CSS: "A budget of Rs {s} is raised by {up}% and later cut by {down}%. What is the final budget?",
    MDCAT: "A kit costs Rs {s}. Its price rises by {up}% and then drops by {down}%. What is the final price?",
  };
  const reverseWraps: Record<V24Exam, string> = {
    LCAT: "After a {r}% increase, a fee is Rs {final}. What was the fee before the increase?",
    NET: "A price rises by {r}% and becomes Rs {final}. What was the price before the rise?",
    CSS: "After a {r}% rise, a budget is Rs {final}. What was the budget before the rise?",
    MDCAT: "A kit costs Rs {final} after a {r}% price increase. What was the price before the increase?",
  };
  for (const start of [400, 500, 800, 1000, 1200, 1500, 2000]) {
    for (const up of [10, 20, 25]) {
      for (const down of [10, 20, 25]) {
        if (up === down) continue;
        const afterUp = (start * (100 + up)) / 100;
        const final = (afterUp * (100 - down)) / 100;
        if (!Number.isInteger(afterUp) || !Number.isInteger(final)) continue;
        const prompt = changeWraps[exam].replace("{s}", fmt(start)).replace("{up}", String(up)).replace("{down}", String(down));
        const wrong = numeric(final, Math.max(1, Math.round(start / 20)), "", 0).wrong.map((v) => "Rs " + v) as [string, string, string];
        add(group, [prompt, "Rs " + fmt(final), wrong,
          "After the rise: " + fmt(start) + " x " + (100 + up) + "/100 = " + fmt(afterUp) + ". After the fall: " + fmt(afterUp) +
            " x " + (100 - down) + "/100 = " + fmt(final) + ". The two changes do not cancel out because the second applies to the new amount.",
          "Apply each percentage change to the amount at that stage, not to the original."]);
        if (group.items.length >= 80) return group;
      }
    }
  }
  for (const original of [400, 500, 800, 1000, 1200, 1500, 2000]) {
    for (const r of [10, 20, 25, 50]) {
      const final = (original * (100 + r)) / 100;
      if (!Number.isInteger(final)) continue;
      const prompt = reverseWraps[exam].replace("{r}", String(r)).replace("{final}", fmt(final));
      const wrong = numeric(original, Math.max(1, Math.round(original / 10)), "", 0).wrong.map((v) => "Rs " + v) as [string, string, string];
      add(group, [prompt, "Rs " + fmt(original), wrong,
        "The final amount is " + fmt(final) + ", which is " + (100 + r) + "% of the original. Original = " + fmt(final) +
          " x 100/" + (100 + r) + " = Rs " + fmt(original) + ". Divide by the multiplier to undo a percentage increase.",
        "Undo a percentage increase by dividing by (1 + rate/100), not by subtracting the rate."]);
    }
  }
  return group;
}

export function buildMath(exam: V24Exam, need: number): V24Seed[] {
  return buildGroups(exam, "MATH", [
    percentGroup(exam),
    equationGroup(exam),
    ratioGroup(exam),
    averageGroup(exam),
    speedGroup(exam),
    discountGroup(exam),
    geometryGroup(exam),
    probabilityGroup(exam),
    sequenceGroup(exam),
    challengingGroup(exam),
  ], need);
}
