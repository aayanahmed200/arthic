import { q, type V23Difficulty, type V23Question } from "./v23-bank-helpers.js";

const items: V23Question[] = [];
let lcatSeq = 0;
let netSeq = 0;

function lq(subject: string, topic: string, diff: V23Difficulty, prompt: string, correct: string, wrong: [string, string, string], explanation: string, takeaway: string): void {
  lcatSeq += 1;
  items.push(q("v23-lcat-" + String(lcatSeq).padStart(3, "0"), "LCAT", subject, topic, diff, prompt, correct, wrong, explanation, takeaway));
}
function nq(subject: string, topic: string, diff: V23Difficulty, prompt: string, correct: string, wrong: [string, string, string], explanation: string, takeaway: string): void {
  netSeq += 1;
  items.push(q("v23-net-" + String(netSeq).padStart(3, "0"), "NET", subject, topic, diff, prompt, correct, wrong, explanation, takeaway));
}
function lmath(topic: string, diff: V23Difficulty, prompt: string, correct: string, wrong: [string, string, string], explanation: string, takeaway: string): void {
  lq("MATH", topic, diff, prompt, correct, wrong, explanation, takeaway);
}
function nmath(topic: string, diff: V23Difficulty, prompt: string, correct: string, wrong: [string, string, string], explanation: string, takeaway: string): void {
  nq("MATH", topic, diff, prompt, correct, wrong, explanation, takeaway);
}
function nphy(topic: string, diff: V23Difficulty, prompt: string, correct: string, wrong: [string, string, string], explanation: string, takeaway: string): void {
  nq("PHY", topic, diff, prompt, correct, wrong, explanation, takeaway);
}

/* ------------------------------------------------------------------ LCAT */
// 45 quantitative items.
for (const item of [
  ["A library has 240 members. 35% of them are under 18. How many members are under 18?", "84", ["74", "96", "105"], "240 × 0.35 = 84.", "Turn the percentage into a decimal, then multiply by the whole."],
  ["A jacket costs Rs 3,200. Its price is cut by 15%. What is the sale price?", "Rs 2,720", ["Rs 2,560", "Rs 2,880", "Rs 3,040"], "The discount is 15% of 3,200 = 480, so the sale price is 3,200 − 480 = 2,720.", "Subtract the discount from the original price, or multiply by 85%."],
  ["In a class of 50 students, 18 walk to college. What percentage of the class walks?", "36%", ["18%", "32%", "42%"], "18 ÷ 50 = 0.36, which is 36%.", "Part divided by whole, then multiply by 100."],
  ["A phone bill rises from Rs 2,400 to Rs 2,760. What is the percentage increase?", "15%", ["12%", "18%", "360%"], "The rise is 360. Then 360 ÷ 2,400 = 0.15, or 15%.", "Percentage change compares the change with the original amount."],
  ["A candidate scores 72 marks out of 90. What percentage is that?", "80%", ["72%", "78%", "85%"], "72 ÷ 90 = 0.8, which is 80%.", "Use marks scored divided by total marks."],
] as const) lmath("Percentages", "EASY", item[0], item[1], [item[2][0], item[2][1], item[2][2]], item[3], item[4]);

for (const item of [
  ["A school divides 720 books between two classes in the ratio 4 : 5. How many books does the larger share get?", "400", ["320", "360", "450"], "There are 4 + 5 = 9 parts, and 720 ÷ 9 = 80 per part. The larger share is 5 × 80 = 400.", "Add the ratio parts, find one part, then multiply."],
  ["A recipe mixes flour and sugar in the ratio 5 : 2. If 750 g of flour is used, how much sugar is needed?", "300 g", ["250 g", "350 g", "420 g"], "750 ÷ 5 = 150 g per part, so sugar is 2 × 150 = 300 g.", "Divide by the part you know to get one part."],
  ["On a map, 2 cm represents 9 km. What distance does 6.5 cm represent?", "29.25 km", ["27 km", "29 km", "31.5 km"], "Each centimetre is 4.5 km, so 6.5 × 4.5 = 29.25 km.", "Find the value of one unit before multiplying."],
  ["Rs 1,800 is shared among A, B and C in the ratio 1 : 2 : 3. How much does C receive?", "Rs 900", ["Rs 300", "Rs 600", "Rs 1,200"], "The ratio has 6 parts, so one part is 1,800 ÷ 6 = 300. C gets 3 × 300 = 900.", "Use the total number of parts for the whole amount."],
  ["A team has 14 boys and 21 girls. What is the ratio of boys to girls in its simplest form?", "2 : 3", ["3 : 2", "14 : 21", "7 : 10"], "Both 14 and 21 divide by 7, giving 2 : 3.", "Divide each side of a ratio by their common factor."],
] as const) lmath("Ratios", "EASY", item[0], item[1], [item[2][0], item[2][1], item[2][2]], item[3], item[4]);

for (const item of [
  ["The mean of five numbers is 28. Four of them are 20, 31, 25 and 35. What is the fifth number?", "29", ["26", "28", "31"], "The total must be 5 × 28 = 140. The four known numbers add to 111, so the fifth is 140 − 111 = 29.", "Use the mean to find the total first."],
  ["A car covers 150 km in 2.5 hours. What is its average speed?", "60 km/h", ["55 km/h", "65 km/h", "375 km/h"], "Average speed is 150 ÷ 2.5 = 60 km/h.", "Average speed equals total distance divided by total time."],
  ["A student scores 65, 72, 84 and 58 on four tests. What score is needed on the fifth test for a mean of 72?", "81", ["76", "79", "83"], "A mean of 72 over five tests needs 360 marks. The first four total 279, so 360 − 279 = 81.", "Multiply the target mean by the number of values to find the needed total."],
  ["The mean of six observations is 15. If the observation 20 is removed, what is the mean of the remaining five?", "14", ["13.5", "14.5", "15"], "The six values total 90. Removing 20 leaves 70 over five values, and 70 ÷ 5 = 14.", "Remove the value from both the total and the count."],
  ["The average of three consecutive even numbers is 26. What is the largest of the three numbers?", "28", ["26", "27", "30"], "The middle even number is 26, so the three numbers are 24, 26 and 28.", "For evenly spaced values, the mean is the middle value."],
] as const) lmath("Averages", "STANDARD", item[0], item[1], [item[2][0], item[2][1], item[2][2]], item[3], item[4]);

