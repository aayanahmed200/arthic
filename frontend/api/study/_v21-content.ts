import { V21_SAMPLE_QUESTIONS } from "../../src/data/v21-sample-questions.js";
import type { PrivateStudyQuestion } from "./_sample-content.js";

const V21_ANSWERS: Record<string, { answer: string; explanation: string; takeaway: string }> = {
  "v21-lcat-001": {
    answer: "A",
    explanation: "Twenty-five per cent off leaves 4,800 × 0.75 = 3,600. The second discount applies to that reduced price: 3,600 × 0.90 = 3,240.",
    takeaway: "Apply successive percentage changes one after another, each to the new amount."
  },
  "v21-lcat-002": {
    answer: "B",
    explanation: "The outward leg takes 120 ÷ 60 = 2 hours and the return leg takes 120 ÷ 40 = 3 hours. The car covers 240 km in 5 hours, so the average speed is 240 ÷ 5 = 48 km/h.",
    takeaway: "Average speed is total distance divided by total time, never the average of the two speeds."
  },
  "v21-lcat-003": {
    answer: "C",
    explanation: "The solution contains 25% of 40 = 10 litres of acid, and adding water does not change that. For 10 litres to be 20% of the mixture, the total must be 10 ÷ 0.20 = 50 litres, so 10 litres of water are added.",
    takeaway: "When diluting, hold the amount of the solute fixed and solve for the new total."
  },
  "v21-lcat-004": {
    answer: "C",
    explanation: "If 90 students are 15% of the college, the total is 90 ÷ 0.15 = 600 students.",
    takeaway: "To recover a whole from a percentage, divide the part by the percentage as a decimal."
  },
  "v21-lcat-005": {
    answer: "C",
    explanation: "The order needs 6 × 8 = 48 machine-days of work. With four machines that is 48 ÷ 4 = 12 days.",
    takeaway: "For a fixed amount of work, machines and days are inversely proportional."
  },
  "v21-lcat-006": {
    answer: "C",
    explanation: "14 of 40 students chose chemistry: 14 ÷ 40 = 0.35, or 35%.",
    takeaway: "Percentage of a group is the part divided by the whole, multiplied by 100."
  },
  "v21-lcat-007": {
    answer: "B",
    explanation: "With “neither … nor”, the verb agrees with the subject nearer to it. “Technicians” is plural, so “were” is correct.",
    takeaway: "In a neither/nor pair, the nearer subject decides the verb."
  },
  "v21-lcat-008": {
    answer: "B",
    explanation: "The opening phrase describes the person walking, so the subject that follows the comma must be that person. Only “Sara” can be walking to the laboratory.",
    takeaway: "A modifying phrase must sit next to the noun it actually describes."
  },
  "v21-lcat-009": {
    answer: "A",
    explanation: "The report names problems but examines none of them, so the work was done quickly and without depth. “Cursory” means hasty and superficial.",
    takeaway: "Let the rest of the sentence define the word rather than reaching for a familiar association."
  },
  "v21-lcat-010": {
    answer: "B",
    explanation: "Attendance rose in the same month that two large employers moved their shifts to seven o'clock. That change alone could account for more people passing the doors, so the earlier opening hour is not established as the cause.",
    takeaway: "When two changes occur together, an association with one of them is not proof of cause."
  },
  "v21-lcat-011": {
    answer: "A",
    explanation: "“Only students who have cleared the test may enter” makes being a student and clearing the test conditions of entry. Maya entered, so she must have cleared it.",
    takeaway: "“Only P may Q” means anyone who does Q must satisfy P; it does not say that satisfying P is enough on its own."
  },
  "v21-lcat-012": {
    answer: "C",
    explanation: "The list is built from “to” plus a verb: to draft, to test, to analyse. “To analyse results” is the only option that keeps that pattern.",
    takeaway: "Items joined in a list must share the same grammatical form."
  },

  "v21-net-001": {
    answer: "A",
    explanation: "For x² − 7x + 10 = 0, the sum of roots is 7 and the product is 10. Then 1/α + 1/β = (α + β)/(αβ) = 7/10.",
    takeaway: "Rewrite sums of reciprocals as the sum of roots divided by the product of roots."
  },
  "v21-net-002": {
    answer: "C",
    explanation: "log₂ 32 = 5 because 2⁵ = 32, and log₃ 27 = 3 because 3³ = 27. Their sum is 8.",
    takeaway: "Evaluate each logarithm by asking what power of the base gives the argument."
  },
  "v21-net-003": {
    answer: "C",
    explanation: "Differentiating gives f′(x) = 3x² − 3. At x = 2 that is 3(4) − 3 = 9.",
    takeaway: "Differentiate first, then substitute the value of x."
  },
  "v21-net-004": {
    answer: "B",
    explanation: "The order of the three students does not matter, so this is 8C3 = (8 × 7 × 6)/(3 × 2 × 1) = 56.",
    takeaway: "Use combinations when selection order does not distinguish the outcomes."
  },
  "v21-net-005": {
    answer: "B",
    explanation: "The vertical component of the velocity is 20 sin 30° = 10 m/s. Maximum height is v²/(2g) = 100 ÷ 20 = 5 m.",
    takeaway: "For maximum height, only the vertical component of velocity matters."
  },
  "v21-net-007": {
    answer: "C",
    explanation: "The kinetic energy gained equals ½mv² = ½ × 2 × 10² = 100 J, since it started from rest.",
    takeaway: "The work–energy principle lets you use ½mv² directly when the object starts from rest."
  },
  "v21-net-008": {
    answer: "B",
    explanation: "Moles = mass ÷ molar mass = 4 ÷ 40 = 0.1 mol.",
    takeaway: "Convert grams to moles by dividing by the molar mass in g/mol."
  },
  "v21-net-010": {
    answer: "C",
    explanation: "Potassium is +1 and oxygen is −2. With two potassium and seven oxygen, the total is +2 − 14 = −12, so the two chromium atoms must contribute +12, giving +6 each.",
    takeaway: "Balance the known oxidation numbers so the compound sums to zero."
  },
  "v21-net-011": {
    answer: "B",
    explanation: "Each binary digit stands for a power of two, reading from the left: 1011₂ = 1(8) + 0(4) + 1(2) + 1(1) = 11.",
    takeaway: "Add the place values of the positions holding a 1."
  },
  "v21-net-012": {
    answer: "C",
    explanation: "The loop runs for i = 1, 2, 3 and adds 1, 4 and 9 to x, giving 14.",
    takeaway: "range(1, 4) stops before 4, so the loop body runs three times."
  },
  "v21-net-013": {
    answer: "C",
    explanation: "Five numbers with a mean of 12 total 60. The four that remain have a mean of 11, so they total 44. The removed number is 60 − 44 = 16.",
    takeaway: "Turn a mean into a total by multiplying it by the number of values."
  },
  "v21-net-014": {
    answer: "B",
    explanation: "With uniform deceleration the average speed is (20 + 0) ÷ 2 = 10 m/s. Over 4 s the car covers 10 × 4 = 40 m.",
    takeaway: "For uniform acceleration, distance is average speed multiplied by time."
  },

  "v21-css-001": {
    answer: "B",
    explanation: "The Constituent Assembly passed the Objectives Resolution in March 1949, before the first constitution was framed.",
    takeaway: "The Objectives Resolution (1949) precedes the 1956 Constitution and shaped later constitutional principles."
  },
  "v21-css-002": {
    answer: "B",
    explanation: "Pakistan's first constitution came into force in 1956, nine years after independence.",
    takeaway: "1956 is the first constitution; 1962 and 1973 are later ones."
  },
  "v21-css-003": {
    answer: "A",
    explanation: "The Indus Waters Treaty of 1960 between Pakistan and India was mediated with the good offices of the World Bank.",
    takeaway: "The World Bank brokered the 1960 Indus Waters Treaty and remained involved in later disputes over it."
  },
  "v21-css-004": {
    answer: "A",
    explanation: "The Organisation of Islamic Cooperation is headquartered in Jeddah, Saudi Arabia.",
    takeaway: "Distinguish OIC (Jeddah) from the Arab League (Cairo) and the UN (New York)."
  },
  "v21-css-005": {
    answer: "A",
    explanation: "The SAARC secretariat is based in Kathmandu, Nepal.",
    takeaway: "SAARC's permanent secretariat has been in Kathmandu since the organisation was founded in 1985."
  },
  "v21-css-006": {
    answer: "A",
    explanation: "The Security Council has five permanent members — China, France, Russia, the United Kingdom and the United States — alongside ten elected members.",
    takeaway: "Five permanent, ten elected: fifteen in total."
  },
  "v21-css-007": {
    answer: "A",
    explanation: "Pakistan joined the United Nations in September 1947, shortly after independence.",
    takeaway: "Pakistan was among the early post-independence members, joining in 1947."
  },
  "v21-css-008": {
    answer: "A",
    explanation: "The idiom comes from soldiers biting on a bullet during surgery without anaesthetic, so it means facing something painful and enduring it.",
    takeaway: "Idioms are best read through their origin: endurance, not recklessness."
  },
  "v21-css-009": {
    answer: "A",
    explanation: "The object (“the proposal”) becomes the subject, the verb becomes “was rejected”, and the original subject moves into a “by” phrase.",
    takeaway: "Passive voice = object + correct form of “be” + past participle (+ by + agent)."
  },
  "v21-css-010": {
    answer: "B",
    explanation: "Every file in the cabinet is confidential, and no confidential file may leave the room. Combining the two statements covers every file in the cabinet.",
    takeaway: "Chain universal statements: if all A are B and no B are C, then no A are C."
  },
  "v21-css-011": {
    answer: "A",
    explanation: "The argument treats a fall in traffic as evidence about the toll. That only works if nothing else in February could have reduced traffic, which is exactly what the argument assumes.",
    takeaway: "A causal claim from two events assumes no other explanation is at work."
  },
  "v21-css-012": {
    answer: "B",
    explanation: "The increase is 300,000 − 250,000 = 50,000. As a share of the original 250,000 that is 0.20, or 20%.",
    takeaway: "Percentage change is measured against the original value, not the new one."
  },

  "v21-mdcat-001": {
    answer: "B",
    explanation: "The pulmonary veins return oxygenated blood from the lungs to the left atrium. The pulmonary artery carries deoxygenated blood away from the heart to the lungs.",
    takeaway: "Pulmonary arteries carry deoxygenated blood; pulmonary veins carry oxygenated blood."
  },
  "v21-mdcat-002": {
    answer: "B",
    explanation: "Glycolysis takes place in the cytoplasm, and no organelle is required. The later stages of aerobic respiration occur in the mitochondria.",
    takeaway: "Glycolysis is cytoplasmic; the Krebs cycle and electron transport chain are mitochondrial."
  },
  "v21-mdcat-003": {
    answer: "C",
    explanation: "A normal human somatic cell is diploid with 46 chromosomes, arranged as 23 pairs. Gametes carry 23.",
    takeaway: "Somatic cells are diploid (46); gametes are haploid (23)."
  },
  "v21-mdcat-004": {
    answer: "A",
    explanation: "Vitamin A is required to make rhodopsin, the light-sensitive pigment in rod cells, so its deficiency impairs vision in dim light.",
    takeaway: "Night blindness is the classic sign of vitamin A deficiency."
  },
  "v21-mdcat-005": {
    answer: "B",
    explanation: "Filtration occurs in the renal corpuscle, where blood pressure forces water and small solutes through the glomerular capillaries into Bowman's capsule.",
    takeaway: "The glomerulus filters; the tubules that follow reabsorb and secrete."
  },
  "v21-mdcat-006": {
    answer: "C",
    explanation: "H₂SO₄ contains 2(1) + 32 + 4(16) = 2 + 32 + 64 = 98 g/mol.",
    takeaway: "Molar mass is the sum of the atomic masses, each multiplied by its subscript."
  },
  "v21-mdcat-007": {
    answer: "B",
    explanation: "The molar mass of CO₂ is 12 + 2(16) = 44 g/mol, so 22 g is 22 ÷ 44 = 0.5 mol.",
    takeaway: "Divide the given mass by the molar mass to obtain moles."
  },
  "v21-mdcat-008": {
    answer: "B",
    explanation: "At 25 °C, a neutral solution has equal hydrogen and hydroxide ion concentrations of 10⁻⁷ mol dm⁻³, so pH = 7.",
    takeaway: "Neutral means [H⁺] = [OH⁻], which gives pH 7 at 25 °C."
  },
  "v21-mdcat-009": {
    answer: "C",
    explanation: "Power is the rate of doing work and is measured in watts, where one watt is one joule per second.",
    takeaway: "A watt is a joule per second; the joule itself is a unit of energy."
  },
  "v21-mdcat-010": {
    answer: "C",
    explanation: "Speed is constant but the direction changes continuously, so there is a centripetal acceleration directed towards the centre of the circle.",
    takeaway: "Uniform circular motion has constant speed but non-zero, inward acceleration."
  },
  "v21-mdcat-011": {
    answer: "A",
    explanation: "Work is Fd cos θ, and cos 90° = 0, so a force at right angles to the displacement does no work.",
    takeaway: "Only the component of force along the displacement does work."
  },
  "v21-mdcat-012": {
    answer: "B",
    explanation: "The rule is: stored above 4 °C implies discarded within 24 hours. Its contrapositive is that not being discarded within 24 hours implies the sample was not stored above 4 °C.",
    takeaway: "From P implies Q you may conclude not Q implies not P, and nothing more."
  },
};

export const V21_PRIVATE_QUESTIONS: PrivateStudyQuestion[] = V21_SAMPLE_QUESTIONS.map((question) => {
  const details = V21_ANSWERS[question.id];
  if (!details) throw new Error("Missing private answer details for " + question.id);
  return { ...question, ...details };
});

if (Object.keys(V21_ANSWERS).length !== V21_SAMPLE_QUESTIONS.length) {
  throw new Error("V21 question and answer counts do not match.");
}
