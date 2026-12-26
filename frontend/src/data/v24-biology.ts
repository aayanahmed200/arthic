import { buildGroups, fmt, numeric, type TopicGroup, type V24Exam, type V24Seed } from "./v24-core.js";

type Group = TopicGroup;
type Row = [term: string, fact: string];

const TABLES: Record<string, Row[]> = {
  organelles: [
    ["mitochondrion", "the main site of aerobic ATP production"],
    ["ribosome", "the site of protein synthesis"],
    ["nucleus", "the store of most of the cell's genetic material"],
    ["Golgi apparatus", "the processing and packaging of proteins for secretion"],
    ["lysosome", "the breakdown of worn-out organelles and waste"],
    ["rough endoplasmic reticulum", "the folding and transport of newly made proteins"],
    ["smooth endoplasmic reticulum", "the synthesis of lipids and detoxification"],
    ["chloroplast", "the site of photosynthesis in plant cells"],
    ["vacuole", "the storage of water and solutes in plant cells"],
    ["centriole", "the organisation of spindle fibres during cell division"],
    ["cell membrane", "the control of what enters and leaves the cell"],
    ["cell wall", "the support and protection of a plant cell"],
    ["nucleolus", "the production of ribosomal RNA"],
    ["cytoplasm", "the site of many metabolic reactions outside the organelles"],
  ],
  enzymes: [
    ["amylase", "the breakdown of starch into maltose"],
    ["pepsin", "the digestion of proteins in the stomach"],
    ["lipase", "the breakdown of fats into fatty acids and glycerol"],
    ["trypsin", "the digestion of proteins in the small intestine"],
    ["catalase", "the breakdown of hydrogen peroxide into water and oxygen"],
    ["DNA polymerase", "the building of new DNA strands during replication"],
    ["RNA polymerase", "the copying of DNA into messenger RNA"],
    ["carbonic anhydrase", "the rapid conversion of carbon dioxide and water into carbonic acid"],
    ["sucrase", "the hydrolysis of sucrose into glucose and fructose"],
    ["lactase", "the hydrolysis of lactose into glucose and galactose"],
    ["ATP synthase", "the production of ATP using a proton gradient"],
    ["helicase", "the unwinding of the DNA double helix before replication"],
  ],
  hormones: [
    ["insulin", "the lowering of blood glucose by helping cells take up glucose"],
    ["glucagon", "the raising of blood glucose by promoting glycogen breakdown"],
    ["adrenaline", "the preparation of the body for fight or flight"],
    ["thyroxine", "the regulation of the basal metabolic rate"],
    ["growth hormone", "the stimulation of growth and protein synthesis"],
    ["antidiuretic hormone", "the conservation of water by the kidneys"],
    ["aldosterone", "the reabsorption of sodium ions in the kidney"],
    ["testosterone", "the development of male secondary sexual characteristics"],
    ["oestrogen", "the development of female secondary sexual characteristics"],
    ["progesterone", "the maintenance of the uterine lining after ovulation"],
    ["parathyroid hormone", "the raising of blood calcium levels"],
    ["calcitonin", "the lowering of blood calcium levels"],
    ["cortisol", "the body's response to long-term stress"],
    ["melatonin", "the regulation of the sleep-wake cycle"],
  ],
  vitamins: [
    ["vitamin A", "its deficiency causes night blindness"],
    ["vitamin C", "its deficiency causes scurvy"],
    ["vitamin D", "its deficiency causes rickets"],
    ["vitamin K", "its deficiency causes poor blood clotting"],
    ["vitamin B1", "its deficiency causes beriberi"],
    ["vitamin B2", "its deficiency causes cracked lips and a sore tongue"],
    ["vitamin B3", "its deficiency causes pellagra"],
    ["vitamin B6", "its deficiency causes anaemia and nerve irritation"],
    ["vitamin B9", "its deficiency causes megaloblastic anaemia"],
    ["vitamin B12", "its deficiency causes pernicious anaemia"],
    ["vitamin E", "its deficiency increases oxidative damage"],
  ],
  diseases: [
    ["malaria", "caused by Plasmodium and spread by female Anopheles mosquitoes"],
    ["tuberculosis", "caused by Mycobacterium bacteria and mainly affects the lungs"],
    ["cholera", "caused by Vibrio cholerae and causes severe watery diarrhoea"],
    ["typhoid", "caused by Salmonella typhi and spread through contaminated food or water"],
    ["measles", "a viral infection with fever and a rash, prevented by vaccination"],
    ["poliomyelitis", "a viral infection that can damage motor neurons and cause paralysis"],
    ["hepatitis B", "a viral infection that affects the liver and can be spread by blood"],
    ["dengue fever", "a viral infection spread by Aedes mosquitoes"],
    ["tetanus", "caused by Clostridium tetani and causes muscle stiffness"],
    ["diphtheria", "a bacterial throat infection that forms a grey membrane"],
    ["ringworm", "a fungal skin infection that forms a ring-shaped rash"],
    ["ascariasis", "a roundworm infection of the intestine"],
    ["rabies", "a viral infection of the nervous system spread by animal bites"],
    ["leishmaniasis", "a parasitic infection spread by sandflies"],
  ],
  blood: [
    ["red blood cell", "the transport of oxygen using haemoglobin"],
    ["neutrophil", "the first white cell to arrive at a site of bacterial infection"],
    ["lymphocyte", "the production of antibodies and coordination of immunity"],
    ["platelet", "the initiation of blood clotting at a wound"],
    ["plasma", "the liquid part of blood that carries proteins and nutrients"],
    ["monocyte", "the entry into tissues and development into macrophages"],
    ["eosinophil", "the defence against parasitic worms and involvement in allergies"],
    ["basophil", "the release of histamine during an inflammatory response"],
  ],
  plants: [
    ["auxin", "the promotion of cell elongation and apical dominance"],
    ["gibberellin", "the promotion of stem growth and seed germination"],
    ["cytokinin", "the promotion of cell division and shoot growth"],
    ["abscisic acid", "the closing of stomata during water stress"],
    ["ethylene", "the ripening of fruit and shedding of leaves"],
    ["xylem", "the transport of water and mineral ions from roots to leaves"],
    ["phloem", "the transport of sucrose and amino acids around the plant"],
    ["root hair cell", "the absorption of water and minerals from the soil"],
    ["guard cell", "the opening and closing of stomata"],
    ["chlorophyll", "the absorption of light energy for photosynthesis"],
    ["cuticle", "the reduction of water loss from the leaf surface"],
    ["lignin", "the strengthening of xylem walls and waterproofing them"],
  ],
  nervous: [
    ["cerebrum", "the control of conscious thought, memory and voluntary movement"],
    ["cerebellum", "the coordination of balance and fine movement"],
    ["medulla oblongata", "the control of heart rate, breathing and swallowing"],
    ["hypothalamus", "the control of body temperature and water balance"],
    ["neuron", "the transmission of electrical impulses around the body"],
    ["axon", "the carrying of impulses away from the cell body"],
    ["dendrite", "the receiving of impulses towards the cell body"],
    ["synapse", "the junction where a signal passes between two neurons"],
    ["myelin sheath", "the insulation that speeds up nerve impulse conduction"],
    ["reflex arc", "the pathway that allows a rapid automatic response to a stimulus"],
  ],
  ecology: [
    ["producer", "an organism that makes its own food using energy from sunlight"],
    ["primary consumer", "a herbivore that feeds directly on producers"],
    ["decomposer", "an organism that breaks down dead matter and releases minerals"],
    ["habitat", "the place where an organism normally lives"],
    ["population", "a group of organisms of the same species living in one area"],
    ["community", "all the different populations living together in one area"],
    ["ecosystem", "the living organisms and their physical environment interacting together"],
    ["food web", "a network of feeding relationships among organisms in a habitat"],
    ["trophic level", "a position in a food chain defined by the number of energy transfers"],
    ["symbiosis", "a close long-term relationship between two different species"],
    ["biodiversity", "the variety of species and habitats in an area"],
    ["biomass", "the total dry mass of living material at a trophic level"],
  ],
  genetics: [
    ["gene", "a section of DNA that codes for a protein or trait"],
    ["allele", "one of the different forms of a gene at the same locus"],
    ["genotype", "the genetic make-up of an organism for a trait"],
    ["phenotype", "the observable characteristics of an organism"],
    ["dominant allele", "an allele that shows its effect even when only one copy is present"],
    ["recessive allele", "an allele that shows its effect only when two copies are present"],
    ["homozygous", "having two identical alleles for a particular gene"],
    ["heterozygous", "having two different alleles for a particular gene"],
    ["mutation", "a change in the base sequence of DNA"],
    ["codominance", "both alleles are expressed together in the phenotype"],
    ["sex-linked trait", "a trait controlled by a gene on a sex chromosome"],
    ["karyotype", "an ordered picture of an organism's chromosomes"],
  ],
  classification: [
    ["Mammalia", "animals that have hair and feed their young with milk"],
    ["Aves", "animals with feathers, wings and beaks that lay eggs"],
    ["Reptilia", "scaly animals that usually lay eggs on land"],
    ["Amphibia", "animals with moist skin that live partly in water and partly on land"],
    ["Pisces", "fish that breathe with gills and live in water"],
    ["Insecta", "arthropods with three body parts and six legs"],
    ["Arachnida", "arthropods with eight legs and no antennae"],
    ["Monocotyledonae", "flowering plants with one seed leaf and parallel leaf veins"],
    ["Dicotyledonae", "flowering plants with two seed leaves and branching leaf veins"],
    ["Fungi", "heterotrophic organisms that absorb nutrients and usually have chitin cell walls"],
    ["Protista", "mostly single-celled eukaryotic organisms"],
    ["Monera", "prokaryotic organisms such as bacteria"],
  ],
  phyla: [
    ["Cnidaria", "animals with stinging cells and radial symmetry"],
    ["Platyhelminthes", "flatworms with a flattened body and no body cavity"],
    ["Nematoda", "roundworms with a cylindrical unsegmented body"],
    ["Annelida", "segmented worms such as earthworms"],
    ["Mollusca", "soft-bodied animals that often have a shell and a muscular foot"],
    ["Arthropoda", "animals with a jointed exoskeleton and paired appendages"],
    ["Echinodermata", "spiny-skinned marine animals with five-part symmetry"],
    ["Chordata", "animals that have a notochord at some stage of development"],
  ],
  bioenergetics: [
    ["glycolysis", "the splitting of glucose into pyruvate in the cytoplasm"],
    ["Krebs cycle", "the release of carbon dioxide and reduced coenzymes in the mitochondrion"],
    ["light-dependent stage", "the splitting of water and production of ATP and NADPH in the thylakoid"],
    ["light-independent stage", "the fixation of carbon dioxide into sugar in the stroma"],
    ["fermentation", "the anaerobic breakdown of glucose with a small ATP yield"],
    ["lactic acid fermentation", "the conversion of pyruvate to lactate when oxygen is scarce"],
  ],
  digestion: [
    ["small intestine", "the main site of nutrient absorption"],
    ["liver", "the production of bile and regulation of blood glucose"],
    ["gall bladder", "the storage and release of bile"],
    ["pancreas", "the release of digestive enzymes and insulin"],
    ["stomach", "the mixing of food with acid and pepsin"],
    ["large intestine", "the reabsorption of water and formation of faeces"],
    ["oesophagus", "the movement of food from the mouth to the stomach by peristalsis"],
    ["salivary gland", "the release of amylase into the mouth"],
  ],
};

