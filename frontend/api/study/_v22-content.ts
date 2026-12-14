import { V22_SAMPLE_QUESTIONS } from "../../src/data/v22-sample-questions.js";
import type { PrivateStudyQuestion } from "./_sample-content.js";

const V22_ANSWERS: Record<string, { answer: string; explanation: string; takeaway: string }> = {
  "v22-lcat-001": {
    answer: "A",
    explanation: "The cut applies to the raised amount. Take an original budget of 100: the rise brings it to 120, and 20% off 120 leaves 96, which is 4% below the start.",
    takeaway: "A rise and a fall of the same percentage never cancel out, because the fall works on the larger amount.",
  },
  "v22-lcat-002": {
    answer: "C",
    explanation: "The pipe adds 1/6 of the tank each hour and the drain removes 1/9. The net rate is 1/6 − 1/9 = 1/18 of the tank each hour, so filling takes 18 hours.",
    takeaway: "Add rates, not times: work out the fraction each pipe moves in one hour.",
  },
  "v22-lcat-003": {
    answer: "B",
    explanation: "The five scores are 70, 70, 85, 85 and 85. They total 395, and 395 ÷ 5 = 79.",
    takeaway: "When groups differ in size, weight each average by how many scores it holds.",
  },
  "v22-lcat-004": {
    answer: "C",
    explanation: "The ratio has 3 + 5 = 8 parts, and 96 ÷ 8 = 12 students per part. Girls take 5 parts: 5 × 12 = 60.",
    takeaway: "Divide the total by the number of parts before you multiply by the part you want.",
  },
  "v22-lcat-005": {
    answer: "C",
    explanation: "The gaps are 4, 6, 8 and 10, each one larger by 2, so the next gap is 12 and 30 + 12 = 42.",
    takeaway: "When the steps grow by a fixed amount, extend the step, not the term.",
  },
  "v22-lcat-006": {
    answer: "A",
    explanation: "84 ÷ 3 = 28 and 84 ÷ 4 = 21, so both divisions are whole. 92 and 118 fail the digit test for 3, and 114 ÷ 4 leaves a remainder of 2.",
    takeaway: "A number divides by 3 when its digits add to a multiple of 3, and by 4 when its last two digits do.",
  },
  "v22-lcat-007": {
    answer: "B",
    explanation: "Only the second sentence names the giver and the receiver. In the others “she” and “her” could point at either person, so the reader cannot tell who got the notes.",
    takeaway: "If a pronoun could name two people, replace it with the name.",
  },
  "v22-lcat-008": {
    answer: "A",
    explanation: "“If you cannot attend” says “in the event that ... is not able to be attended by you” in five words. The other revisions keep the long passive wording or add a redundant “it”.",
    takeaway: "Prefer the short, direct verb: “if you cannot attend” beats “in the event that ... is not able to be attended by you”.",
  },
  "v22-lcat-009": {
    answer: "B",
    explanation: "The study shows a link in one group of students. It does not show that the notes caused the scores, and it says nothing about other subjects or about requiring notebooks.",
    takeaway: "A link between two things is not proof that one caused the other.",
  },
  "v22-lcat-010": {
    answer: "C",
    explanation: "Two sentences and no raise show that the praise was small and short of enthusiasm, which is what “tepid” means here.",
    takeaway: "Read the words around the word: they decide which meaning fits.",
  },
  "v22-lcat-011": {
    answer: "B",
    explanation: "Students who chose the club may already have liked reading and read more in any case, so the club is not the only explanation. A longer library opening would affect both groups, so it leaves the comparison intact.",
    takeaway: "Ask who opted in: volunteers often differ from the group they are compared with.",
  },
  "v22-lcat-012": {
    answer: "A",
    explanation: "“Only” limits the word that follows it. Before “the teacher” it means the teacher and nobody else; in the other sentences it limits the action, the papers or the time.",
    takeaway: "Put “only” directly before the word it limits.",
  },

  "v22-net-001": {
    answer: "B",
    explanation: "One real root means the discriminant is zero: k² − 4(1)(9) = 0, so k² = 36. The positive value is 6.",
    takeaway: "Count the roots from b² − 4ac: zero gives one root, positive gives two, negative gives none.",
  },
  "v22-net-002": {
    answer: "B",
    explanation: "Adding logarithms multiplies the numbers they describe: 8 × 125 = 1,000, and log₁₀ 1,000 = 3.",
    takeaway: "log a + log b = log ab, so add logs by multiplying their arguments.",
  },
  "v22-net-003": {
    answer: "A",
    explanation: "In order the numbers are 3, 7, 7, 9 and 14. The middle one of five values is the third, which is 7. Their mean is 8, which the question does not ask for.",
    takeaway: "Sort the values first, then take the middle one; the median is not the mean.",
  },
  "v22-net-004": {
    answer: "C",
    explanation: "Pair the numbers from the ends: 1 with 20, 2 with 19, and so on. There are 10 pairs, each adding to 21, so the sum is 10 × 21 = 210. The same result comes from n(n + 1)/2 with n = 20.",
    takeaway: "For consecutive numbers, pair the ends: 1 with 20, 2 with 19, and so on.",
  },
  "v22-net-005": {
    answer: "B",
    explanation: "A dropped stone has no starting speed, so s = ½gt². With s = 45 m and g = 10 m/s², 45 = 5t², which gives t² = 9 and t = 3 s. The mass of the stone does not enter the calculation.",
    takeaway: "For a drop from rest, the distance grows with the square of the time.",
  },
  "v22-net-006": {
    answer: "C",
    explanation: "Resistances in series add: 1 + 5 = 6 Ω. The current is V ÷ R = 12 ÷ 6 = 2 A, and the same current passes through both resistors.",
    takeaway: "Series resistances add, and one current runs through all of them.",
  },
  "v22-net-007": {
    answer: "B",
    explanation: "Momentum before the collision is 2 × 3 = 6 kg m/s and none is lost. After they stick together, 6 = (2 + 4) × v, so v = 1 m/s.",
    takeaway: "In a collision where the bodies stick, share the total momentum over the combined mass.",
  },
  "v22-net-008": {
    answer: "A",
    explanation: "Work is force times distance along the force: 10 N × 10 m = 100 J. The mass would only matter if you needed the acceleration.",
    takeaway: "Work needs force and distance; the mass is not part of it.",
  },
  "v22-net-009": {
    answer: "D",
    explanation: "Diluting 10 mL to 100 mL lowers the concentration tenfold, from 0.1 to 0.01 mol/L. Hydrochloric acid is strong, so [H⁺] = 0.01 = 10⁻² and pH = 2.",
    takeaway: "Each tenfold dilution moves a strong acid one pH step closer to 7.",
  },
  "v22-net-010": {
    answer: "C",
    explanation: "One mole of oxygen needs two moles of hydrogen, so oxygen runs out first and hydrogen is left over. Each mole of oxygen gives two moles of water, so 2 mol of water forms.",
    takeaway: "Find the reagent that runs out first; it sets the amount of product.",
  },
  "v22-net-011": {
    answer: "C",
    explanation: "n takes the values 3, 6, 9 and then 12. The loop stops only when the test fails, so the first value that fails, 12, is the one printed.",
    takeaway: "A while loop finishes the step that breaks its test before it exits.",
  },
  "v22-net-012": {
    answer: "C",
    explanation: "The negation of “both are true” is “at least one is false”, which is (not a) or (not b). Option A fails when only one of them is false.",
    takeaway: "Negating an “and” turns it into an “or” and negates each part.",
  },

  "v22-css-001": {
    answer: "C",
    explanation: "The President is chosen by an electoral college made of the members of both Houses of Parliament and of the four provincial assemblies.",
    takeaway: "The President is chosen indirectly, by elected members and not by voters.",
  },
  "v22-css-002": {
    answer: "B",
    explanation: "The amendment removed the concurrent list and passed subjects such as education and health to the provinces.",
    takeaway: "The 18th Amendment moved powers from the centre to the provinces.",
  },
  "v22-css-003": {
    answer: "C",
    explanation: "Every province holds the same number of general seats in the Senate, which is why it is called the house of the federating units. Population decides the National Assembly instead.",
    takeaway: "Population decides the National Assembly; equality decides the Senate.",
  },
  "v22-css-004": {
    answer: "D",
    explanation: "The International Court of Justice hears cases that states bring against each other. The Security Council deals with threats to peace, and the General Assembly debates and recommends.",
    takeaway: "The Court hears states; the Security Council acts on peace and security.",
  },
  "v22-css-005": {
    answer: "B",
    explanation: "The 1944 conference created the International Monetary Fund and the International Bank for Reconstruction and Development, which became the core of the World Bank.",
    takeaway: "The IMF and the World Bank were both born at Bretton Woods in 1944.",
  },
  "v22-css-006": {
    answer: "A",
    explanation: "A demarche is a formal message from one government to another, often a protest or a request. It is not a treaty and carries no legal force of its own.",
    takeaway: "A demarche is a formal message, not an agreement.",
  },
  "v22-css-007": {
    answer: "C",
    explanation: "The original sets popularity against cost, and cost is what stopped the plan. Option C keeps both ideas and the contrast; the others drop the popularity, drop the cost, or reverse one of them.",
    takeaway: "Keep every idea and the contrast when you restate a sentence.",
  },
  "v22-css-008": {
    answer: "B",
    explanation: "A comma alone cannot join two complete statements; that fault is a comma splice. A semicolon joins them correctly.",
    takeaway: "Two complete statements need a full stop, a semicolon, or a joining word.",
  },
  "v22-css-009": {
    answer: "B",
    explanation: "Leaving out the figures that mattered makes the report incomplete. “Exhaustive” and “reliable” say the opposite, and “verbose” means too wordy, not missing.",
    takeaway: "Let the second half of the sentence choose the word.",
  },
  "v22-css-010": {
    answer: "C",
    explanation: "The gaps are 5, 7, 9 and 11, each one larger by 2, so the next gap is 13 and 35 + 13 = 48.",
    takeaway: "Check the gaps before you guess the rule.",
  },
  "v22-css-011": {
    answer: "B",
    explanation: "The red flowers are the bridge: they are flowers, they are red, and every red thing in the garden reflects light. So some flowers in the garden reflect light. The other options claim more than the two statements give.",
    takeaway: "Use the shared term to carry a property from one group to the other.",
  },
  "v22-css-012": {
    answer: "B",
    explanation: "The remaining share is 100% − 60% − 25% = 15%, and 15% of 200 is 30 people.",
    takeaway: "Find the missing share first, then apply it to the total.",
  },

  "v22-mdcat-001": {
    answer: "A",
    explanation: "Closed stomata stop gas exchange, so carbon dioxide cannot enter the leaf and photosynthesis slows. Light is still absorbed and the roots still take up water.",
    takeaway: "Stomata control gas exchange, so closing them limits the carbon dioxide for photosynthesis.",
  },
  "v22-mdcat-002": {
    answer: "C",
    explanation: "The cross gives AA, Aa, aA and aa in equal numbers, so one offspring in four is aa and shows the recessive trait.",
    takeaway: "A 3 : 1 result in the offspring means three-quarters show the dominant trait.",
  },
  "v22-mdcat-003": {
    answer: "A",
    explanation: "Blood leaves the heart in arteries, passes through capillaries where exchange happens, and returns in veins.",
    takeaway: "Arteries carry blood away from the heart; veins bring it back.",
  },
  "v22-mdcat-004": {
    answer: "D",
    explanation: "At saturation every active site is busy, so extra substrate has to wait. Adding more enzyme, not more substrate, raises the rate from that point.",
    takeaway: "Saturation means the enzyme, not the substrate, is now the limit.",
  },
  "v22-mdcat-005": {
    answer: "B",
    explanation: "Divide each percentage by its atomic mass: C 40 ÷ 12 = 3.3, H 6.7 ÷ 1 = 6.7, O 53.3 ÷ 16 = 3.3. Dividing by the smallest gives 1 : 2 : 1, so the formula is CH₂O.",
    takeaway: "Turn percentages into a mole ratio, then divide by the smallest number.",
  },
  "v22-mdcat-006": {
    answer: "C",
    explanation: "Each formula unit gives 2 Al³⁺ ions and 3 SO₄²⁻ ions, so one mole gives five moles of ions in total.",
    takeaway: "Count the ions inside the formula before you count the moles.",
  },
  "v22-mdcat-007": {
    answer: "A",
    explanation: "The salt's anion takes up the added hydrogen ions, so the free hydrogen ion concentration hardly moves and the pH stays near its buffer value.",
    takeaway: "A buffer absorbs small additions of acid or base and holds the pH.",
  },
  "v22-mdcat-008": {
    answer: "B",
    explanation: "Two hydrogens give +2 and four oxygens give −8. A neutral molecule adds to zero, so sulfur is +6.",
    takeaway: "Set the known oxidation numbers against the total charge of the species.",
  },
  "v22-mdcat-009": {
    answer: "B",
    explanation: "Power is I²R = 3² × 4 = 36 W. The same answer comes from V = IR = 12 V and V × I = 36 W.",
    takeaway: "Use P = I²R when you know the current, and P = V²/R when you know the voltage.",
  },
  "v22-mdcat-010": {
    answer: "A",
    explanation: "In parallel, 1/R = 1/6 + 1/3 = 1/2, so R = 2 Ω. A parallel pair always has less resistance than its smallest resistor.",
    takeaway: "A parallel combination is always smaller than its smallest resistor.",
  },
  "v22-mdcat-011": {
    answer: "C",
    explanation: "Every sample on bench B is in tray A, and nothing in tray A has been tested, so nothing on bench B has been tested either.",
    takeaway: "Move from the smaller group to the larger one, then apply the rule.",
  },
  "v22-mdcat-012": {
    answer: "C",
    explanation: "Twelve hours holds four steps of three hours, so the mass doubles four times: 5 × 2⁴ = 5 × 16 = 80 mg.",
    takeaway: "Count the doublings first, then raise 2 to that power.",
  },
};

export const V22_PRIVATE_QUESTIONS: PrivateStudyQuestion[] = V22_SAMPLE_QUESTIONS.map((question) => {
  const details = V22_ANSWERS[question.id];
  if (!details) throw new Error("Missing private answer details for " + question.id);
  return { ...question, ...details };
});

if (Object.keys(V22_ANSWERS).length !== V22_SAMPLE_QUESTIONS.length) {
  throw new Error("V22 question and answer counts do not match.");
}