for (const item of [
  ["A train covers 360 km in 4 hours. At the same speed, how long will it take to cover 540 km?", "6 hours", ["5 hours", "6.5 hours", "7 hours"], "The speed is 360 ÷ 4 = 90 km/h. Then 540 ÷ 90 = 6 hours.", "Find the rate first, then divide the new distance by it."],
  ["A cyclist rides at 18 km/h for 40 minutes. What distance does the cyclist cover?", "12 km", ["10 km", "14 km", "18 km"], "40 minutes is 2/3 of an hour, so 18 × 2/3 = 12 km.", "Convert minutes to hours before using distance = speed × time."],
  ["A bus leaves at 07:40 and reaches its stop at 10:25. How long is the journey?", "2 hours 45 minutes", ["2 hours 35 minutes", "2 hours 55 minutes", "3 hours 15 minutes"], "From 07:40 to 10:00 is 2 hours 20 minutes, plus 25 minutes gives 2 hours 45 minutes.", "Count to the next full hour, then add the remaining minutes."],
  ["Two cars start 260 km apart and drive toward each other at 55 km/h and 45 km/h. After how long do they meet?", "2 hours 36 minutes", ["2 hours 20 minutes", "2 hours 30 minutes", "3 hours 10 minutes"], "Their closing speed is 55 + 45 = 100 km/h. They meet after 260 ÷ 100 = 2.6 hours, which is 2 hours 36 minutes.", "When two objects move toward each other, add their speeds."],
  ["A runner completes an 800 m race in 2 minutes 40 seconds. What is the average speed in metres per second?", "5 m/s", ["4 m/s", "5.5 m/s", "8 m/s"], "2 minutes 40 seconds is 160 seconds, and 800 ÷ 160 = 5 m/s.", "Use seconds for speed in metres per second."],
] as const) lmath("Speed, distance and time", "STANDARD", item[0], item[1], [item[2][0], item[2][1], item[2][2]], item[3], item[4]);

for (const item of [
  ["Six workers build a wall in 10 days. How many days will 15 workers take at the same rate?", "4 days", ["3 days", "5 days", "25 days"], "The work needs 6 × 10 = 60 worker-days. With 15 workers, 60 ÷ 15 = 4 days.", "For a fixed job, workers and days are inversely proportional."],
  ["A tap fills a tank in 8 hours and a drain empties it in 12 hours. With both open, how long does it take to fill an empty tank?", "24 hours", ["4 hours", "20 hours", "30 hours"], "In one hour the tap fills 1/8 and the drain removes 1/12, leaving 1/8 − 1/12 = 1/24 of the tank.", "Combine rates as fractions of the whole job per hour."],
  ["A machine makes 180 parts in 15 minutes. At the same rate, how many parts does it make in one hour?", "720", ["540", "600", "900"], "15 minutes goes into 60 minutes four times, so 180 × 4 = 720 parts.", "Scale the output by the same factor as the time."],
  ["If 8 notebooks cost Rs 1,200, what do 12 such notebooks cost?", "Rs 1,800", ["Rs 1,600", "Rs 1,750", "Rs 2,100"], "One notebook costs 1,200 ÷ 8 = Rs 150, so 12 cost 12 × 150 = Rs 1,800.", "Find the cost of one item when the price is proportional."],
  ["Four editors proofread 240 pages in 3 days. At the same rate, how many pages can six editors proofread in 2 days?", "240 pages", ["180 pages", "300 pages", "360 pages"], "One editor does 240 ÷ (4 × 3) = 20 pages a day. Six editors for two days do 6 × 2 × 20 = 240 pages.", "Find the output per worker per day first."],
] as const) lmath("Work rate", "STANDARD", item[0], item[1], [item[2][0], item[2][1], item[2][2]], item[3], item[4]);

for (const item of [
  ["If 5x − 7 = 38, what is the value of x?", "9", ["7", "8", "11"], "Add 7 to both sides: 5x = 45, so x = 9.", "Undo addition or subtraction before division."],
  ["Solve the pair 2x + 3y = 19 and x − y = 2. What is x?", "5", ["3", "4", "6"], "From x − y = 2, x = y + 2. Substitution gives 2y + 4 + 3y = 19, so y = 3 and x = 5.", "Use one equation to express a variable, then substitute."],
  ["If y = 3x² − 4x + 1, what is y when x = 3?", "16", ["14", "18", "27"], "Substitute: 3(9) − 4(3) + 1 = 27 − 12 + 1 = 16.", "Substitute carefully and follow the order of operations."],
  ["The sum of three consecutive integers is 84. What is the smallest integer?", "27", ["26", "28", "29"], "Let them be n, n+1 and n+2. Then 3n + 3 = 84, so n = 27.", "Write consecutive numbers as n, n+1 and n+2."],
  ["If 2^(x + 1) = 32, what is x?", "4", ["3", "5", "16"], "32 = 2⁵, so x + 1 = 5 and x = 4.", "Rewrite both sides with the same base."],
] as const) lmath("Linear equations", "STANDARD", item[0], item[1], [item[2][0], item[2][1], item[2][2]], item[3], item[4]);

for (const item of [
  ["A bag holds 4 red, 6 blue and 5 green marbles. One marble is drawn at random. What is the probability that it is red?", "4/15", ["1/4", "6/15", "4/11"], "There are 15 marbles in all and 4 are red, so the probability is 4/15.", "Probability is favourable outcomes divided by all equally likely outcomes."],
  ["A fair coin is tossed twice. What is the probability that the two results are different?", "1/2", ["1/4", "1/3", "3/4"], "The four outcomes are HH, HT, TH and TT. The results differ in HT and TH, so 2/4 = 1/2.", "List the sample space when it is small."],
  ["A fair six-sided die is rolled once. What is the probability of getting an even number or a number greater than 4?", "2/3", ["1/2", "5/6", "1/3"], "The favourable outcomes are 2, 4, 5 and 6: four of six, which simplifies to 2/3.", "Count each outcome once when two conditions overlap."],
  ["One letter is chosen at random from the word LEVEL. What is the probability that it is L?", "2/5", ["1/5", "3/5", "2/4"], "LEVEL has five letters, two of which are L, so the probability is 2/5.", "Count letters in the whole word, including repeats."],
  ["A bag contains 5 white and 4 black balls. Two balls are drawn without replacement. What is the probability that both are white?", "5/18", ["25/81", "5/9", "4/9"], "The first white ball has probability 5/9. Then 4 white remain among 8 balls, so the second is 4/8. The product is 20/72 = 5/18.", "Multiply probabilities, reducing the total after each draw without replacement."],
] as const) lmath("Probability", "STANDARD", item[0], item[1], [item[2][0], item[2][1], item[2][2]], item[3], item[4]);

