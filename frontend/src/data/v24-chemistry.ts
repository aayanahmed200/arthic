import { buildGroups, fmt, numeric, type TopicGroup, type V24Exam, type V24Seed } from "./v24-core.js";

type Group = TopicGroup;

interface Compound {
  name: string;
  formula: string;
  mass: number;
}

const COMPOUNDS: Compound[] = [
  { name: "water", formula: "H₂O", mass: 18 },
  { name: "carbon dioxide", formula: "CO₂", mass: 44 },
  { name: "sodium chloride", formula: "NaCl", mass: 58.5 },
  { name: "glucose", formula: "C₆H₁₂O₆", mass: 180 },
  { name: "methane", formula: "CH₄", mass: 16 },
  { name: "ammonia", formula: "NH₃", mass: 17 },
  { name: "sulphur dioxide", formula: "SO₂", mass: 64 },
  { name: "nitrogen dioxide", formula: "NO₂", mass: 46 },
  { name: "calcium carbonate", formula: "CaCO₃", mass: 100 },
  { name: "sodium hydroxide", formula: "NaOH", mass: 40 },
  { name: "hydrochloric acid", formula: "HCl", mass: 36.5 },
  { name: "sulphuric acid", formula: "H₂SO₄", mass: 98 },
  { name: "nitric acid", formula: "HNO₃", mass: 63 },
  { name: "ethanol", formula: "C₂H₅OH", mass: 46 },
  { name: "acetic acid", formula: "CH₃COOH", mass: 60 },
  { name: "potassium chloride", formula: "KCl", mass: 74.5 },
  { name: "magnesium oxide", formula: "MgO", mass: 40 },
  { name: "copper sulphate", formula: "CuSO₄", mass: 160 },
  { name: "zinc sulphate", formula: "ZnSO₄", mass: 161 },
  { name: "sodium carbonate", formula: "Na₂CO₃", mass: 106 },
  { name: "potassium permanganate", formula: "KMnO₄", mass: 158 },
  { name: "oxygen gas", formula: "O₂", mass: 32 },
  { name: "nitrogen gas", formula: "N₂", mass: 28 },
  { name: "hydrogen gas", formula: "H₂", mass: 2 },
];

interface Element {
  name: string;
  symbol: string;
  z: number;
  mass: number;
  group: number;
  period: number;
}

const ELEMENTS: Element[] = [
  { name: "hydrogen", symbol: "H", z: 1, mass: 1, group: 1, period: 1 },
  { name: "helium", symbol: "He", z: 2, mass: 4, group: 18, period: 1 },
  { name: "lithium", symbol: "Li", z: 3, mass: 7, group: 1, period: 2 },
  { name: "beryllium", symbol: "Be", z: 4, mass: 9, group: 2, period: 2 },
  { name: "boron", symbol: "B", z: 5, mass: 11, group: 13, period: 2 },
  { name: "carbon", symbol: "C", z: 6, mass: 12, group: 14, period: 2 },
  { name: "nitrogen", symbol: "N", z: 7, mass: 14, group: 15, period: 2 },
  { name: "oxygen", symbol: "O", z: 8, mass: 16, group: 16, period: 2 },
  { name: "fluorine", symbol: "F", z: 9, mass: 19, group: 17, period: 2 },
  { name: "neon", symbol: "Ne", z: 10, mass: 20, group: 18, period: 2 },
  { name: "sodium", symbol: "Na", z: 11, mass: 23, group: 1, period: 3 },
  { name: "magnesium", symbol: "Mg", z: 12, mass: 24, group: 2, period: 3 },
  { name: "aluminium", symbol: "Al", z: 13, mass: 27, group: 13, period: 3 },
  { name: "silicon", symbol: "Si", z: 14, mass: 28, group: 14, period: 3 },
  { name: "phosphorus", symbol: "P", z: 15, mass: 31, group: 15, period: 3 },
  { name: "sulphur", symbol: "S", z: 16, mass: 32, group: 16, period: 3 },
  { name: "chlorine", symbol: "Cl", z: 17, mass: 35.5, group: 17, period: 3 },
  { name: "argon", symbol: "Ar", z: 18, mass: 40, group: 18, period: 3 },
  { name: "potassium", symbol: "K", z: 19, mass: 39, group: 1, period: 4 },
  { name: "calcium", symbol: "Ca", z: 20, mass: 40, group: 2, period: 4 },
  { name: "iron", symbol: "Fe", z: 26, mass: 56, group: 8, period: 4 },
  { name: "copper", symbol: "Cu", z: 29, mass: 63.5, group: 11, period: 4 },
  { name: "zinc", symbol: "Zn", z: 30, mass: 65, group: 12, period: 4 },
  { name: "bromine", symbol: "Br", z: 35, mass: 80, group: 17, period: 4 },
  { name: "silver", symbol: "Ag", z: 47, mass: 108, group: 11, period: 5 },
  { name: "iodine", symbol: "I", z: 53, mass: 127, group: 17, period: 5 },
];