function factGroup(exam: V24Exam, category: string, rows: Row[]): Group {
  const group: Group = { topic: category[0].toUpperCase() + category.slice(1), difficulty: "STANDARD", items: [] };
  const cap = (text: string) => text[0].toUpperCase() + text.slice(1) + ".";
  for (let i = 0; i < rows.length; i += 1) {
    const [term, fact] = rows[i];
    const others = rows.filter((_, j) => j !== i).slice(0, 3);
    const cleanFact = cap(fact);
    const wrongClean: [string, string, string] = [
      cap(others[0][1]),
      cap(others[1][1]),
      cap(others[2][1]),
    ];
    const askTerm = exam === "NET"
      ? "In biology, which term matches this description: " + fact + "?"
      : "Which structure, process or substance is best described as: " + fact + "?";
    const wrongTerms: [string, string, string] = [others[0][0], others[1][0], others[2][0]];
    group.items.push([askTerm, term, wrongTerms,
      "The description matches " + term + ": " + fact + ".", "Match the key term to its exact biological role."]);
    const describe = exam === "NET"
      ? "In biology, which statement correctly describes " + term + "?"
      : "Which statement best describes the role or feature of " + term + "?";
    group.items.push([describe, cleanFact, wrongClean,
      "The correct statement about " + term + " is: " + cleanFact, "Learn the specific term linked with each function."]);
  }
  return group;
}

