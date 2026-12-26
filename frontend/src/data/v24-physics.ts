import { buildGroups, fmt, numeric, type TopicGroup, type V24Exam, type V24Seed } from "./v24-core.js";

type Group = TopicGroup;

function g(topic: string, difficulty: V24Diff): Group {
  return { topic, difficulty, items: [] };
}
type V24Diff = "EASY" | "STANDARD" | "CHALLENGING";

const lead: Record<V24Exam, string[]> = {
  NET: ["An object", "A lab cart", "A test mass", "A model car"],
  MDCAT: ["A body", "A patient trolley", "A small mass", "A wheeled stretcher"],
  LCAT: ["An object", "A cart", "A block", "A toy car"],
  CSS: ["A load", "A machine", "A vehicle", "A parcel"],
};

function forceGroup(exam: V24Exam): Group {
  const group = g("Newton's second law", "EASY");
  lead[exam].forEach((subject) => {
    for (let m = 2; m <= 20; m += 2) {
      for (let a = 1; a <= 10; a += 1) {
        const f = m * a;
        const prompt = exam === "MDCAT"
          ? subject + " of mass " + m + " kg moves with acceleration " + a + " m/s². What net force acts on it?"
          : exam === "NET"
            ? subject + " has mass " + m + " kg and accelerates at " + a + " m/s². Calculate the net force."
            : subject + " with mass " + m + " kg accelerates at " + a + " m/s². Find the force needed.";
        group.items.push([prompt, f + " N", numeric(f, a, " N").wrong,
          "Newton's second law: F = ma = " + m + " x " + a + " = " + f + " N.", "Net force equals mass multiplied by acceleration."]);
        if (group.items.length >= 70) return;
      }
    }
  });
  return group;
}

function kinematicsGroup(exam: V24Exam): Group {
  const group = g("Kinematics", "EASY");
  for (const u of [0, 2, 4, 5, 8, 10]) {
    for (let a = 2; a <= 8; a += 1) {
      for (const t of [2, 3, 4, 5, 6]) {
        const v = u + a * t;
        const prompt = exam === "MDCAT"
          ? "A trolley starts with speed " + u + " m/s and speeds up at " + a + " m/s² for " + t + " s. What is its final speed?"
          : exam === "NET"
            ? "A cart begins at " + u + " m/s and has constant acceleration " + a + " m/s² for " + t + " s. Find its final velocity."
            : "An object with initial speed " + u + " m/s accelerates at " + a + " m/s² for " + t + " s. What is the final speed?";
        group.items.push([prompt, v + " m/s", numeric(v, a, " m/s").wrong,
          "Using v = u + at: v = " + u + " + " + a + " x " + t + " = " + v + " m/s.", "For constant acceleration use v = u + at."]);
        if (group.items.length >= 80) return group;
      }
    }
  }
  return group;
}

function workGroup(exam: V24Exam): Group {
  const group = g("Work and energy", "EASY");
  for (const f of [5, 8, 10, 12, 15, 20, 24, 25, 30, 40, 50]) {
    for (const d of [2, 3, 4, 5, 6, 8, 10, 12]) {
      const w = f * d;
      const prompt = exam === "MDCAT"
        ? "A constant force of " + f + " N moves a trolley " + d + " m in the direction of the force. How much work is done?"
        : exam === "NET"
          ? "A force of " + f + " N acts along a displacement of " + d + " m. Calculate the work done."
          : "A force of " + f + " N pushes an object " + d + " m along the force. What is the work done?";
      group.items.push([prompt, w + " J", numeric(w, f, " J").wrong,
        "Work = force x distance = " + f + " x " + d + " = " + w + " J.", "Work is force multiplied by displacement along the force."]);
      if (group.items.length >= 60) return group;
    }
  }
  return group;
}