for (const item of [
  ["Find the next number: 7, 11, 16, 22, 29, ...", "37", ["35", "36", "38"], "The gaps are 4, 5, 6 and 7. The next gap is 8, and 29 + 8 = 37.", "Write the differences to see how the steps change."],
  ["Find the next number: 3, 6, 12, 24, ...", "48", ["30", "36", "42"], "Each term doubles, so 24 × 2 = 48.", "Check whether the pattern multiplies by a fixed number."],
  ["Find the next number: 81, 64, 49, 36, ...", "25", ["24", "27", "29"], "The terms are 9², 8², 7² and 6², so the next is 5² = 25.", "Recognise square numbers in decreasing order."],
  ["Find the next number: 2, 5, 10, 17, 26, ...", "37", ["35", "36", "38"], "Each term is one more than a square: 1²+1, 2²+1, 3²+1, and so on. The next is 6² + 1 = 37.", "Compare terms with nearby square numbers."],
  ["A pattern starts at 5 and adds 3, then 6, then 12, then 24. What comes after 50 in the pattern 5, 8, 14, 26, 50, ...?", "98", ["74", "82", "100"], "The added amounts double: 3, 6, 12, 24, so the next is 48 and 50 + 48 = 98.", "Check consecutive differences for a doubling pattern."],
] as const) lmath("Number patterns", "STANDARD", item[0], item[1], [item[2][0], item[2][1], item[2][2]], item[3], item[4]);

for (const item of [
  ["A rectangle is 14 cm long and 9 cm wide. What is its perimeter?", "46 cm", ["23 cm", "36 cm", "126 cm"], "Perimeter = 2 × (14 + 9) = 2 × 23 = 46 cm.", "Perimeter adds all four sides; area multiplies length by width."],
  ["A triangle has base 12 cm and height 7 cm. What is its area?", "42 cm²", ["19 cm²", "42 cm", "84 cm²"], "Area = ½ × base × height = ½ × 12 × 7 = 42 cm².", "Remember the ½ in the triangle area formula."],
  ["The angles of a triangle are in the ratio 2 : 3 : 4. What is the largest angle?", "80°", ["70°", "90°", "100°"], "The ratio has 9 parts, and 180° ÷ 9 = 20°. The largest angle is 4 × 20° = 80°.", "Triangle angles total 180°."],
  ["A circular running track has a diameter of 14 m. Using π = 22/7, what is its circumference?", "44 m", ["22 m", "154 m", "88 m"], "The radius is 14 ÷ 2 = 7 m. Circumference = 2πr = 2 × 22/7 × 7 = 44 m.", "Halve the diameter to get the radius before using 2πr."],
  ["A cube has an edge length of 4 cm. What is its total surface area?", "96 cm²", ["16 cm²", "64 cm²", "48 cm²"], "One face is 4 × 4 = 16 cm². A cube has six faces, so 6 × 16 = 96 cm².", "A cube has six equal square faces."],
] as const) lmath("Geometry", "EASY", item[0], item[1], [item[2][0], item[2][1], item[2][2]], item[3], item[4]);

