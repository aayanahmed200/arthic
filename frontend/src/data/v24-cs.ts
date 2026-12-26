import type { RawItem } from "./v24-english.js";

function items(topic: string, difficulty: "EASY" | "STANDARD" | "CHALLENGING", list: Array<[string, string, [string, string, string], string, string]>): RawItem[] {
  return list.map(([prompt, correct, wrong, explanation, takeaway]) => ({ topic, difficulty, prompt, correct, wrong, explanation, takeaway }));
}

export function csPool(): RawItem[] {
  const binaryToDecimal = items("Number systems", "EASY", []);
  for (let n = 5; n <= 255; n += 3) {
    if (binaryToDecimal.length >= 90) break;
    const bin = n.toString(2);
    const decoys = new Set<string>();
    const wrong: string[] = [];
    for (const cand of [n + 1, n - 2, n + 4, n - 8]) {
      if (cand < 0) continue;
      wrong.push(String(cand));
      decoys.add(String(cand));
      if (wrong.length === 3) break;
    }
    if (decoys.has(String(n))) continue;
    binaryToDecimal.push({
      topic: "Number systems", difficulty: "EASY",
      prompt: "Convert the binary number " + bin + "₂ to decimal.",
      correct: String(n),
      wrong: wrong as [string, string, string],
      explanation: "Each binary digit is a power of 2 from right to left. Adding the place values with a 1 gives " + n + ".",
      takeaway: "Add powers of 2 for each 1 bit when converting binary to decimal.",
    });
  }

  const decimalToBinary = items("Number systems", "STANDARD", []);
  for (let n = 9; n <= 255; n += 4) {
    if (decimalToBinary.length >= 65) break;
    const bin = n.toString(2);
    const wrong: [string, string, string] = [
      (n + 1).toString(2),
      Math.max(1, n - 1).toString(2),
      (n + 2).toString(2),
    ];
    if (new Set([bin, ...wrong]).size < 4) continue;
    decimalToBinary.push({
      topic: "Number systems", difficulty: "STANDARD",
      prompt: "What is the decimal number " + n + " in base 2?",
      correct: bin,
      wrong,
      explanation: "Repeatedly divide " + n + " by 2 and read the remainders upward. This gives " + bin + "₂.",
      takeaway: "Divide by 2 repeatedly and read remainders from bottom to top.",
    });
  }

  const hex = items("Number systems", "STANDARD", []);
  const hexPairs: Array<[string, number]> = [
    ["1A", 26], ["2B", 43], ["3C", 60], ["4D", 77], ["5E", 94], ["6F", 111], ["7A", 122], ["8B", 139], ["9C", 156],
    ["A5", 165], ["B6", 182], ["C7", 199], ["D8", 216], ["E9", 233], ["F0", 240], ["10", 16], ["20", 32], ["FF", 255],
    ["1F", 31], ["2A", 42], ["3F", 63], ["4A", 74], ["5F", 95], ["6A", 106], ["7F", 127], ["8A", 138], ["9F", 159],
    ["A0", 160], ["B1", 177], ["C2", 194], ["D3", 211], ["E4", 228], ["F5", 245], ["AB", 171], ["CD", 205], ["EF", 239],
    ["12", 18], ["34", 52], ["56", 86], ["78", 120], ["9A", 154], ["BC", 188], ["DE", 222], ["F1", 241], ["0F", 15], ["1B", 27],
  ];
  for (const [h, value] of hexPairs) {
    hex.push({
      topic: "Number systems", difficulty: "STANDARD",
      prompt: "Convert " + h + "₁₆ to decimal.",
      correct: String(value),
      wrong: [String(value + 1), String(Math.max(0, value - 2)), String(value + 16)] as [string, string, string],
      explanation: "For two hex digits ab, value = a x 16 + b. Here " + h + "₁₆ = " + value + ".",
      takeaway: "Multiply the left hex digit by 16 and add the right digit.",
    });
  }

  const boolean: RawItem[] = [];
  const expressions: Array<[string, (a: number, b: number) => number]> = [
    ["A AND B", (a, b) => a & b],
    ["A OR B", (a, b) => a | b],
    ["A XOR B", (a, b) => a ^ b],
    ["NOT (A AND B)", (a, b) => 1 - (a & b)],
    ["NOT (A OR B)", (a, b) => 1 - (a | b)],
    ["(A AND B) OR (NOT A)", (a, b) => (a & b) | (1 - a)],
    ["(A OR B) AND (NOT B)", (a, b) => (a | b) & (1 - b)],
    ["A AND (NOT B)", (a, b) => a & (1 - b)],
  ];
  for (const [expr, fn] of expressions) {
    for (let a = 0; a <= 1; a += 1) {
      for (let b = 0; b <= 1; b += 1) {
        for (let variant = 0; variant < 2; variant += 1) {
          const value = fn(a, b);
          const prompt = (variant === 0 ? "If A = " : "Given A = ") + a + (variant === 0 ? " and B = " : " and B = ") + b + ", what is the value of " + expr + "?";
          boolean.push({
            topic: "Boolean logic", difficulty: "EASY", prompt,
            correct: String(value),
            wrong: [String(1 - value), "Depends on input order", "No valid output"],
            explanation: "Substitute the inputs into " + expr + ". AND needs both inputs 1, OR needs at least one 1, and NOT flips the bit. The result is " + value + ".",
            takeaway: "Evaluate NOT first, then AND, then OR.",
          });
        }
      }
    }
  }
  const booleanValid = boolean;

  const units = items("Data and storage", "EASY", []);
  for (const kb of [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384, 512, 768, 1024, 1536, 2048]) {
    const bytes = kb * 1024;
    units.push({
      topic: "Data and storage", difficulty: "EASY",
      prompt: "How many bytes are in " + kb + " KB? (Take 1 KB = 1024 bytes.)",
      correct: String(bytes),
      wrong: [String(bytes + 1024), String(Math.max(1, bytes - 1024)), String(kb * 1000)] as [string, string, string],
      explanation: "1 KB = 1024 bytes, so " + kb + " KB = " + kb + " x 1024 = " + bytes + " bytes.",
      takeaway: "Multiply kilobytes by 1024 to convert to bytes.",
    });
  }
  for (const mb of [2, 4, 6, 8, 10, 12, 16]) {
    if (units.length >= 65) break;
    const kb = mb * 1024;
    units.push({
      topic: "Data and storage", difficulty: "EASY",
      prompt: "How many KB are in " + mb + " MB? (Take 1 MB = 1024 KB.)",
      correct: String(kb),
      wrong: [String(mb * 1000), String(kb + 1024), String(kb / 2)] as [string, string, string],
      explanation: "1 MB = 1024 KB, so " + mb + " MB = " + mb + " x 1024 = " + kb + " KB.",
      takeaway: "Multiply megabytes by 1024 to convert to kilobytes.",
    });
  }

  const loops = items("Algorithms", "STANDARD", []);
  for (const rounds of [3, 4, 5, 6, 7, 8, 9, 10, 12, 15]) {
    for (const add of [2, 3, 4, 5, 6, 7, 8, 10]) {
      if (loops.length >= 60) break;
      const result = rounds * add;
      const wrongLoop = [result + add, result - 1, rounds + add, result + 2 * add, result - add]
        .map((v) => String(v))
        .filter((v, i, arr) => v !== String(result) && arr.indexOf(v) === i)
        .slice(0, 3) as [string, string, string];
      loops.push({
        topic: "Algorithms", difficulty: "STANDARD",
        prompt: "A loop starts with sum = 0 and adds " + add + " to sum on each of its " + rounds + " runs. What is the final value of sum?",
        correct: String(result),
        wrong: wrongLoop,
        explanation: "The loop adds " + add + " a total of " + rounds + " times, so sum = " + add + " x " + rounds + " = " + result + ".",
        takeaway: "Repeated addition inside a loop equals the added value times the number of runs.",
      });
    }
  }
  for (const start of [1, 2, 3, 5]) {
    for (const n of [4, 5, 6, 7, 8]) {
      for (const step of [2, 3, 4]) {
        if (loops.length >= 110) break;
        const last = start + (n - 1) * step;
        loops.push({
          topic: "Algorithms", difficulty: "STANDARD",
          prompt: "A loop prints numbers starting at " + start + " and increases by " + step + " each time. It runs " + n + " times. What is the last printed number?",
          correct: String(last),
          wrong: [String(last + step), String(start + n * step), String(Math.max(0, last - step))] as [string, string, string],
          explanation: "The last value is the first value plus " + (n - 1) + " steps of " + step + ": " + start + " + " + (n - 1) + " x " + step + " = " + last + ".",
          takeaway: "For a repeated step, use first + (count - 1) x step to get the last value.",
        });
      }
    }
  }

  const logic = items("Program logic", "STANDARD", []);
  for (let x = 2; x <= 20; x += 1) {
    for (let variant = 0; variant < 2; variant += 1) {
      const isEven = x % 2 === 0;
      const prompt = variant === 0
        ? "In a program, if x MOD 2 = 0 then output “even”, otherwise output “odd”. What is printed when x = " + x + "?"
        : "A program prints “yes” when x MOD 2 = 0 and “no” otherwise. What is printed for x = " + x + "?";
      const correct = variant === 0 ? (isEven ? "even" : "odd") : (isEven ? "yes" : "no");
      const wrong: [string, string, string] = variant === 0
        ? (isEven ? ["odd", "no output", "error"] : ["even", "no output", "error"])
        : (isEven ? ["no", "no output", "error"] : ["yes", "no output", "error"]);
      logic.push({
        topic: "Program logic", difficulty: "STANDARD", prompt, correct, wrong,
        explanation: x + " divided by 2 leaves remainder " + (x % 2) + ", so the condition is " + (isEven ? "true" : "false") + " and the program prints “" + correct + "”.",
        takeaway: "MOD gives the remainder; a remainder of 0 means the number is even.",
      });
    }
  }

  // Multi-step items: convert two values, then combine them.
  const sums = items("Number systems", "CHALLENGING", []);
  for (let x = 5; x <= 20; x += 2) {
    for (let y = 3; y <= 14; y += 3) {
      const sum = x + y;
      const bx = x.toString(2);
      const by = y.toString(2);
      const wrong: [string, string, string] = [String(sum + 1), String(sum - 1), String(x * y)] as [string, string, string];
      if (new Set([String(sum), ...wrong]).size < 4) continue;
      sums.push({
        topic: "Number systems", difficulty: "CHALLENGING",
        prompt: "What is the decimal value of " + bx + "₂ + " + by + "₂?",
        correct: String(sum), wrong,
        explanation: bx + "₂ = " + x + " and " + by + "₂ = " + y + ". Add the decimal values: " + x + " + " + y + " = " + sum + ".",
        takeaway: "Convert each binary number to decimal before adding them.",
      });
      if (sums.length >= 40) break;
    }
    if (sums.length >= 40) break;
  }
  const doubling = items("Algorithms", "CHALLENGING", []);
  for (const start of [1, 2, 3, 5]) {
    for (const rounds of [3, 4, 5, 6]) {
      const result = start * Math.pow(2, rounds);
      const wrong: [string, string, string] = [String(start * rounds), String(result / 2), String(result + start)] as [string, string, string];
      doubling.push({
        topic: "Algorithms", difficulty: "CHALLENGING",
        prompt: "A loop starts with value = " + start + " and doubles the value on each of its " + rounds + " runs. What is the final value?",
        correct: String(result), wrong,
        explanation: "Doubling " + rounds + " times multiplies " + start + " by 2^" + rounds + " = " + Math.pow(2, rounds) + ". Final value = " + start + " x " + Math.pow(2, rounds) + " = " + result + ".",
        takeaway: "Repeated doubling is multiplication by a power of 2.",
      });
    }
  }

  return merge([binaryToDecimal, decimalToBinary, hex, booleanValid, units, loops, logic, sums, doubling]);
}

function merge(buckets: RawItem[][]): RawItem[] {
  const out: RawItem[] = [];
  let i = 0;
  let added = true;
  while (added) {
    added = false;
    for (const bucket of buckets) {
      if (!bucket[i]) continue;
      added = true;
      out.push(bucket[i]);
    }
    i += 1;
  }
  return out;
}