function powerGroup(exam: V24Exam): Group {
  const group = g("Power", "STANDARD");
  for (const work of [120, 240, 300, 360, 420, 480, 600, 720, 800, 900, 1000, 1200]) {
    for (const t of [2, 3, 4, 5, 6, 8, 10, 12, 15, 20]) {
      const p = work / t;
      if (!Number.isInteger(p)) continue;
      const prompt = exam === "MDCAT"
        ? "A machine transfers " + work + " J of energy in " + t + " s. What is its power?"
        : exam === "NET"
          ? "A motor does " + work + " J of work in " + t + " s. Find the power output."
          : "If " + work + " J of work is done in " + t + " s, what is the power?";
      group.items.push([prompt, p + " W", numeric(p, Math.max(1, Math.round(p / 5)), " W").wrong,
        "Power = work / time = " + work + " / " + t + " = " + p + " W.", "Power is energy transferred per second."]);
      if (group.items.length >= 60) return group;
    }
  }
  return group;
}

function energyGroup(exam: V24Exam): Group {
  const group = g("Kinetic and potential energy", "STANDARD");
  for (let m = 2; m <= 12; m += 2) {
    for (let v = 4; v <= 20; v += 2) {
      const ke = 0.5 * m * v * v;
      const prompt = exam === "MDCAT"
        ? "What is the kinetic energy of a " + m + " kg mass moving at " + v + " m/s?"
        : exam === "NET"
          ? "A " + m + " kg block moves at " + v + " m/s. Calculate its kinetic energy."
          : "Find the kinetic energy of a " + m + " kg object with speed " + v + " m/s.";
      group.items.push([prompt, fmt(ke) + " J", numeric(ke, Math.max(1, ke / 6), " J").wrong,
        "KE = 1/2 mv² = 0.5 x " + m + " x " + v + "² = " + fmt(ke) + " J.", "Kinetic energy is half the mass times speed squared."]);
      if (group.items.length >= 55) break;
    }
    if (group.items.length >= 55) break;
  }
  for (let m = 2; m <= 12; m += 2) {
    for (let h = 4; h <= 30; h += 2) {
      if (group.items.length >= 85) return group;
      const pe = m * 10 * h;
      const prompt = exam === "MDCAT"
        ? "A " + m + " kg object is raised " + h + " m. Taking g = 10 m/s², what potential energy does it gain?"
        : exam === "NET"
          ? "A " + m + " kg mass is lifted by " + h + " m. With g = 10 m/s², find the gain in potential energy."
          : "What is the gain in potential energy when a " + m + " kg object rises " + h + " m? Use g = 10 m/s².";
      group.items.push([prompt, pe + " J", numeric(pe, 10 * m, " J").wrong,
        "Gain in PE = mgh = " + m + " x 10 x " + h + " = " + pe + " J.", "Use mgh for the gain in gravitational potential energy."]);
    }
  }
  return group;
}

function momentumGroup(exam: V24Exam): Group {
  const group = g("Linear momentum", "EASY");
  for (const m of [0.2, 0.4, 0.5, 0.8, 1, 1.5, 2, 2.5, 3, 4]) {
    for (const v of [4, 6, 8, 10, 12, 15, 20]) {
      const p = m * v;
      const prompt = exam === "MDCAT"
        ? "Find the linear momentum of a " + fmt(m, 1) + " kg ball travelling at " + v + " m/s."
        : exam === "NET"
          ? "A " + fmt(m, 1) + " kg ball travels at " + v + " m/s. Calculate its linear momentum."
          : "Find the momentum of a " + fmt(m, 1) + " kg object moving at " + v + " m/s.";
      group.items.push([prompt, fmt(p, 1) + " kg m/s", numeric(p, Math.max(0.5, p / 5), " kg m/s", 1).wrong,
        "Momentum = mass x velocity = " + fmt(m, 1) + " x " + v + " = " + fmt(p, 1) + " kg m/s.",
        "Momentum is the product of mass and velocity."]);
      if (group.items.length >= 65) return group;
    }
  }
  return group;
}