// 26 verbal, English, logic and analytical items.
for (const item of [
  ["VERBAL", "Vocabulary in context", "STANDARD", "The committee called the budget proposal “speculative”. What does “speculative” mean in this sentence?", "Based on guesswork rather than firm evidence", ["Calculated with great precision", "Already approved by the committee", "Too small to matter"], "Speculative means based on conjecture or guesswork rather than proven facts. The contrast with a firm budget makes that meaning clear.", "Use the sentence's contrast to pin down a word's meaning."],
  ["VERBAL", "Reading comprehension", "EASY", "A library notice says: “Please return magazines to the rack from which you took them.” What is the main purpose of the notice?", "To keep magazines in their correct places", ["To announce new magazine titles", "To stop people borrowing magazines", "To explain how to join the library"], "The notice tells readers where to put magazines back, so its purpose is to keep the racks organised.", "Ask what action the text asks the reader to take."],
  ["VERBAL", "Evaluating evidence", "CHALLENGING", "A student argues: “Late arrivals fell after the new timetable began, so the timetable caused the fall.” Which fact most weakens this argument?", "A new traffic light outside the college reduced delays in the same month.", ["The timetable was printed on recycled paper.", "The college has 900 students.", "The timetable changed only two class periods."], "If a separate change reduced delays at the same time, the timetable alone may not be the cause. That is an alternative explanation for the same result.", "Look for another change that could explain the same outcome."],
  ["VERBAL", "Reading inference", "EASY", "A museum extended its weekend hours and weekend visitor numbers rose. Which conclusion is best supported?", "More people visited at the weekend after the hours were extended.", ["Longer hours caused every increase in visitors.", "Visitors prefer weekends to weekdays.", "The museum should open every night."], "The report only shows a rise after the change. It does not prove that the hours alone caused the rise or support wider claims.", "Choose the claim that stays within what the evidence shows."],
  ["VERBAL", "Vocabulary in context", "EASY", "The witness was reluctant to speak about the incident. What does “reluctant” most nearly mean?", "Unwilling", ["Eager", "Unable", "Forbidden"], "Reluctant means unwilling or hesitant to do something. A reluctant witness needs urging before speaking.", "Replace the word with each option and see which keeps the sentence's sense."],
  ["VERBAL", "Sentence clarity", "STANDARD", "Which sentence is clearest?", "Ayesha gave Bilal the notes when they met.", ["When Ayesha met Bilal, she gave her the notes.", "They met, and she gave her the notes.", "Meeting Bilal, the notes were given to Ayesha."], "The first sentence names both people and says who gave what to whom. The other sentences leave pronouns unclear or attach the modifier to the notes.", "Name the actor and receiver when pronouns could point to two people."],
  ["VERBAL", "Vocabulary in context", "STANDARD", "The instructions say to keep the receipt “in case” the item needs to be returned. What does “in case” show here?", "A precaution for something that might happen", ["A promise that the item will be returned", "A reason the item cannot be returned", "A rule that receipts are never needed"], "In case introduces a possible future event that the receipt would help with. It is a precaution, not a promise that the event will happen.", "Check whether the phrase describes a possible or certain event."],
  ["VERBAL", "Evaluating evidence", "CHALLENGING", "A study finds that students who eat breakfast score higher on a test. Which fact most weakens the claim that breakfast causes higher scores?", "Students who eat breakfast also sleep longer on average.", ["Some breakfast foods are expensive.", "The test lasted one hour.", "The study included both boys and girls."], "If breakfast eaters also sleep longer, sleep could be the real reason for the higher scores. Another difference between the groups weakens the causal claim.", "When groups differ in more than one way, the claimed cause is not isolated."],
  ["VERBAL", "Reading comprehension", "STANDARD", "A mayor promised to repair every road within a year, but only 40% were repaired. Which statement is accurate?", "The mayor did not meet the promise.", ["The mayor repaired most roads.", "The mayor never made a promise.", "All roads were repaired in two years."], "Repairing 40% means 60% were not repaired in the promised year, so the promise was not met.", "Compare the stated target with the reported result."],
  ["VERBAL", "Prepositions in context", "EASY", "Which word completes the sentence? “The results were consistent ___ earlier studies.”", "with", ["to", "on", "at"], "The adjective “consistent” is followed by “with” when comparing things that agree.", "Learn adjective and preposition pairs as whole phrases."],

  ["ENGLISH", "Subject–verb agreement", "EASY", "Choose the correct verb: “Each of the contestants ___ required to submit a form.”", "is", ["are", "were", "have been"], "“Each” is singular, so it takes the singular verb “is”, even though “contestants” is plural.", "Ignore the plural noun after “of” when the subject is “each”."],
  ["ENGLISH", "Pronouns", "EASY", "Choose the correct pronoun: “Between you and ___, this plan is too costly.”", "me", ["I", "myself", "mine"], "After a preposition such as “between”, use the object pronoun “me”.", "Prepositions take object pronouns such as me, him and her."],
  ["ENGLISH", "Parallel structure", "STANDARD", "Complete the list in parallel form: “The internship teaches students to research, write and ___.”", "present findings", ["presentation of findings", "presenting findings", "to presentation"], "The earlier items are base verbs after “to”: research, write. “Present findings” keeps the same form.", "Items in a list should share the same grammatical form."],
  ["ENGLISH", "Punctuation", "STANDARD", "Which version of the sentence uses commas correctly?", "The team, which had practised for months, won the final.", ["The team which had practised for months, won the final.", "The team, which had practised for months won the final.", "The team which, had practised for months, won the final."], "The non-essential clause “which had practised for months” needs commas at both ends.", "Put commas on both sides of a clause that can be removed."],
  ["ENGLISH", "Dangling modifiers", "STANDARD", "Which ending fixes the sentence? “Walking through the market, ___.”", "I noticed a new bookshop.", ["a new bookshop was noticed.", "the street was crowded with stalls.", "there were many shoppers."], "The person walking is “I”, so the main clause must begin with “I”. Otherwise the modifier describes the wrong noun.", "The subject right after a comma must be the one doing the opening action."],
  ["ENGLISH", "Concision", "EASY", "Which revision is most concise? “Due to the fact that the bus was late, we missed the start.”", "Because the bus was late, we missed the start.", ["Due to the fact the bus was late, we missed the start.", "Owing to the fact of the bus being late, we missed the start.", "Because of the fact that the bus was late, we missed the start."], "“Because” replaces the wordy phrase “due to the fact that” without changing the meaning.", "Replace long prepositional phrases with a single conjunction when possible."],
  ["ENGLISH", "Verb tense", "STANDARD", "Choose the correct verb: “By the time we arrived, the film ___.”", "had already started", ["has already started", "was already start", "already starts"], "The film started before another past action (our arrival), so the past perfect “had started” is correct.", "Use past perfect for an earlier action in the past."],
  ["ENGLISH", "Vocabulary in context", "STANDARD", "The report's tone was caustic, criticizing every proposal. What does “caustic” mean here?", "Harsh", ["Gentle", "Confused", "Brief"], "Caustic means severe or harsh, especially in criticism. The phrase “criticizing every proposal” confirms that meaning.", "Let the second part of the sentence define the first."],

  ["LOGIC", "Conditional reasoning", "STANDARD", "If it rains, the match is cancelled. The match was not cancelled. What follows logically?", "It did not rain.", ["It rained.", "The match was played indoors.", "Nothing can be concluded."], "The rule says rain guarantees cancellation. Since cancellation did not happen, rain cannot have happened. This is modus tollens.", "From “if P then Q” and “not Q”, conclude “not P”."],
  ["LOGIC", "Ordering", "EASY", "Ali sits between Bilal and Sara. Sara sits at the left end of the row. Who sits in the middle?", "Ali", ["Bilal", "Sara", "There is not enough information."], "With Sara at the left end and Ali between Sara and Bilal, the order is Sara–Ali–Bilal. Ali is in the middle.", "Draw the positions in a short row."],
  ["LOGIC", "Syllogisms", "STANDARD", "No engineers are doctors. All surgeons are doctors. Which conclusion must be true?", "No surgeons are engineers.", ["All engineers are surgeons.", "Some doctors are engineers.", "All doctors are surgeons."], "If every surgeon is a doctor, and no engineer is a doctor, then no surgeon can be an engineer.", "Chain the class relationships before choosing."],
  ["LOGIC", "Deductive reasoning", "STANDARD", "In a class, 18 students play cricket, 14 play hockey, and 6 play both. How many students play at least one of the two games?", "26", ["20", "32", "38"], "Add both groups and subtract the overlap: 18 + 14 − 6 = 26.", "Subtract the overlap once when combining two groups."],
  ["LOGIC", "Logical deduction", "EASY", "A is older than B. C is younger than B. D is older than A. Who is the oldest?", "D", ["A", "B", "C"], "The order from oldest to youngest is D, A, B, C. D is older than A, and A is older than B and C.", "Write the age chain in one direction."],
  ["LOGIC", "Coding and patterns", "EASY", "If MONDAY is coded as 123456, what is DAY coded as?", "456", ["123", "356", "654"], "M=1, O=2, N=3, D=4, A=5 and Y=6, so DAY is 456.", "Match each letter to its position number."],
  ["LOGIC", "Necessary conditions", "STANDARD", "To enter the lab, you must wear a badge. Raza entered the lab. What must be true?", "Raza wore a badge.", ["Raza forgot his badge.", "Everyone in the lab had a badge.", "Raza owns the lab."], "Wearing a badge is required for entry. Since Raza entered, Raza must have worn one. The rule does not say whether everyone else did.", "Treat “must” as a necessary condition, not a guarantee about others."],
  ["ANALYTICAL", "Evaluating claims", "CHALLENGING", "A gym sees more sign-ups in January and claims its new advert caused the rise. Which fact most weakens the claim?", "The gym has offered a January discount every year.", ["The advert appeared on television.", "The gym has modern equipment.", "Some members joined in December."], "A discount that returns every January gives another reason for the yearly rise. The advert cannot be credited with the increase on its own.", "Look for a regular or alternative cause of the same pattern."],
] as const) lq(item[0], item[1], item[2], item[3], item[4], [item[5][0], item[5][1], item[5][2]], item[6], item[7]);