function numericBioGroups(exam: V24Exam): Group[] {
  const magnification: Group = { topic: "Microscopy and magnification", difficulty: "STANDARD", items: [] };
  for (const actual of [5, 10, 20, 25, 50, 100]) {
    for (const mag of [100, 200, 400, 500, 1000]) {
      const image = actual * mag;
      const prompt = exam === "NET"
        ? "In a biology diagram the real object is " + actual + " µm wide and its image is " + fmt(image) + " µm wide. What is the magnification?"
        : "A specimen has an actual width of " + actual + " µm. Its magnified image is " + fmt(image) + " µm. What is the magnification?";
      magnification.items.push([prompt, "x" + mag, numeric(mag, 50, "", 0).wrong.map((v) => "x" + v) as [string, string, string],
        "Magnification = image size / actual size = " + fmt(image) + " / " + actual + " = x" + mag + ".",
        "Divide image size by actual size to find magnification."]);
      if (magnification.items.length >= 25) break;
    }
    if (magnification.items.length >= 25) break;
  }
  for (const actual of [4, 8, 10, 20, 25]) {
    for (const mag of [200, 400, 500, 1000]) {
      if (magnification.items.length >= 40) break;
      const image = actual * mag;
      const prompt = exam === "NET"
        ? "A cell image is " + fmt(image) + " µm wide at a magnification of x" + mag + ". What is its actual width?"
        : "A micrograph shows a cell as " + fmt(image) + " µm wide with x" + mag + " magnification. Find the real width.";
      magnification.items.push([prompt, actual + " µm", numeric(actual, Math.max(1, actual / 4), " µm", 1).wrong,
        "Actual size = image size / magnification = " + fmt(image) + " / " + mag + " = " + actual + " µm.",
        "Divide the image size by the magnification to find actual size."]);
    }
  }

  const division: Group = { topic: "Cell division", difficulty: "STANDARD", items: [] };
  for (let start = 1; start <= 5; start += 1) {
    for (let n = 2; n <= 10; n += 1) {
      if (division.items.length >= 30) break;
      const cells = start * Math.pow(2, n);
      const prompt = exam === "NET"
        ? "A culture begins with " + start + " cells and each cell divides into two every 20 minutes. How many cells are present after " + n + " such cycles?"
        : "Starting with " + start + " cell(s), how many cells result after " + n + " mitotic divisions?";
      division.items.push([prompt, fmt(cells), numeric(cells, Math.max(1, Math.pow(2, n - 1)), "", 0).wrong,
        "Each division doubles the number of cells, so the count is " + start + " x 2^" + n + " = " + fmt(cells) + ".",
        "After n rounds of division, the cell number is the starting count multiplied by 2^n."]);
    }
  }

  const energy: Group = { topic: "Ecology and energy", difficulty: "STANDARD", items: [] };
  for (const producer of [10000, 20000, 40000, 50000, 80000, 100000]) {
    for (const level of [1, 2, 3]) {
      if (energy.items.length >= 20) break;
      const value = producer * Math.pow(0.1, level);
      const prompt = exam === "NET"
        ? "A producer level holds " + fmt(producer) + " kJ of energy. Using the 10% rule, how much energy reaches trophic level " + (level + 1) + "?"
        : "If producers contain " + fmt(producer) + " kJ, how much energy is available to consumers at the " + level + " transfer step(s) away under the 10% rule?";
      energy.items.push([prompt, fmt(value) + " kJ", numeric(value, value / 4, " kJ", 2).wrong,
        "About 10% of energy passes to each next trophic level: " + fmt(producer) + " x 0.1^" + level + " = " + fmt(value) + " kJ.",
        "Only about 10% of energy transfers from one trophic level to the next."]);
    }
  }

  const cardiac: Group = { topic: "Circulation", difficulty: "STANDARD", items: [] };
  for (const stroke of [60, 70, 80, 90, 100]) {
    for (const rate of [60, 70, 80, 90, 100]) {
      if (cardiac.items.length >= 18) break;
      const output = (stroke * rate) / 1000;
      const prompt = exam === "NET"
        ? "A student has a stroke volume of " + stroke + " ml and a heart rate of " + rate + " beats per minute. What is the cardiac output in litres per minute?"
        : "If each heartbeat pumps " + stroke + " ml and the heart beats " + rate + " times per minute, what is the cardiac output in litres per minute?";
      cardiac.items.push([prompt, fmt(output, 2) + " L/min", numeric(output, 0.5, " L/min", 2).wrong,
        "Cardiac output = stroke volume x heart rate = " + stroke + " x " + rate + " = " + fmt(stroke * rate) + " ml/min = " + fmt(output, 2) + " L/min.",
        "Multiply stroke volume by heart rate to find cardiac output."]);
    }
  }

  const density: Group = { topic: "Ecology and populations", difficulty: "STANDARD", items: [] };
  for (const count of [120, 240, 360, 480, 600, 750]) {
    for (const area of [2, 3, 4, 5, 6, 10]) {
      if (density.items.length >= 16) break;
      const d = count / area;
      if (!Number.isFinite(d)) continue;
      const prompt = exam === "NET"
        ? "A survey counts " + count + " plants in a " + area + " m² plot. What is the population density per m²?"
        : "If " + count + " organisms live in a " + area + " m² area, what is the population density?";
      density.items.push([prompt, fmt(d, 1) + " per m²", numeric(d, Math.max(1, d / 5), " per m²", 1).wrong,
        "Population density = number of organisms / area = " + count + " / " + area + " = " + fmt(d, 1) + " per m².",
        "Divide the count of organisms by the area they occupy."]);
    }
  }

  return [magnification, division, energy, cardiac, density];
}