function fluidsGroup(exam: V24Exam): Group {
  const group = g("Density and pressure", "EASY");
  for (const m of [200, 300, 450, 600, 750, 900, 1200, 1500, 2400]) {
    for (const v of [10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 120, 150]) {
      const d = m / v;
      if (!Number.isFinite(d) || d <= 0) continue;
      const prompt = exam === "MDCAT"
        ? "A sample has a mass of " + m + " g and a volume of " + v + " cm³. What is its density?"
        : exam === "NET"
          ? "A block of mass " + m + " g occupies " + v + " cm³. Find its density."
          : "The mass of a solid is " + m + " g and its volume is " + v + " cm³. Calculate the density.";
      group.items.push([prompt, fmt(d, 2) + " g/cm³", numeric(d, Math.max(0.2, d / 5), " g/cm³", 2).wrong,
        "Density = mass / volume = " + m + " / " + v + " = " + fmt(d, 2) + " g/cm³.", "Density is mass per unit volume."]);
      if (group.items.length >= 50) break;
    }
    if (group.items.length >= 50) break;
  }
  for (const f of [40, 80, 100, 120, 150, 200, 250, 300, 400, 500]) {
    for (const a of [0.2, 0.25, 0.4, 0.5, 0.8, 1, 1.25, 2, 2.5]) {
      if (group.items.length >= 95) return group;
      const p = f / a;
      const prompt = exam === "MDCAT"
        ? "A force of " + f + " N acts on an area of " + fmt(a, 2) + " m². What pressure is produced?"
        : exam === "NET"
          ? "A force of " + f + " N presses on " + fmt(a, 2) + " m². Find the pressure in pascals."
          : "A load of " + f + " N rests on " + fmt(a, 2) + " m². What is the pressure?";
      group.items.push([prompt, fmt(p, 1) + " Pa", numeric(p, Math.max(1, p / 6), " Pa", 1).wrong,
        "Pressure = force / area = " + f + " / " + fmt(a, 2) + " = " + fmt(p, 1) + " Pa.", "Pressure is force divided by area."]);
    }
  }
  return group;
}

function circuitGroup(exam: V24Exam): Group {
  const group = g("Electric circuits", "STANDARD");
  for (const v of [6, 9, 12, 15, 18, 20, 24, 30, 36, 48, 60, 100, 120, 220]) {
    for (const r of [2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 24, 30]) {
      const i = v / r;
      if (!Number.isFinite(i)) continue;
      const prompt = exam === "MDCAT"
        ? "A voltage of " + v + " V is applied across a " + r + " Ω resistor. What current flows?"
        : exam === "NET"
          ? "A potential difference of " + v + " V is set across a " + r + " Ω resistor. Calculate the current."
          : "Find the current when " + v + " V is applied across " + r + " Ω.";
      group.items.push([prompt, fmt(i, 2) + " A", numeric(i, Math.max(0.1, i / 5), " A", 2).wrong,
        "Ohm's law: I = V / R = " + v + " / " + r + " = " + fmt(i, 2) + " A.", "Divide voltage by resistance to find current."]);
      if (group.items.length >= 55) break;
    }
    if (group.items.length >= 55) break;
  }
  for (const v of [6, 12, 24, 120, 220, 240]) {
    for (const i of [0.5, 1, 2, 3, 4, 5, 8, 10]) {
      if (group.items.length >= 90) break;
      const p = v * i;
      const prompt = exam === "MDCAT"
        ? "An appliance draws " + fmt(i, 1) + " A from a " + v + " V supply. What is its power?"
        : exam === "NET"
          ? "A device connected to " + v + " V carries " + fmt(i, 1) + " A. Find its power."
          : "What power is used by a device taking " + fmt(i, 1) + " A at " + v + " V?";
      group.items.push([prompt, fmt(p, 1) + " W", numeric(p, Math.max(1, p / 5), " W", 1).wrong,
        "Power = voltage x current = " + v + " x " + fmt(i, 1) + " = " + fmt(p, 1) + " W.", "Electrical power is voltage multiplied by current."]);
    }
  }
  for (const r1 of [2, 3, 4, 5, 6, 8, 10, 12]) {
    for (const r2 of [2, 3, 4, 5, 6, 8, 10, 12]) {
      if (group.items.length >= 115) break;
      if (r1 === r2) continue;
      const eq = r1 + r2;
      const prompt = exam === "MDCAT"
        ? "Resistors of " + r1 + " Ω and " + r2 + " Ω are joined in series. What is the equivalent resistance?"
        : exam === "NET"
          ? "Two resistors, " + r1 + " Ω and " + r2 + " Ω, are connected in series. Calculate the total resistance."
          : "What is the combined resistance of " + r1 + " Ω and " + r2 + " Ω in series?";
      group.items.push([prompt, eq + " Ω", numeric(eq, Math.max(1, Math.round(eq / 4)), " Ω").wrong,
        "For series resistors: R = R1 + R2 = " + r1 + " + " + r2 + " = " + eq + " Ω.", "Series resistances add directly."]);
    }
  }
  for (const r1 of [2, 3, 4, 6, 8, 12]) {
    for (const r2 of [2, 3, 4, 6, 8, 12]) {
      if (group.items.length >= 140) return group;
      if (r1 === r2) continue;
      const eq = (r1 * r2) / (r1 + r2);
      if (!Number.isFinite(eq)) continue;
      const pretty = Number.isInteger(eq) ? String(eq) : fmt(eq, 2);
      const prompt = exam === "MDCAT"
        ? "A " + r1 + " Ω resistor and a " + r2 + " Ω resistor are connected in parallel. What is the equivalent resistance?"
        : exam === "NET"
          ? "Resistors of " + r1 + " Ω and " + r2 + " Ω are placed in parallel. Find their equivalent resistance."
          : "Find the parallel equivalent of " + r1 + " Ω and " + r2 + " Ω.";
      group.items.push([prompt, pretty + " Ω", numeric(eq, Math.max(0.5, eq / 4), " Ω", 2).wrong,
        "1/R = 1/" + r1 + " + 1/" + r2 + ", so R = " + pretty + " Ω. Parallel resistance is below the smallest branch.",
        "Use 1/R = 1/R1 + 1/R2 for parallel resistors."]);
    }
  }
  return group;
}