/* ------------------------------------------------------------------- NET */
// 25 Mathematics items.
for (const item of [
  ["What is the sum of the roots of 2x² − 8x + 5 = 0?", "4", ["−4", "5/2", "8"], "For ax² + bx + c = 0, the sum of the roots is −b/a = −(−8)/2 = 4.", "Use sum of roots = −b/a before solving the equation."],
  ["What is the product of the roots of 3x² + 7x − 6 = 0?", "−2", ["2", "−7/3", "−3/2"], "The product of the roots is c/a = −6/3 = −2.", "Use product of roots = c/a."],
  ["For what value of k does x² − 6x + k = 0 have exactly one real root?", "9", ["3", "6", "12"], "Equal roots need discriminant b² − 4ac = 0. Here 36 − 4k = 0, so k = 9.", "Set the discriminant to zero for a repeated root."],
  ["If one root of x² − 5x + 6 = 0 is 2, what is the other root?", "3", ["1", "4", "6"], "The roots multiply to c/a = 6. Since one root is 2, the other is 6 ÷ 2 = 3.", "Use the product of roots to find the missing root."],
  ["What is the discriminant of 2x² − 3x + 1 = 0?", "1", ["−1", "7", "17"], "Discriminant = b² − 4ac = (−3)² − 4(2)(1) = 9 − 8 = 1.", "Square b carefully and subtract 4ac."],
] as const) nmath("Quadratic equations", "STANDARD", item[0], item[1], [item[2][0], item[2][1], item[2][2]], item[3], item[4]);

for (const item of [
  ["What is log₂ 64?", "6", ["5", "7", "8"], "2⁶ = 64, so log₂ 64 = 6.", "Ask what power of the base gives the argument."],
  ["What is log₁₀ 0.001?", "−3", ["3", "−2", "−4"], "0.001 = 10⁻³, so log₁₀ 0.001 = −3.", "A number below 1 has a negative logarithm in base 10."],
  ["What is log₃ 81 + log₃ 3?", "5", ["4", "6", "243"], "log₃ 81 = 4 and log₃ 3 = 1, so the sum is 5.", "Evaluate each logarithm before adding."],
  ["What is log₂ 8 + log₂ 4?", "5", ["3", "6", "32"], "log₂ 8 = 3 and log₂ 4 = 2, giving 5. Equivalently log₂(8 × 4) = log₂ 32 = 5.", "Adding logs with the same base multiplies the arguments."],
  ["If log₁₀ x = 2 log₁₀ 3, what is x?", "9", ["6", "8", "12"], "2 log 3 = log(3²) = log 9, so x = 9.", "Use the power rule to move a coefficient into the exponent."],
] as const) nmath("Logarithms", "EASY", item[0], item[1], [item[2][0], item[2][1], item[2][2]], item[3], item[4]);

for (const item of [
  ["If f(x) = 5x³ − 2x, what is f′(2)?", "58", ["38", "48", "62"], "f′(x) = 15x² − 2. At x = 2, f′(2) = 15(4) − 2 = 58.", "Differentiate first, then substitute."],
  ["If f(x) = x³ − 4x + 7, what is f′(2)?", "8", ["4", "12", "16"], "f′(x) = 3x² − 4. At x = 2, f′(2) = 3(4) − 4 = 8.", "The derivative of a constant term is zero."],
  ["What is the derivative of sin x at x = π/3?", "1/2", ["√3/2", "−1/2", "1"], "The derivative of sin x is cos x, and cos(π/3) = 1/2.", "Differentiate sin to cos and evaluate exactly."],
  ["What is the slope of the tangent to y = x² + 3x at x = 1?", "5", ["2", "4", "6"], "dy/dx = 2x + 3. At x = 1 the slope is 2 + 3 = 5.", "The tangent slope is the derivative at that point."],
  ["If f(x) = 1/x, what is f′(2)?", "−1/4", ["1/4", "−1/2", "4"], "f(x) = x⁻¹, so f′(x) = −x⁻² = −1/x². At x = 2 this is −1/4.", "Rewrite 1/x as x⁻¹ before differentiating."],
] as const) nmath("Differentiation", "STANDARD", item[0], item[1], [item[2][0], item[2][1], item[2][2]], item[3], item[4]);

