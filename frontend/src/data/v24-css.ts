import type { RawItem } from "./v24-english.js";
import type { V24Diff } from "./v24-core.js";

function raw(topic: string, difficulty: V24Diff, prompt: string, correct: string, wrong: [string, string, string], explanation: string, takeaway: string): RawItem {
  return { topic, difficulty, prompt, correct, wrong, explanation, takeaway };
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

function num(correct: number, step: number, unit = "", digits = 0): { correct: string; wrong: [string, string, string] } {
  const val = (v: number) => {
    const r = Number(v.toFixed(digits));
    return (Object.is(r, -0) ? 0 : r).toString() + unit;
  };
  const c = val(correct);
  const options = new Set<string>();
  const wrong: string[] = [];
  for (const candidate of [correct - step, correct + step, correct + step * 2, correct - step * 2]) {
    if (candidate < 0) continue;
    const text = val(candidate);
    if (text === c || options.has(text)) continue;
    options.add(text);
    wrong.push(text);
    if (wrong.length === 3) break;
  }
  let k = 3;
  while (wrong.length < 3) {
    const text = val(correct + step * k);
    k += 1;
    if (options.has(text) || text === c) continue;
    options.add(text);
    wrong.push(text);
  }
  return { correct: c, wrong: wrong as [string, string, string] };
}

export function economicsPool(): RawItem[] {
  const gdp: RawItem[] = [];
  for (const total of [120, 180, 240, 300, 360, 420, 480, 560, 640, 720, 840, 960]) {
    for (const pop of [4, 5, 6, 8, 10, 12, 15, 20, 24, 30]) {
      const per = (total * 1000) / pop;
      if (!Number.isFinite(per) || per <= 0) continue;
      const prompt = "A country has a GDP of $" + total + " billion and a population of " + pop + " million. What is its GDP per person?";
      const res = num(per, Math.max(1, Math.round(per / 8)));
      gdp.push(raw("National income", "STANDARD", prompt, "$" + res.correct, res.wrong.map((v) => "$" + v) as [string, string, string],
        "GDP per person = GDP / population = $" + total + " billion / " + pop + " million = $" + res.correct + ".",
        "Divide total GDP by population to find GDP per person."));
      if (gdp.length >= 70) break;
    }
    if (gdp.length >= 70) break;
  }
  const inflation: RawItem[] = [];
  for (const oldIndex of [100, 110, 120, 125, 140, 150, 160, 180, 200]) {
    for (const newIndex of [105, 112, 121, 132, 145, 160, 176, 189, 210, 225, 240]) {
      if (newIndex <= oldIndex) continue;
      const rate = ((newIndex - oldIndex) / oldIndex) * 100;
      const res = num(rate, Math.max(0.5, rate / 6), "%", 1);
      inflation.push(raw("Inflation", "STANDARD",
        "A price index rises from " + oldIndex + " to " + newIndex + " in one year. What is the inflation rate?",
        res.correct, res.wrong,
        "Inflation rate = (new index - old index) / old index x 100 = (" + newIndex + " - " + oldIndex + ") / " + oldIndex + " x 100 = " + res.correct + ".",
        "Inflation measures the percentage change in the price index."));
      if (inflation.length >= 70) break;
    }
    if (inflation.length >= 70) break;
  }
  const unemployment: RawItem[] = [];
  for (const labour of [200, 250, 300, 400, 500, 600, 750, 800, 1000]) {
    for (const jobless of [10, 12, 15, 18, 20, 24, 25, 30, 35, 40, 50, 60]) {
      if (jobless >= labour) continue;
      const rate = (jobless / labour) * 100;
      const res = num(rate, Math.max(0.5, rate / 6), "%", 1);
      unemployment.push(raw("Unemployment", "STANDARD",
        "In a labour force of " + labour + " million, " + jobless + " million people are unemployed. What is the unemployment rate?",
        res.correct, res.wrong,
        "Unemployment rate = unemployed / labour force x 100 = " + jobless + " / " + labour + " x 100 = " + res.correct + ".",
        "Divide the number unemployed by the total labour force."));
      if (unemployment.length >= 50) break;
    }
    if (unemployment.length >= 50) break;
  }
  const tax: RawItem[] = [];
  for (const income of [40000, 50000, 60000, 80000, 100000, 120000, 150000, 200000, 250000, 300000]) {
    for (const rate of [5, 8, 10, 12, 15, 18, 20, 25]) {
      const amount = (income * rate) / 100;
      const res = num(amount, Math.max(100, amount / 6));
      tax.push(raw("Taxation", "EASY",
        "A worker earns Rs " + income + " and pays income tax at " + rate + "%. How much tax is paid?",
        "Rs " + res.correct, res.wrong.map((v) => "Rs " + v) as [string, string, string],
        "Tax = income x rate / 100 = " + income + " x " + rate + " / 100 = Rs " + res.correct + ".",
        "Multiply income by the tax rate and divide by 100."));
      if (tax.length >= 40) break;
    }
    if (tax.length >= 40) break;
  }
  const elasticity: RawItem[] = [];
  for (const dq of [4, 5, 6, 8, 10, 12, 15, 16, 20, 24, 25, 30]) {
    for (const dp of [2, 4, 5, 8, 10, 12, 20]) {
      const value = dq / dp;
      const res = num(value, Math.max(0.2, value / 5), "", 2);
      elasticity.push(raw("Elasticity", "STANDARD",
        "When price rises by " + dp + "%, quantity demanded falls by " + dq + "%. What is the absolute price elasticity of demand?",
        res.correct, res.wrong,
        "Elasticity = percentage change in quantity / percentage change in price = " + dq + " / " + dp + " = " + res.correct + ".",
        "Divide the percentage change in quantity by the percentage change in price."));
      if (elasticity.length >= 50) return merge([gdp, inflation, unemployment, tax, elasticity]);
    }
  }
  return merge([gdp, inflation, unemployment, tax, elasticity]);
}

interface FactRow {
  topic: string;
  term: string;
  fact: string;
}

const FACT_TABLES: Record<string, FactRow[]> = {
  PAKISTAN: [
    { topic: "Constitution", term: "1973 Constitution", fact: "it came into effect on 14 August 1973 and established a parliamentary system" },
    { topic: "Constitution", term: "Objectives Resolution", fact: "it was passed in 1949 and set the guiding principles for the constitution" },
    { topic: "Constitution", term: "Article 5", fact: "it states that loyalty to the state is the basic duty of every citizen" },
    { topic: "Constitution", term: "Article 19", fact: "it guarantees freedom of speech and expression subject to reasonable restrictions" },
    { topic: "Constitution", term: "Article 25", fact: "it guarantees equality before law and equal protection of law" },
    { topic: "Constitution", term: "Article 52", fact: "it sets the normal term of the National Assembly at five years" },
    { topic: "Constitution", term: "Article 50", fact: "it states that Parliament consists of the President and the two Houses" },
    { topic: "Constitution", term: "Senate", fact: "it gives equal representation to each province" },
    { topic: "Constitution", term: "National Assembly", fact: "its members are elected on the basis of population" },
    { topic: "Constitution", term: "Council of Common Interests", fact: "it coordinates matters shared between the federation and the provinces" },
    { topic: "Constitution", term: "National Finance Commission", fact: "it recommends how federal revenue is shared with the provinces" },
    { topic: "Constitution", term: "Eighteenth Amendment", fact: "it transferred many subjects and powers to the provinces" },
    { topic: "Constitution", term: "Supreme Court", fact: "it is the highest court and guards the constitution" },
    { topic: "Constitution", term: "Chief Election Commissioner", fact: "the office is appointed to run elections independently" },
    { topic: "Geography", term: "Indus River", fact: "it is the longest river in Pakistan and flows into the Arabian Sea" },
    { topic: "Geography", term: "Khyber Pass", fact: "it links Pakistan with Afghanistan through the Hindu Kush" },
    { topic: "Geography", term: "Thar Desert", fact: "it lies mainly in Sindh and covers a large sandy area" },
    { topic: "Geography", term: "Karakoram", fact: "this range contains K2, the highest peak in Pakistan" },
    { topic: "Geography", term: "Balochistan", fact: "it is the largest province by area" },
    { topic: "Geography", term: "Punjab", fact: "it is the most populous province of Pakistan" },
    { topic: "Geography", term: "Tarbela Dam", fact: "it is built on the Indus River and is a major source of hydropower" },
    { topic: "Geography", term: "Gwadar", fact: "it is a deep-sea port on the Arabian Sea coast of Balochistan" },
    { topic: "History", term: "Lahore Resolution", fact: "it was passed in 1940 and demanded separate states for Muslims" },
    { topic: "History", term: "Partition of Bengal", fact: "it took place in 1905 and separated Bengal into two provinces" },
    { topic: "History", term: "Simla Deputation", fact: "in 1906 Muslim leaders presented demands to the Viceroy" },
    { topic: "History", term: "Pakistan Resolution", fact: "it was presented by Maulvi Fazlul Haq at the Lahore session" },
    { topic: "History", term: "Allama Iqbal", fact: "his 1930 Allahabad Address proposed a separate Muslim state in North-West India" },
    { topic: "History", term: "Quaid-e-Azam", fact: "he served as the first Governor-General of Pakistan" },
    { topic: "History", term: "Liaquat Ali Khan", fact: "he was the first Prime Minister of Pakistan" },
    { topic: "History", term: "Independence Act 1947", fact: "it created the two independent dominions of Pakistan and India" },
    { topic: "Economy", term: "SBP", fact: "State Bank of Pakistan is the central bank that issues currency" },
    { topic: "Economy", term: "Pakistan Stock Exchange", fact: "it is the main stock market of Pakistan, based in Karachi" },
    { topic: "Economy", term: "CPEC", fact: "it is a joint infrastructure and energy corridor between Pakistan and China" },
    { topic: "Economy", term: "remittances", fact: "these are money transfers sent home by Pakistanis working abroad" },
    { topic: "Society", term: "National language", fact: "Urdu is the national language under Article 251 of the Constitution" },
    { topic: "Society", term: "Hingol National Park", fact: "it is one of the largest national parks in Pakistan, located in Balochistan" },
    { topic: "Society", term: "Shalimar Gardens", fact: "it is a Mughal garden in Lahore built during the reign of Shah Jahan" },
    { topic: "Geography", term: "Manchar Lake", fact: "it is the largest freshwater lake in Pakistan, located in Sindh" },
    { topic: "Constitution", term: "Article 38", fact: "it directs the state to promote the social and economic welfare of the people" },
    { topic: "Constitution", term: "Article 51", fact: "it provides for the National Assembly and reserves seats for women and non-Muslims" },
    { topic: "Constitution", term: "Article 59", fact: "it sets out the composition of the Senate and the election of its members" },
    { topic: "Constitution", term: "Article 175", fact: "it provides for a Supreme Court, high courts and subordinate courts" },
    { topic: "Constitution", term: "Article 176", fact: "it deals with the constitution, jurisdiction and powers of the Supreme Court" },
    { topic: "Constitution", term: "Federal Shariat Court", fact: "it can examine whether a law is repugnant to the injunctions of Islam" },
    { topic: "Constitution", term: "Provincial Assembly", fact: "it makes laws for the province and elects the Chief Minister" },
    { topic: "Constitution", term: "Governor", fact: "the President appoints this provincial representative" },
    { topic: "Constitution", term: "Chief Minister", fact: "the leader of the majority party in a Provincial Assembly holds this office" },
    { topic: "Geography", term: "Salt Range", fact: "it lies in northern Punjab between the Jhelum and Indus rivers and contains the Khewra salt mine" },
    { topic: "Geography", term: "Cholistan Desert", fact: "it lies in the Bahawalpur region of Punjab and borders the Thar Desert" },
    { topic: "Geography", term: "Hunza Valley", fact: "it is a mountainous valley in Gilgit-Baltistan known for views of Rakaposhi" },
    { topic: "Geography", term: "Saif-ul-Malook", fact: "it is an alpine lake in Kaghan Valley, Khyber Pakhtunkhwa" },
    { topic: "History", term: "Khilafat Movement", fact: "it was launched after World War I to defend the Ottoman caliphate" },
    { topic: "History", term: "Pakistan Movement", fact: "it was the political campaign for a separate Muslim homeland in South Asia" },
    { topic: "History", term: "Round Table Conferences", fact: "these talks in London in the early 1930s discussed Indian constitutional reform" },
    { topic: "History", term: "Government of India Act 1935", fact: "it introduced provincial autonomy and became a base for Pakistan's early constitutional arrangements" },
    { topic: "History", term: "Fourteen Points", fact: "these 1929 demands set out safeguards for Muslim political rights" },
    { topic: "Economy", term: "Pakistani rupee", fact: "it is the official currency of Pakistan, and its banknotes are issued by the State Bank" },
  ],
  GENERAL: [
    { topic: "World geography", term: "Equator", fact: "it is the line of 0° latitude that divides the Earth into two hemispheres" },
    { topic: "World geography", term: "Prime Meridian", fact: "it is the line of 0° longitude that passes through Greenwich" },
    { topic: "World geography", term: "Tropic of Cancer", fact: "it lies at about 23.5° north of the Equator" },
    { topic: "World geography", term: "Pacific Ocean", fact: "it is the largest and deepest ocean on Earth" },
    { topic: "World geography", term: "Sahara", fact: "it is the largest hot desert in the world, located in Africa" },
    { topic: "World geography", term: "Nile", fact: "it is a long river in Africa that flows north into the Mediterranean Sea" },
    { topic: "World geography", term: "Himalayas", fact: "this mountain range contains Mount Everest" },
    { topic: "World geography", term: "Suez Canal", fact: "it links the Mediterranean Sea with the Red Sea" },
    { topic: "World geography", term: "Panama Canal", fact: "it connects the Atlantic Ocean with the Pacific Ocean" },
    { topic: "World geography", term: "Strait of Hormuz", fact: "it connects the Persian Gulf with the Gulf of Oman" },
    { topic: "Political systems", term: "federalism", fact: "it divides powers between a national government and regional governments" },
    { topic: "Political systems", term: "parliamentary system", fact: "the head of government is the Prime Minister and is responsible to the legislature" },
    { topic: "Political systems", term: "presidential system", fact: "the President is both head of state and head of government" },
    { topic: "Political systems", term: "separation of powers", fact: "it divides authority among the legislature, executive and judiciary" },
    { topic: "Political systems", term: "bicameral legislature", fact: "it has two separate chambers or houses" },
    { topic: "Political systems", term: "universal suffrage", fact: "it gives the right to vote to all adult citizens without unfair restrictions" },
    { topic: "Climate", term: "greenhouse effect", fact: "greenhouse gases absorb and re-emit outgoing infrared radiation" },
    { topic: "Climate", term: "monsoon", fact: "it is a seasonal wind that brings heavy rain to South Asia in summer" },
    { topic: "Climate", term: "ozone layer", fact: "it absorbs much of the harmful ultraviolet radiation from the Sun" },
    { topic: "Climate", term: "El Niño", fact: "it is the warming of surface water in the central and eastern Pacific Ocean" },
    { topic: "General science", term: "water cycle", fact: "it moves water through evaporation, condensation and precipitation" },
    { topic: "General science", term: "renewable energy", fact: "it comes from sources that are naturally replaced, such as sunlight and wind" },
    { topic: "General science", term: "Photosynthesis", fact: "plants use sunlight to turn carbon dioxide and water into glucose and oxygen" },
    { topic: "World geography", term: "Mount Everest", fact: "it is the highest mountain above sea level, on the border of Nepal and China" },
    { topic: "World geography", term: "Amazon River", fact: "it carries the largest volume of water of any river and flows through South America" },
    { topic: "World geography", term: "Andes", fact: "this long mountain range runs along the western edge of South America" },
    { topic: "World geography", term: "Arctic Ocean", fact: "it is the smallest and shallowest of the world's major oceans" },
    { topic: "World geography", term: "Antarctica", fact: "it is the coldest continent and holds most of the world's fresh ice" },
    { topic: "Political systems", term: "autocracy", fact: "it places political power in the hands of one ruler or a small group" },
    { topic: "Political systems", term: "democracy", fact: "it gives citizens a regular role in choosing and removing their government" },
    { topic: "Political systems", term: "judicial review", fact: "it lets courts examine whether laws follow the constitution" },
    { topic: "Political systems", term: "civil service", fact: "it is the permanent body of officials who carry out government policy" },
    { topic: "Climate", term: "acid rain", fact: "it is rain made more acidic by gases such as sulphur dioxide and nitrogen oxides" },
    { topic: "General science", term: "evaporation", fact: "it is the change of a liquid into a gas at the surface" },
  ],
  INTERNATIONAL: [
    { topic: "United Nations", term: "UN General Assembly", fact: "it includes all member states and each state has one vote" },
    { topic: "United Nations", term: "UN Security Council", fact: "it has five permanent members with veto power and ten elected members" },
    { topic: "United Nations", term: "UNESCO", fact: "it works on education, science and culture" },
    { topic: "United Nations", term: "WHO", fact: "it coordinates international public health" },
    { topic: "United Nations", term: "UNICEF", fact: "it works for the rights and welfare of children" },
    { topic: "United Nations", term: "UNHCR", fact: "it protects refugees and helps them find durable solutions" },
    { topic: "Trade and finance", term: "WTO", fact: "it administers global trade rules and settles trade disputes" },
    { topic: "Trade and finance", term: "IMF", fact: "it gives short-term loans and advice to countries facing balance-of-payments problems" },
    { topic: "Trade and finance", term: "World Bank", fact: "it funds development projects through long-term loans and grants" },
    { topic: "Trade and finance", term: "SAARC", fact: "it is a regional organisation of South Asian countries" },
    { topic: "Diplomacy", term: "Vienna Convention", fact: "it sets out the rules on diplomatic relations and immunity" },
    { topic: "Diplomacy", term: "bilateral treaty", fact: "it is a formal agreement between two states" },
    { topic: "Diplomacy", term: "sovereignty", fact: "it means a state has supreme legal authority over its territory" },
    { topic: "United Nations", term: "International Court of Justice", fact: "it settles legal disputes between states and gives advisory opinions" },
    { topic: "United Nations", term: "UN Secretariat", fact: "it carries out the daily work of the United Nations under the Secretary-General" },
    { topic: "United Nations", term: "Universal Declaration of Human Rights", fact: "it was adopted by the UN General Assembly in 1948" },
    { topic: "Trade and finance", term: "OPEC", fact: "it is a group of oil-producing countries that coordinates petroleum policies" },
    { topic: "Trade and finance", term: "ASEAN", fact: "it is a regional organisation of South-East Asian countries" },
    { topic: "Diplomacy", term: "multilateralism", fact: "it means countries working through shared rules and institutions rather than only one-to-one deals" },
    { topic: "Diplomacy", term: "consular office", fact: "it protects the interests of a state and helps its citizens in a foreign city" },
  ],
  GOVERNANCE: [
    { topic: "Public administration", term: "accountability", fact: "it means officials must explain their decisions and accept responsibility" },
    { topic: "Public administration", term: "transparency", fact: "it means decisions and information are open to public scrutiny" },
    { topic: "Public administration", term: "rule of law", fact: "it means everyone, including officials, is subject to the same laws" },
    { topic: "Public administration", term: "meritocracy", fact: "it means appointments and rewards are based on ability and performance" },
    { topic: "Public administration", term: "e-governance", fact: "it uses information technology to deliver public services" },
    { topic: "Public administration", term: "decentralisation", fact: "it transfers authority from central to local levels" },
    { topic: "Public administration", term: "public audit", fact: "it independently checks how public money is spent" },
    { topic: "Public administration", term: "ombudsman", fact: "it investigates complaints of unfair treatment by public bodies" },
    { topic: "Public administration", term: "good governance", fact: "it is decision-making that is accountable, transparent, responsive and fair" },
    { topic: "Public administration", term: "public policy", fact: "it is the set of decisions and actions a government takes to address public problems" },
    { topic: "Public administration", term: "bureaucracy", fact: "it is the system of officials and procedures that implements public decisions" },
    { topic: "Public administration", term: "whistleblower", fact: "it is a person who reports wrongdoing inside an organisation" },
  ],
  CIVICS: [
    { topic: "Citizenship", term: "rights", fact: "these are freedoms and protections guaranteed to citizens by law" },
    { topic: "Citizenship", term: "duties", fact: "these are responsibilities citizens owe to their community and state" },
    { topic: "Citizenship", term: "constitution", fact: "it is the supreme law that structures government and protects rights" },
    { topic: "Citizenship", term: "civic participation", fact: "it means taking part in community and public affairs" },
  ],
  ENVIRONMENT: [
    { topic: "Environment", term: "biodiversity", fact: "it is the variety of species and habitats in an area" },
    { topic: "Environment", term: "deforestation", fact: "it is the permanent removal of trees from an area of forest" },
    { topic: "Environment", term: "carbon footprint", fact: "it is the total greenhouse gas emissions caused by a person or activity" },
    { topic: "Environment", term: "sustainable development", fact: "it meets present needs without preventing future generations from meeting theirs" },
    { topic: "Environment", term: "recycling", fact: "it changes used materials into new products to reduce waste and fresh resource use" },
    { topic: "Environment", term: "wetlands", fact: "these are areas such as marshes and swamps that are covered by water for all or part of the year" },
  ],
  GEOGRAPHY: [
    { topic: "Physical geography", term: "plateau", fact: "it is an area of raised land with a relatively flat top" },
    { topic: "Physical geography", term: "delta", fact: "it is land formed where a river deposits sediment as it enters a sea or lake" },
    { topic: "Physical geography", term: "glacier", fact: "it is a slow-moving mass of ice formed from compacted snow" },
    { topic: "Physical geography", term: "watershed", fact: "it is the land area whose water drains into one river system" },
    { topic: "Physical geography", term: "fault line", fact: "it is a fracture in the Earth's crust along which movement occurs" },
    { topic: "Physical geography", term: "isthmus", fact: "it is a narrow strip of land that joins two larger land areas" },
    { topic: "Physical geography", term: "peninsula", fact: "it is a piece of land surrounded by water on most sides" },
  ],
  GENERAL_KNOWLEDGE: [
    { topic: "General knowledge", term: "Olympic Games", fact: "they are international multi-sport events held every four years" },
    { topic: "General knowledge", term: "World Health Organization (WHO)", fact: "its headquarters is in Geneva and it leads international public health work" },
    { topic: "General knowledge", term: "Arabic", fact: "it is an official language of the United Nations" },
    { topic: "General knowledge", term: "Nobel Prize", fact: "it is awarded for major contributions in fields such as physics and peace" },
    { topic: "General knowledge", term: "Silk Road", fact: "it was an ancient network of trade routes linking Asia and Europe" },
    { topic: "General knowledge", term: "International Date Line", fact: "it roughly follows 180° longitude and marks where the date changes" },
    { topic: "General knowledge", term: "UNESCO World Heritage Site", fact: "it is a place listed by the United Nations for its outstanding cultural or natural value" },
    { topic: "General knowledge", term: "Commonwealth Games", fact: "these are multi-sport games held every four years for members of the Commonwealth" },
  ],
  DEVELOPMENT: [
    { topic: "Development", term: "human development index", fact: "it combines health, education and income to compare countries" },
    { topic: "Development", term: "infrastructure", fact: "it includes basic facilities such as roads, power and water supply" },
    { topic: "Development", term: "literacy rate", fact: "it is the percentage of adults who can read and write with understanding" },
    { topic: "Development", term: "poverty line", fact: "it is the minimum income considered necessary for basic needs" },
    { topic: "Development", term: "sustainable development goals", fact: "these 17 United Nations goals set targets for ending poverty and protecting the planet by 2030" },
  ],
  SCIENCE: [
    { topic: "General science", term: "Newton's first law", fact: "an object keeps its state of rest or uniform motion unless a net force acts" },
    { topic: "General science", term: "pH scale", fact: "it measures how acidic or basic a solution is from 0 to 14" },
    { topic: "General science", term: "mitosis", fact: "it is cell division that produces two genetically identical cells" },
    { topic: "General science", term: "oxidation", fact: "it is the loss of electrons or addition of oxygen in a reaction" },
    { topic: "General science", term: "sound wave", fact: "it is a longitudinal wave that needs a medium to travel" },
    { topic: "General science", term: "vaccine", fact: "it trains the immune system to recognise and fight a pathogen" },
    { topic: "General science", term: "gravity", fact: "it is the force that attracts two masses toward each other" },
    { topic: "General science", term: "electric current", fact: "it is the flow of electric charge through a conductor" },
    { topic: "General science", term: "enzyme", fact: "it is a protein that speeds up a chemical reaction in living things" },
  ],
};

export function cssFactsPool(subject: string): RawItem[] {
  const rows = FACT_TABLES[subject];
  if (!rows) return [];
  const out: RawItem[] = [];
  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const others = [1, 2, 3].map((step) => rows[(i + step) % rows.length]);
    const wrongFacts: [string, string, string] = [
      others[0].fact, others[1].fact, others[2].fact,
    ];
    const wrongTerms: [string, string, string] = [others[0].term, others[1].term, others[2].term];
    const topic = row.topic;
    out.push(raw(topic, "STANDARD", "Which statement best describes " + row.term + "?", row.fact, wrongFacts,
      "The correct statement about " + row.term + " is: " + row.fact + ".", "Match each key term with its exact role."));
    out.push(raw(topic, "STANDARD", "Which term matches this description: " + row.fact + "?", row.term, wrongTerms,
      "The description matches " + row.term + ": " + row.fact + ".", "Remember the exact name for each fact."));
  }
  return out;
}