function waveGroup(exam: V24Exam): Group {
  const group = g("Waves and heat", "STANDARD");
  for (const f of [2, 4, 5, 8, 10, 20, 25, 40, 50, 60]) {
    for (const wl of [0.2, 0.5, 1, 2, 3, 4, 5, 8, 10]) {
      const speed = f * wl;
      const prompt = exam === "MDCAT"
        ? "A wave of frequency " + f + " Hz has a wavelength of " + fmt(wl, 1) + " m. What is its wave speed?"
        : exam === "NET"
          ? "A wave of frequency " + f + " Hz has wavelength " + fmt(wl, 1) + " m. Find its speed."
          : "Calculate wave speed when frequency is " + f + " Hz and wavelength is " + fmt(wl, 1) + " m.";
      group.items.push([prompt, fmt(speed, 1) + " m/s", numeric(speed, Math.max(0.5, speed / 5), " m/s", 1).wrong,
        "Speed = frequency x wavelength = " + f + " x " + fmt(wl, 1) + " = " + fmt(speed, 1) + " m/s.",
        "Wave speed is frequency multiplied by wavelength."]);
      if (group.items.length >= 55) break;
    }
    if (group.items.length >= 55) break;
  }
  for (const m of [0.5, 1, 1.5, 2, 3]) {
    for (const dt of [5, 10, 15, 20, 25, 30]) {
      if (group.items.length >= 85) break;
      const q = m * 4200 * dt;
      const prompt = exam === "MDCAT"
        ? "How much heat raises " + fmt(m, 1) + " kg of water by " + dt + " °C? (c = 4,200 J/kg°C)"
        : exam === "NET"
          ? "Find the heat needed to warm " + fmt(m, 1) + " kg of water by " + dt + " °C. Take c = 4,200 J/kg°C."
          : "What heat energy warms " + fmt(m, 1) + " kg of water through " + dt + " °C? Use c = 4,200 J/kg°C.";
      group.items.push([prompt, fmt(q) + " J", numeric(q, Math.max(100, q / 6), " J").wrong,
        "Heat = mcΔT = " + fmt(m, 1) + " x 4200 x " + dt + " = " + fmt(q) + " J.", "Multiply mass, specific heat and temperature change."]);
    }
  }
  for (const qc of [6, 12, 18, 24, 30, 36, 45, 60]) {
    for (const t of [2, 3, 4, 5, 6, 9, 10, 12]) {
      if (group.items.length >= 110) return group;
      const current = qc / t;
      const prompt = exam === "MDCAT"
        ? "A charge of " + qc + " C flows through a wire in " + t + " s. What is the current?"
        : exam === "NET"
          ? "A charge of " + qc + " C passes a point in " + t + " s. Find the current."
          : "What current flows when " + qc + " C passes in " + t + " s?";
      group.items.push([prompt, fmt(current, 2) + " A", numeric(current, Math.max(0.2, current / 4), " A", 2).wrong,
        "Current = charge / time = " + qc + " / " + t + " = " + fmt(current, 2) + " A.", "Current is the rate of flow of charge."]);
    }
  }
  return group;
}