for (const item of [
  ["What is the value of 2 sin 30° + cos 0°?", "2", ["1", "0", "3/2"], "sin 30° = 1/2, so 2 sin 30° = 1. Also cos 0° = 1. Their sum is 1 + 1 = 2.", "Recall the exact values for 30° and 0°."],
  ["If θ is acute and tan θ = 3/4, what is sin θ?", "3/5", ["4/5", "3/4", "5/3"], "A right triangle with opposite 3, adjacent 4 has hypotenuse 5. Then sin θ = opposite/hypotenuse = 3/5.", "Build the 3–4–5 triangle from tan θ."],
  ["What is the value of cos 120°?", "−1/2", ["1/2", "−√3/2", "√3/2"], "120° lies in the second quadrant, where cosine is negative. cos 120° = −cos 60° = −1/2.", "Use the reference angle and the quadrant sign."],
  ["In a right triangle, the side opposite θ is 5 and the adjacent side is 12. What is tan θ?", "5/12", ["12/5", "5/13", "12/13"], "tan θ = opposite/adjacent = 5/12.", "Tangent is opposite over adjacent."],
  ["What is the value of sec²θ − tan²θ?", "1", ["0", "sin²θ", "cos²θ"], "sec²θ = 1 + tan²θ, so subtracting tan²θ leaves 1.", "Use the Pythagorean identity for sec and tan."],
] as const) nmath("Trigonometry", "STANDARD", item[0], item[1], [item[2][0], item[2][1], item[2][2]], item[3], item[4]);

for (const item of [
  ["How many different three-letter arrangements can be made from the letters of PLANE without repetition?", "60", ["10", "30", "125"], "Choose and order 3 of the 5 letters: 5 × 4 × 3 = 60.", "Use permutations when order matters."],
  ["In how many ways can 2 students be chosen from a group of 6?", "15", ["12", "30", "36"], "The order of choosing does not matter, so use 6C2 = (6 × 5)/(2 × 1) = 15.", "Use combinations when order does not matter."],
  ["Two fair dice are rolled. What is the probability that the sum is 7?", "1/6", ["1/12", "5/36", "7/36"], "The pairs summing to 7 are (1,6), (2,5), (3,4), (4,3), (5,2) and (6,1): 6 of 36 outcomes, so 1/6.", "List ordered pairs when two dice are rolled."],
  ["A bag holds 3 red and 5 blue balls. One ball is drawn at random. What is the probability that it is blue?", "5/8", ["3/8", "3/5", "1/2"], "There are 8 balls in total and 5 are blue, so the probability is 5/8.", "Use the count of favourable outcomes over the total."],
  ["How many diagonals does a hexagon have?", "9", ["6", "12", "15"], "A polygon with n sides has n(n − 3)/2 diagonals. For n = 6: 6 × 3 ÷ 2 = 9.", "Subtract the two adjacent sides and the vertex itself when counting diagonals."],
] as const) nmath("Counting and probability", "STANDARD", item[0], item[1], [item[2][0], item[2][1], item[2][2]], item[3], item[4]);

// 16 Physics items.
const netPhysicsTopics = ["Kinematics", "Free fall", "Newton's laws", "Work", "Power", "Kinetic energy", "Potential energy", "Momentum", "Ohm's law", "Parallel resistors", "Electrical power", "Waves", "Density", "Pressure", "Heat", "Current"];
const netPhysicsItems = [
  ["A car starts from rest and accelerates at 2 m/s² for 5 s. What is its final speed?", "10 m/s", ["5 m/s", "7 m/s", "20 m/s"], "Using v = u + at with u = 0: v = 2 × 5 = 10 m/s.", "Starting from rest makes v = at."],
  ["A stone is dropped from a height of 20 m. Taking g = 10 m/s² and ignoring air resistance, how long does it take to reach the ground?", "2 s", ["1 s", "4 s", "5 s"], "Using s = ½gt²: 20 = 5t², so t² = 4 and t = 2 s.", "For a drop from rest, distance is proportional to time squared."],
  ["A net force acts on an 8 kg object and gives it an acceleration of 4 m/s². What is the force?", "32 N", ["2 N", "12 N", "24 N"], "Newton's second law gives F = ma = 8 × 4 = 32 N.", "Force equals mass multiplied by acceleration."],
  ["A 15 N force moves an object 6 m in the direction of the force. How much work is done?", "90 J", ["2.5 J", "21 J", "45 J"], "Work = force × distance along the force = 15 × 6 = 90 J.", "Use work = Fd when force and motion share a direction."],
  ["A motor does 600 J of work in 12 s. What is its power?", "50 W", ["5 W", "72 W", "7,200 W"], "Power = work ÷ time = 600 ÷ 12 = 50 W.", "Power measures energy transferred per second."],
  ["What is the kinetic energy of a 3 kg object moving at 8 m/s?", "96 J", ["12 J", "24 J", "192 J"], "KE = ½mv² = ½ × 3 × 8² = ½ × 3 × 64 = 96 J.", "Square the speed before multiplying by half the mass."],
  ["A 2 kg book is lifted 5 m. Taking g = 10 m/s², how much gravitational potential energy does it gain?", "100 J", ["10 J", "20 J", "40 J"], "Gain in potential energy = mgh = 2 × 10 × 5 = 100 J.", "Use mgh for energy gained by lifting."],
  ["What is the momentum of a 0.5 kg ball moving at 12 m/s?", "6 kg m/s", ["0.04 kg m/s", "12 kg m/s", "24 kg m/s"], "Momentum = mass × velocity = 0.5 × 12 = 6 kg m/s.", "Momentum is mass times velocity."],
  ["A resistor of 4 Ω carries a current when 12 V is applied across it. What is the current?", "3 A", ["0.33 A", "8 A", "48 A"], "Ohm's law gives I = V/R = 12 ÷ 4 = 3 A.", "Divide voltage by resistance to find current."],
  ["A 6 Ω resistor and a 3 Ω resistor are connected in parallel. What is their equivalent resistance?", "2 Ω", ["1.5 Ω", "4.5 Ω", "9 Ω"], "1/R = 1/6 + 1/3 = 1/2, so R = 2 Ω.", "Parallel resistance is smaller than the smallest branch."],
  ["An appliance uses 220 V and draws 5 A. What is its power?", "1,100 W", ["44 W", "225 W", "4,400 W"], "Power = voltage × current = 220 × 5 = 1,100 W.", "Use P = VI for an electrical device."],
  ["A wave travels at 20 m/s with a frequency of 50 Hz. What is its wavelength?", "0.4 m", ["0.2 m", "2.5 m", "4 m"], "Wave speed = frequency × wavelength, so wavelength = speed ÷ frequency = 20 ÷ 50 = 0.4 m.", "Rearrange v = fλ to find wavelength."],
  ["A metal block has mass 450 g and volume 150 cm³. What is its density?", "3 g/cm³", ["0.33 g/cm³", "2 g/cm³", "6 g/cm³"], "Density = mass ÷ volume = 450 ÷ 150 = 3 g/cm³.", "Density is mass per unit volume."],
  ["A force of 200 N acts on an area of 0.5 m². What is the pressure?", "400 Pa", ["100 Pa", "200.5 Pa", "800 Pa"], "Pressure = force ÷ area = 200 ÷ 0.5 = 400 Pa.", "Pressure is force spread over area."],
  ["How much heat is needed to raise 2 kg of water by 10°C? (Specific heat capacity of water = 4,200 J/kg°C)", "84,000 J", ["8,400 J", "42,000 J", "168,000 J"], "Heat = mcΔT = 2 × 4,200 × 10 = 84,000 J.", "Multiply mass, specific heat and temperature change."],
  ["A charge of 30 C flows through a wire in 6 s. What is the current?", "5 A", ["0.2 A", "24 A", "36 A"], "Current = charge ÷ time = 30 ÷ 6 = 5 A.", "Current is the rate of flow of charge."],
] as const;
for (const [index, item] of netPhysicsItems.entries()) {
  nphy(netPhysicsTopics[index] ?? "Physics", "STANDARD", item[0], item[1], [item[2][0], item[2][1], item[2][2]], item[3], item[4]);
}