function challengeBioGroup(exam: V24Exam): Group {
  const group: Group = { topic: "Multi-step physiology", difficulty: "CHALLENGING", items: [] };
  for (const restRate of [60, 70, 80]) {
    for (const restStroke of [60, 70, 80]) {
      for (const exRate of [110, 120, 130, 140]) {
        for (const exStroke of [90, 100, 110]) {
          const rest = (restRate * restStroke) / 1000;
          const ex = (exRate * exStroke) / 1000;
          const rise = Number((ex - rest).toFixed(2));
          const prompt = exam === "NET"
            ? "Before exercise a student has a stroke volume of " + restStroke + " ml and a heart rate of " + restRate + " beats per minute. During exercise these rise to " + exStroke + " ml and " + exRate + " beats per minute. What is the increase in cardiac output in litres per minute?"
            : "A patient's stroke volume rises from " + restStroke + " ml to " + exStroke + " ml while heart rate rises from " + restRate + " to " + exRate + " beats per minute. What is the increase in cardiac output in litres per minute?";
          group.items.push([prompt, fmt(rise, 2) + " L/min", numeric(rise, Math.max(0.1, rise / 5), " L/min", 2).wrong,
            "Resting output = " + restStroke + " x " + restRate + " = " + fmt(restStroke * restRate) + " ml/min = " + fmt(rest, 2) +
              " L/min. Exercise output = " + exStroke + " x " + exRate + " = " + fmt(exStroke * exRate) + " ml/min = " + fmt(ex, 2) +
              " L/min. The increase is " + fmt(ex, 2) + " - " + fmt(rest, 2) + " = " + fmt(rise, 2) + " L/min.",
            "Find cardiac output at both states, then subtract and convert millilitres to litres."]);
          if (group.items.length >= 60) return group;
        }
      }
    }
  }
  return group;
}

export function buildBiology(exam: V24Exam, need: number): V24Seed[] {
  const groups: Group[] = [];
  for (const [category, rows] of Object.entries(TABLES)) {
    groups.push(factGroup(exam, category, rows));
  }
  groups.push(...numericBioGroups(exam));
  groups.push(challengeBioGroup(exam));
  return buildGroups(exam, "BIO", groups, need);
}