function challengingGroup(exam: V24Exam): Group {
  const group = g("Multi-step mechanics", "CHALLENGING");
  for (const u of [2, 4, 6, 8, 10]) {
    for (const a of [2, 3, 4, 5, 6]) {
      for (const t of [2, 3, 4, 5]) {
        const s = u * t + 0.5 * a * t * t;
        if (!Number.isInteger(s)) continue;
        const prompt = exam === "MDCAT"
          ? "A trolley moving at " + u + " m/s speeds up at " + a + " m/s² for " + t + " s. What distance does it cover in that time?"
          : exam === "NET"
            ? "A cart starts at " + u + " m/s and accelerates at " + a + " m/s² for " + t + " s. Find the distance covered."
            : "An object with initial speed " + u + " m/s accelerates at " + a + " m/s² for " + t + " s. What distance does it travel?";
        group.items.push([prompt, fmt(s) + " m", numeric(s, Math.max(1, Math.round(s / 6)), " m").wrong,
          "Distance = ut + ½at² = (" + u + " x " + t + ") + (0.5 x " + a + " x " + t + "²) = " + u * t + " + " + 0.5 * a * t * t +
            " = " + fmt(s) + " m.", "Combine the initial-speed term and the acceleration term to find distance."]);
        if (group.items.length >= 60) break;
      }
    }
    if (group.items.length >= 60) break;
  }
  for (const m of [2, 4, 5, 10]) {
    for (const f of [4, 8, 10, 16, 20, 25, 40]) {
      for (const d of [2, 4, 5, 8, 10]) {
        const v2 = (2 * f * d) / m;
        const v = Math.sqrt(v2);
        if (!Number.isInteger(v)) continue;
        const prompt = exam === "MDCAT"
          ? "A " + m + " kg block starts from rest and a constant force of " + f + " N acts on it over " + d + " m with no friction. What final speed does it reach?"
          : exam === "NET"
            ? "A " + m + " kg block at rest is pushed by a " + f + " N force over " + d + " m on a frictionless surface. Calculate its final speed."
            : "A force of " + f + " N acts on a " + m + " kg object at rest over " + d + " m. What speed does the object gain? (No friction.)";
        group.items.push([prompt, v + " m/s", numeric(v, Math.max(1, Math.round(v / 5)), " m/s").wrong,
          "Work done = F x d = " + f + " x " + d + " = " + f * d + " J. This work becomes kinetic energy: ½mv² = " + f * d +
            ", so v = √(2 x " + f + " x " + d + " / " + m + ") = " + v + " m/s.", "Link work done to the change in kinetic energy to find speed."]);
        if (group.items.length >= 100) return group;
      }
    }
  }
  return group;
}

export function buildPhysics(exam: V24Exam, need: number): V24Seed[] {
  return buildGroups(exam, "PHY", [
    forceGroup(exam),
    kinematicsGroup(exam),
    workGroup(exam),
    powerGroup(exam),
    energyGroup(exam),
    momentumGroup(exam),
    fluidsGroup(exam),
    circuitGroup(exam),
    waveGroup(exam),
    challengingGroup(exam),
  ], need);
}