// 30 English items.
const netVocab = [
  ["tenacious", "The researcher was tenacious, repeating the experiment until the cause was clear.", "Persistent", ["Careless", "Doubtful", "Hurried"], "Tenacious means holding firmly to a course of action. Repeating the experiment until the cause was clear shows persistence.", "Use the action in the sentence as the clue to the character word."],
  ["pragmatic", "She took a pragmatic approach and chose the plan that could actually be completed on time.", "Practical", ["Theoretical", "Careless", "Generous"], "Pragmatic means dealing with matters practically rather than theoretically. Choosing a plan that could be completed shows practicality.", "Look for a word that matches the behaviour described."],
  ["ambiguous", "The instruction was ambiguous, so half the class started on page 5 and half on page 6.", "Unclear", ["Helpful", "Strict", "Lengthy"], "Ambiguous means open to more than one meaning. Two different starting pages show the instruction was unclear.", "Ask why people understood an instruction differently."],
  ["meticulous", "The editor was meticulous, checking every comma and reference before publication.", "Very careful", ["Very fast", "Very generous", "Very doubtful"], "Meticulous means showing great attention to detail. Checking every comma and reference shows extreme care.", "Specific small actions reveal a meticulous habit."],
  ["obsolete", "The centre replaced its obsolete computer because no spare parts were available.", "No longer in use", ["Brand new", "Very expensive", "Difficult to carry"], "Obsolete means out of date or no longer used. The lack of spare parts explains why it was replaced.", "Look at the reason given for replacing the object."],
  ["resilient", "After the flood, the small shop was resilient and reopened within a week.", "Able to recover quickly", ["Easy to frighten", "Slow to pay", "Likely to close"], "Resilient means able to recover after difficulty. Reopening within a week after a flood shows quick recovery.", "Find the word that matches recovery after a setback."],
  ["candid", "His candid reply admitted the mistake instead of hiding it.", "Honest and direct", ["Rude and loud", "Long and formal", "Careful and vague"], "Candid means truthful and straightforward. Admitting the mistake openly shows honesty.", "Contrast hiding a mistake with the word in the sentence."],
  ["imminent", "Dark clouds gathered and the rain seemed imminent.", "About to happen", ["Far in the future", "Already finished", "Unlikely to matter"], "Imminent means about to happen very soon. Dark clouds make rain seem near.", "Use the physical clues to judge time."],
  ["abundant", "The region has abundant sunlight, so solar farms produce power most of the year.", "Plentiful", ["Scarce", "Dangerous", "Unsteady"], "Abundant means existing in large amounts. Producing solar power most of the year shows sunlight is plentiful.", "Link the word to the result it makes possible."],
  ["deliberate", "Her deliberate pause before answering made the audience listen closely.", "On purpose", ["Accidental", "Nervous", "Unplanned"], "Deliberate means done consciously and on purpose. The pause was chosen for effect, not accidental.", "Check whether the action was chosen or accidental."],
  ["skeptical", "The reviewers were skeptical of the claim because no data was provided.", "Doubtful", ["Excited", "Grateful", "Certain"], "Skeptical means not easily convinced or doubtful. Asking for data shows doubt.", "Use the reason given for doubting the claim."],
  ["concise", "The guide gave a concise summary in three sentences instead of four pages.", "Brief and clear", ["Vague and long", "Detailed and slow", "Loud and angry"], "Concise means giving much information clearly in few words. Three sentences instead of four pages show brevity.", "Contrast the length described with the word."],
] as const;
for (const item of netVocab) {
  nq("ENGLISH", "Vocabulary in context", "STANDARD", "In the sentence below, the word “" + item[0] + "” most nearly means:\n\n" + item[1], item[2], [item[3][0], item[3][1], item[3][2]], item[4], item[5]);
}