function molesGroup(exam: V24Exam): Group {
  const group: Group = { topic: "The mole", difficulty: "EASY", items: [] };
  for (const c of COMPOUNDS) {
    for (const factor of [0.5, 1, 2, 3, 4, 5, 6]) {
      const mass = c.mass * factor;
      const moles = factor;
      const prompt = exam === "MDCAT"
        ? "How many moles are present in " + fmt(mass, 2) + " g of " + c.name + " (" + c.formula + ", M = " + fmt(c.mass, 1) + " g/mol)?"
        : "Calculate the amount in moles in " + fmt(mass, 2) + " g of " + c.name + " (" + c.formula + ", M = " + fmt(c.mass, 1) + " g/mol).";
      group.items.push([prompt, fmt(moles, 1) + " mol", numeric(moles, 0.5, " mol", 1).wrong,
        "Moles = mass / molar mass = " + fmt(mass, 2) + " / " + fmt(c.mass, 1) + " = " + fmt(moles, 1) + " mol.",
        "Convert grams to moles by dividing by molar mass."]);
      if (group.items.length >= 140) break;
    }
    if (group.items.length >= 140) break;
  }
  return group;
}

function massGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Mass and moles", difficulty: "EASY", items: [] };
  for (const c of COMPOUNDS) {
    for (const moles of [0.5, 1, 2, 2.5, 3, 4]) {
      const mass = c.mass * moles;
      const prompt = exam === "MDCAT"
        ? "What mass of " + c.name + " is present in " + fmt(moles, 1) + " mol? (M = " + fmt(c.mass, 1) + " g/mol)"
        : "Find the mass of " + fmt(moles, 1) + " mol of " + c.name + " (M = " + fmt(c.mass, 1) + " g/mol).";
      group.items.push([prompt, fmt(mass, 2) + " g", numeric(mass, Math.max(1, c.mass / 2), " g", 2).wrong,
        "Mass = moles x molar mass = " + fmt(moles, 1) + " x " + fmt(c.mass, 1) + " = " + fmt(mass, 2) + " g.",
        "Multiply moles by molar mass to find mass."]);
      if (group.items.length >= 55) break;
    }
    if (group.items.length >= 55) break;
  }
  return group;
}

function solutionGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Solutions and concentration", difficulty: "STANDARD", items: [] };
  for (const n of [0.1, 0.2, 0.25, 0.4, 0.5, 0.75, 0.8, 1, 1.2, 1.5, 1.8, 2, 2.4, 2.5, 3, 3.6, 4, 4.5, 5, 6, 8, 10]) {
    for (const v of [0.25, 0.4, 0.5, 0.8, 1, 1.25, 2, 2.5, 4, 5]) {
      const c = n / v;
      if (!Number.isFinite(c)) continue;
      const prompt = exam === "MDCAT"
        ? "A solution contains " + fmt(n, 2) + " mol of solute in " + fmt(v, 2) + " dm³. What is its concentration?"
        : "Calculate the molarity when " + fmt(n, 2) + " mol of solute is dissolved in " + fmt(v, 2) + " dm³ of solution.";
      group.items.push([prompt, fmt(c, 2) + " mol/dm³", numeric(c, Math.max(0.05, c / 5), " mol/dm³", 2).wrong,
        "Concentration = moles / volume = " + fmt(n, 2) + " / " + fmt(v, 2) + " = " + fmt(c, 2) + " mol/dm³.",
        "Molarity is moles of solute per cubic decimetre of solution."]);
      if (group.items.length >= 180) return group;
    }
  }
  return group;
}

function dilutionGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Dilution", difficulty: "STANDARD", items: [] };
  for (const c1 of [0.2, 0.4, 0.5, 0.8, 1, 1.2, 1.5, 2]) {
    for (const v1 of [10, 20, 25, 50, 100]) {
      for (const v2 of [100, 200, 250, 500]) {
        if (v2 <= v1) continue;
        const c2 = (c1 * v1) / v2;
        const prompt = exam === "MDCAT"
          ? fmt(v1, 0) + " cm³ of " + fmt(c1, 1) + " mol/dm³ acid is diluted to " + fmt(v2, 0) + " cm³. What is the final concentration?"
          : "What is the concentration after diluting " + fmt(v1, 0) + " cm³ of " + fmt(c1, 1) + " M solution to " + fmt(v2, 0) + " cm³?";
        group.items.push([prompt, fmt(c2, 3) + " mol/dm³", numeric(c2, Math.max(0.01, c2 / 4), " mol/dm³", 3).wrong,
          "Use C1V1 = C2V2: C2 = (" + fmt(c1, 1) + " x " + v1 + ") / " + v2 + " = " + fmt(c2, 3) + " mol/dm³.",
          "Dilution keeps the number of moles constant: C1V1 = C2V2."]);
        if (group.items.length >= 160) return group;
      }
    }
  }
  return group;
}

function atomGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Atomic structure", difficulty: "EASY", items: [] };
  for (const e of ELEMENTS) {
    const neutrons = Math.round(e.mass) - e.z;
    const prompt = exam === "MDCAT"
      ? "An atom of " + e.name + " has atomic number " + e.z + " and mass number " + Math.round(e.mass) + ". How many neutrons are in its nucleus?"
      : "For " + e.name + " (Z = " + e.z + ", A = " + Math.round(e.mass) + "), how many neutrons does the nucleus contain?";
    group.items.push([prompt, String(neutrons), numeric(neutrons, 2, "", 0).wrong,
      "Neutrons = mass number - atomic number = " + Math.round(e.mass) + " - " + e.z + " = " + neutrons + ".",
      "Find neutrons by subtracting atomic number from mass number."]);
  }
  return group;
}

function periodicGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Periodic table", difficulty: "EASY", items: [] };
  const groupLabels: Record<number, string> = {
    1: "Group 1 (alkali metals)", 2: "Group 2 (alkaline earth metals)", 8: "Group 8", 11: "Group 11",
    12: "Group 12", 13: "Group 13", 14: "Group 14", 15: "Group 15", 16: "Group 16", 17: "Group 17 (halogens)",
    18: "Group 18 (noble gases)",
  };
  const uniqueGroups = Array.from(new Set(ELEMENTS.map((x) => x.group))).sort((a, b) => a - b);
  const uniquePeriods = Array.from(new Set(ELEMENTS.map((x) => x.period))).sort((a, b) => a - b);
  for (const e of ELEMENTS) {
    const wrongGroupNumbers = uniqueGroups.filter((value) => value !== e.group).slice(0, 3);
    const wrongGroups = wrongGroupNumbers.map((value) => "Group " + value) as [string, string, string];
    const correct = groupLabels[e.group] ?? ("Group " + e.group);
    if (exam === "MDCAT") {
      group.items.push(["In which group of the periodic table is " + e.name + " (" + e.symbol + ") placed?",
        correct, wrongGroups,
        e.name[0].toUpperCase() + e.name.slice(1) + " has atomic number " + e.z + " and lies in group " + e.group + ", period " + e.period + ".",
        "Use the element's position in the periodic table to identify its group."]);
    } else {
      const wrongPeriods = uniquePeriods.filter((value) => value !== e.period).slice(0, 3).map((value) => "Period " + value) as [string, string, string];
      group.items.push(["Which period of the periodic table contains " + e.name + " (" + e.symbol + ")?",
        "Period " + e.period, wrongPeriods,
        e.name[0].toUpperCase() + e.name.slice(1) + " has atomic number " + e.z + ", which places it in period " + e.period + ".",
        "The period number is the highest occupied principal energy level."]);
    }
  }
  return group;
}

function gasGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Gas volumes", difficulty: "STANDARD", items: [] };
  for (const moles of [0.25, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5]) {
    const volume = moles * 22.4;
    const prompt = exam === "MDCAT"
      ? "What volume does " + fmt(moles, 2) + " mol of an ideal gas occupy at STP?"
      : "Calculate the volume at STP occupied by " + fmt(moles, 2) + " mol of gas (molar volume = 22.4 dm³/mol).";
    group.items.push([prompt, fmt(volume, 1) + " dm³", numeric(volume, Math.max(1, volume / 5), " dm³", 1).wrong,
      "Volume at STP = moles x 22.4 = " + fmt(moles, 2) + " x 22.4 = " + fmt(volume, 1) + " dm³.",
      "One mole of any gas occupies 22.4 dm³ at STP."]);
  }
  for (const moles of [0.5, 1, 1.5, 2, 2.5, 3]) {
    const particles = moles * 6.02e23;
    const prompt = exam === "MDCAT"
      ? "How many molecules are present in " + fmt(moles, 1) + " mol of a substance?"
      : "Using Avogadro's constant, find the number of particles in " + fmt(moles, 1) + " mol.";
    group.items.push([prompt, fmt(particles / 1e23, 2) + " x 10²³", numeric(particles / 1e23, Math.max(1, moles), " x 10²³", 2).wrong,
      "Number of particles = moles x 6.02 x 10²³ = " + fmt(moles, 1) + " x 6.02 x 10²³ = " + fmt(particles / 1e23, 2) + " x 10²³.",
      "Multiply moles by Avogadro's constant to count particles."]);
  }
  return group;
}

function phGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Acids, bases and pH", difficulty: "STANDARD", items: [] };
  for (const exp of [1, 2, 3, 4, 5, 6]) {
    const prompt = exam === "MDCAT"
      ? "What is the pH of a strong monoprotic acid solution with [H⁺] = 10⁻" + exp + " mol/dm³?"
      : "Find the pH of a solution with hydrogen ion concentration 1 x 10⁻" + exp + " mol/dm³.";
    group.items.push([prompt, String(exp), numeric(exp, 1, "", 0).wrong,
      "pH = -log10[H⁺] = -log10(10⁻" + exp + ") = " + exp + ". This assumes complete dissociation of a strong acid.",
      "For [H⁺] = 10⁻ⁿ, the pH equals n."]);
  }
  for (const exp of [1, 2, 3]) {
    const inversePrompt = exam === "MDCAT"
      ? "A strong acid solution has pH " + (exp + 1) + ". What is the hydrogen ion concentration [H⁺] in mol/dm³?"
      : "Find [H⁺] in mol/dm³ for a strong acid solution whose pH is " + (exp + 1) + ".";
    group.items.push([inversePrompt,
      "10⁻" + (exp + 1), ["10⁻" + exp, "10⁻" + (exp + 2), "10^" + (exp + 1)] as [string, string, string],
      "pH = -log10[H⁺], so [H⁺] = 10^(-pH) = 10⁻" + (exp + 1) + " mol/dm³.",
      "Convert pH back to [H⁺] with the power 10^(-pH)."]);
  }
  return group;
}

function formulaGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Chemical formulas", difficulty: "EASY", items: [] };
  for (const c of COMPOUNDS) {
    const others = COMPOUNDS.filter((x) => x.formula !== c.formula).slice(0, 3);
    const prompt = exam === "MDCAT"
      ? "What is the chemical formula of " + c.name + "?"
      : "Which formula represents " + c.name + "?";
    group.items.push([prompt, c.formula, [others[0].formula, others[1].formula, others[2].formula],
      c.name[0].toUpperCase() + c.name.slice(1) + " has the formula " + c.formula + ".",
      "Match each element symbol and subscript to the compound name."]);
    const otherNames: [string, string, string] = [others[0].name, others[1].name, others[2].name];
    group.items.push([
      exam === "MDCAT" ? "Which compound has the chemical formula " + c.formula + "?" : "The formula " + c.formula + " belongs to which compound?",
      c.name, otherNames,
      c.name[0].toUpperCase() + c.name.slice(1) + " is represented by the formula " + c.formula + ".",
      "Read the symbols and subscripts to name the compound.",
    ]);
  }
  return group;
}

function outerElectronGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Atomic structure", difficulty: "STANDARD", items: [] };
  for (const e of ELEMENTS) {
    if (e.group > 2 && e.group < 13) continue;
    const outer = e.symbol === "He" ? 2 : e.group <= 2 ? e.group : e.group - 10;
    const prompt = exam === "MDCAT"
      ? "How many electrons are in the outermost shell of a neutral " + e.name + " atom?"
      : "Find the number of valence electrons in a neutral atom of " + e.name + " (" + e.symbol + ").";
    const explainOuter = e.symbol === "He"
      ? "Helium lies in group 18, but its only shell holds 2 electrons, so it has 2 outermost electrons."
      : e.name[0].toUpperCase() + e.name.slice(1) + " lies in group " + e.group + ", so a neutral atom has " + outer + " electron(s) in its outermost shell.";
    const takeawayOuter = e.symbol === "He"
      ? "Helium is the group 18 exception: its only shell holds 2 electrons."
      : "Main-group elements have valence electrons equal to their group number (or group minus 10 for groups 13 to 18).";
    group.items.push([prompt, String(outer), numeric(outer, 1, "", 0).wrong,
      explainOuter, takeawayOuter]);
  }
  return group;
}

function stoichGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Stoichiometry", difficulty: "STANDARD", items: [] };
  const reactions: Array<[string, string, string, number, number]> = [
    ["2H₂ + O₂ → 2H₂O", "hydrogen", "water", 2, 2],
    ["N₂ + 3H₂ → 2NH₃", "nitrogen", "ammonia", 1, 2],
    ["2Mg + O₂ → 2MgO", "magnesium", "magnesium oxide", 2, 2],
    ["C + O₂ → CO₂", "carbon", "carbon dioxide", 1, 1],
    ["2Na + Cl₂ → 2NaCl", "sodium", "sodium chloride", 2, 2],
    ["CaCO₃ → CaO + CO₂", "calcium carbonate", "carbon dioxide", 1, 1],
  ];
  for (const [equation, from, to, ratioFrom, ratioTo] of reactions) {
    for (const moles of [1, 2, 3, 4, 5, 6, 8, 10]) {
      const product = (moles / ratioFrom) * ratioTo;
      const prompt = exam === "MDCAT"
        ? "In the reaction " + equation + ", how many moles of " + to + " form from " + moles + " mol of " + from + " (with excess other reactants)?"
        : "Using " + equation + ", calculate the moles of " + to + " produced from " + moles + " mol of " + from + " with excess reagents.";
      group.items.push([prompt, fmt(product, 2) + " mol", numeric(product, Math.max(0.5, product / 4), " mol", 2).wrong,
        "The balanced equation gives a " + ratioFrom + ":" + ratioTo + " mole ratio of " + from + " to " + to + ". Thus " + moles + " mol gives " + fmt(product, 2) + " mol of " + to + ".",
        "Use coefficients in a balanced equation as mole ratios."]);
    }
  }
  return group;
}

function yieldGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Percentage yield", difficulty: "STANDARD", items: [] };
  for (const theoretical of [10, 12, 15, 20, 25, 30, 40, 50, 60, 80]) {
    for (const actual of [5, 8, 10, 12, 15, 18, 20, 24, 30, 36, 40, 45]) {
      if (actual > theoretical) continue;
      const yieldPct = (actual / theoretical) * 100;
      if (!Number.isFinite(yieldPct)) continue;
      const prompt = exam === "MDCAT"
        ? "A reaction has a theoretical yield of " + theoretical + " g and an actual yield of " + actual + " g. What is the percentage yield?"
        : "If the theoretical yield is " + theoretical + " g but only " + actual + " g is obtained, find the percentage yield.";
      group.items.push([prompt, fmt(yieldPct, 1) + "%", numeric(yieldPct, Math.max(1, yieldPct / 6), "%", 1).wrong,
        "Percentage yield = (actual / theoretical) x 100 = (" + actual + " / " + theoretical + ") x 100 = " + fmt(yieldPct, 1) + "%.",
        "Divide actual yield by theoretical yield, then multiply by 100."]);
      if (group.items.length >= 50) return group;
    }
  }
  return group;
}

function challengingGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Multi-step stoichiometry", difficulty: "CHALLENGING", items: [] };
  for (const h2 of [2, 4, 6, 8, 10, 12]) {
    const moles = h2 / 2;
    const mass = moles * 18;
    const prompt = exam === "MDCAT"
      ? "In 2H₂ + O₂ → 2H₂O, what mass of water forms from " + h2 + " g of hydrogen when oxygen is in excess?"
      : "Using 2H₂ + O₂ → 2H₂O, calculate the mass of water produced from " + h2 + " g of hydrogen with excess oxygen.";
    group.items.push([prompt, fmt(mass) + " g", numeric(mass, Math.max(1, mass / 5), " g").wrong,
      "Moles of H₂ = " + h2 + " / 2 = " + fmt(moles) + " mol. The equation gives the same moles of water. Mass = " + fmt(moles) +
        " x 18 = " + fmt(mass) + " g.", "Convert the given mass to moles first, use the equation ratio, then convert back to mass."]);
  }
  for (const co2 of [44, 88, 132, 176, 220]) {
    const moles = co2 / 44;
    const mass = moles * 100;
    const prompt = exam === "MDCAT"
      ? "In CaCO₃ → CaO + CO₂, what mass of calcium carbonate is needed to produce " + co2 + " g of carbon dioxide?"
      : "How much calcium carbonate must decompose in CaCO₃ → CaO + CO₂ to give " + co2 + " g of carbon dioxide?";
    group.items.push([prompt, fmt(mass) + " g", numeric(mass, Math.max(1, mass / 5), " g").wrong,
      "Moles of CO₂ = " + co2 + " / 44 = " + fmt(moles) + " mol. The equation needs the same moles of CaCO₃. Mass = " + fmt(moles) +
        " x 100 = " + fmt(mass) + " g.", "Find the moles of product, use the 1:1 ratio, then multiply by the molar mass."]);
  }
  for (const c of [0.1, 0.2, 0.25, 0.5, 1]) {
    for (const v of [100, 200, 250, 500]) {
      const dm3 = v / 1000;
      const moles = c * dm3;
      const mass = moles * 40;
      const prompt = exam === "MDCAT"
        ? "What mass of sodium hydroxide (M = 40 g/mol) is needed to prepare " + v + " cm³ of " + fmt(c, 2) + " mol/dm³ solution?"
        : "Calculate the mass of NaOH (M = 40 g/mol) required to make " + v + " cm³ of a " + fmt(c, 2) + " M solution.";
      group.items.push([prompt, fmt(mass, 2) + " g", numeric(mass, Math.max(0.1, mass / 5), " g", 2).wrong,
        "Volume = " + v + " cm³ = " + fmt(dm3, 3) + " dm³. Moles = concentration x volume = " + fmt(c, 2) + " x " + fmt(dm3, 3) + " = " + fmt(moles, 4) +
          " mol. Mass = moles x 40 = " + fmt(mass, 2) + " g.", "Convert cm³ to dm³, find moles from concentration, then multiply by molar mass."]);
    }
  }
  return group;
}

export function buildChemistry(exam: V24Exam, need: number): V24Seed[] {
  return buildGroups(exam, "CHEM", [
    molesGroup(exam),
    massGroup(exam),
    solutionGroup(exam),
    dilutionGroup(exam),
    atomGroup(exam),
    periodicGroup(exam),
    gasGroup(exam),
    phGroup(exam),
    formulaGroup(exam),
    outerElectronGroup(exam),
    stoichGroup(exam),
    yieldGroup(exam),
    challengingGroup(exam),
  ], need);
}