for (const item of [
  ["Subject–verb agreement", "EASY", "Choose the correct verb: “The list of items on the desk ___ updated every Friday.”", "is", ["are", "were", "have been"], "The subject is “list”, which is singular. “Of items on the desk” only describes the list, so the verb is “is”.", "Find the main subject before the phrase beginning with “of”."],
  ["Subject–verb agreement", "STANDARD", "Choose the correct verb: “Neither the manager nor the clerks ___ available for the meeting.”", "were", ["was", "is", "has"], "With “neither … nor”, the verb agrees with the nearer subject, “clerks”, which is plural. So “were” is correct.", "In a neither/nor pair, look at the subject nearest the verb."],
  ["Subject–verb agreement", "STANDARD", "Choose the correct verb: “The number of applicants ___ increased this year.”", "has", ["have", "are", "were"], "“The number” is the singular subject; “of applicants” is a prepositional phrase. Use “has”.", "“The number of” takes a singular verb; “a number of” is plural."],
  ["Subject–verb agreement", "EASY", "Choose the correct verb: “Each of the reports ___ checked before submission.”", "is", ["are", "were", "have"], "“Each” is singular and takes “is”. The plural noun after “of” does not change the subject.", "Words like each, every and either are singular."],
  ["Prepositions", "EASY", "Choose the correct preposition: “She has been interested in astronomy ___ childhood.”", "since", ["for", "from", "during"], "“Since” marks the starting point of a state that continues. “For” would need a length of time such as “for ten years”.", "Use since with a starting point and for with a duration."],
  ["Verb tense", "STANDARD", "Choose the correct verb: “By next March, he ___ his degree.”", "will have completed", ["will complete", "completes", "has completed"], "The phrase “by next March” sets a deadline in the future, so the future perfect “will have completed” fits.", "Use future perfect for an action finished before a future time."],
  ["Conditional structures", "STANDARD", "Complete the sentence: “If I ___ the directions, I would have arrived on time.”", "had followed", ["would follow", "follow", "have followed"], "The result clause uses “would have arrived”, so the if-clause takes the past perfect “had followed”. This is a third conditional.", "Match a third-conditional result with past perfect in the if-clause."],
  ["Logical connectors", "EASY", "Choose the best connector: “The proposal was rejected; ___, the team revised it.”", "however", ["therefore", "for example", "meanwhile"], "Revising after a rejection contrasts with the rejection, so “however” marks the contrast. “Therefore” would wrongly suggest the rejection caused the revision.", "Check whether the two clauses agree or contrast."],
] as const) nq("ENGLISH", item[0], item[1], item[2], item[3], [item[4][0], item[4][1], item[4][2]], item[5], item[6]);

for (const item of [
  ["The lecture was so ___ that several students fell asleep.", "tedious", ["brief", "lively", "persuasive"], "Sleeping students suggest the lecture was boring or tedious. “Lively” and “persuasive” would keep them interested.", "Let the result (students sleeping) determine the adjective."],
  ["Despite the heavy rain, the match continued ___.", "uninterrupted", ["reluctantly", "occasionally", "barely"], "“Despite” signals that the rain did not stop the match, so “uninterrupted” fits: it continued without a break.", "“Despite” tells you the expected contrast is not there."],
  ["The two accounts of the event were ___, so the committee ordered an inquiry.", "contradictory", ["identical", "lengthy", "brief"], "An inquiry is needed when accounts disagree, so “contradictory” fits. Identical accounts would agree.", "Ask what condition would make an inquiry necessary."],
  ["The museum's new wing is ___: it can hold twice as many visitors as before.", "expansive", ["narrow", "crowded", "fragile"], "Holding twice as many visitors shows the new wing is roomy, so “expansive” fits.", "The explanation after the colon fills in the blank's meaning."],
  ["Her explanation was so ___ that even beginners understood the concept.", "lucid", ["vague", "lengthy", "technical"], "Beginners understanding the idea shows the explanation was clear, and “lucid” means clear and easy to follow.", "Look for the word that matches the effect on the beginners."],
] as const) nq("ENGLISH", "Sentence completion", "EASY", item[0], item[1], [item[2][0], item[2][1], item[2][2]], "The context decides the word: " + item[0].replace("___", "“" + item[1] + "”") + " " + item[3], "Use the rest of the sentence to test each word.");

for (const item of [
  ["Reading comprehension", "STANDARD", "A city planted trees along busy roads and recorded lower summer temperatures on those roads. Which is the most reasonable conclusion?", "Planting trees may help lower temperatures on those roads.", ["Trees always lower temperatures everywhere by 10°C.", "Road traffic stopped after the trees were planted.", "Trees are the only way to cool a city."], "The data supports a limited link between planting trees and lower temperatures on those roads. It does not prove universal effects or cause traffic changes.", "Keep the conclusion within the time and place the evidence covers."],
  ["Reading inference", "STANDARD", "A shop raised the price of a popular drink and sales of the drink fell. What is a reasonable inference?", "Some customers may have bought less after the price rise.", ["Every customer stopped buying the drink.", "The drink became unsafe to consume.", "The shop lost money on all products."], "A fall in sales after a price rise suggests some customers changed behaviour, but it does not prove every customer left or explain other products.", "Use “may” for an inference that the data supports but does not prove."],
  ["Author's purpose", "EASY", "A leaflet explains how to separate paper, glass and plastic for collection. What is the author's main purpose?", "To give instructions for sorting waste", ["To tell a story about a recycling plant", "To argue that recycling is unnecessary", "To advertise a brand of plastic bin"], "The leaflet tells readers how to sort materials, so its purpose is to instruct.", "Ask what the reader is expected to do after reading."],
  ["Evaluating evidence", "CHALLENGING", "A school says its breakfast club raised test scores. Which fact most weakens that claim?", "All schools in the district raised scores after a new curriculum began.", ["The breakfast club met before lessons.", "Some students ate toast and fruit.", "The test was held in June."], "If all schools improved after a new curriculum, the improvement was not unique to the breakfast club. Another change could explain the scores.", "Compare the claim with what happened elsewhere at the same time."],
  ["Logical connectors", "EASY", "The main road was flooded; ___, the bus took a longer route.", "as a result", ["in contrast", "for instance", "similarly"], "The flood caused the longer route, so “as a result” shows the cause-and-effect link.", "Use a connector that matches the relation between the two clauses."],
] as const) nq("ENGLISH", item[0], item[1], item[2], item[3], [item[4][0], item[4][1], item[4][2]], item[5], item[6]);

const lcat = items.filter((item) => item.examCode === "LCAT");
const net = items.filter((item) => item.examCode === "NET");
if (lcat.length !== 71) throw new Error("v23 LCAT count is " + lcat.length);
if (net.length !== 71) throw new Error("v23 NET count is " + net.length);
export const V23_LCAT_NET: V23Question[] = items;
