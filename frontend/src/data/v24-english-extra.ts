import type { RawItem } from "./v24-english.js";

type Row = [
  topic: string,
  difficulty: "EASY" | "STANDARD" | "CHALLENGING",
  prompt: string,
  correct: string,
  w1: string,
  w2: string,
  w3: string,
  explanation: string,
  takeaway: string,
];

const ROWS: Row[] = [
  // Verb tense
  ["Verb tense", "EASY", "“She ___ at the front desk since 2019.”", "has worked", "works", "worked", "is working", "“Since 2019” links the past to now, so the present perfect “has worked” is needed.", "Use the present perfect with “since” for an action that continues."],
  ["Verb tense", "EASY", "“We ___ dinner when the power went out.”", "were having", "have", "had", "are having", "The past continuous describes an action in progress when another past action happened.", "Pair the past continuous with a short past interruption."],
  ["Verb tense", "STANDARD", "“By the time the ambulance arrived, the injured man ___ unconscious for ten minutes.”", "had been", "has been", "was", "is", "“By the time … arrived” sets a past point, and “for ten minutes” shows duration before it, so the past perfect “had been” fits.", "Use the past perfect for a state that lasted up to a past moment."],
  ["Verb tense", "EASY", "“Look at those clouds. It ___ rain.”", "is going to", "was going to", "has gone to", "goes to", "The present evidence (“those clouds”) supports a prediction with “is going to”.", "Use “going to” for a prediction based on present evidence."],
  ["Verb tense", "EASY", "“I ___ my keys yesterday, so I could not open the door.”", "lost", "have lost", "had lost", "lose", "The finished past time “yesterday” takes the simple past.", "Use the simple past with a finished time word like “yesterday”."],
  ["Verb tense", "STANDARD", "“This is the first time I ___ such a large crowd.”", "have seen", "saw", "had seen", "see", "After “This is the first time”, English uses the present perfect.", "Use the present perfect after “It is the first time …”."],
  ["Verb tense", "EASY", "“While the teacher ___ the instructions, the bell rang.”", "was explaining", "explains", "has explained", "had explained", "The longer background action in the past takes the past continuous.", "Use the past continuous for a background action interrupted by a shorter event."],
  ["Verb tense", "STANDARD", "“When we reached the station, the train ___.”", "had already left", "has already left", "was already leaving", "already leaves", "The train left before we reached the station, so the past perfect shows the earlier action.", "Use the past perfect for an action completed before another past action."],
  ["Verb tense", "EASY", "“My brother ___ to Karachi next week.”", "is flying", "flies", "flew", "has flown", "A fixed personal arrangement in the near future uses the present continuous.", "Use the present continuous for a planned arrangement."],
  ["Verb tense", "STANDARD", "“I ___ in this neighbourhood for six years before I moved.”", "had lived", "have lived", "lived", "was living", "The period ended before “I moved”, so the past perfect is needed.", "Use the past perfect with “before” for an earlier period."],
  ["Verb tense", "EASY", "“The shop ___ at nine every morning.”", "opens", "is opening", "opened", "has opened", "A regular schedule takes the simple present.", "Use the simple present for routines and timetables."],
  ["Verb tense", "STANDARD", "“By next December, she ___ her master's degree.”", "will have finished", "will finish", "finishes", "has finished", "“By next December” sets a future deadline, so the future perfect shows the action is complete by then.", "Use the future perfect for an action finished before a future deadline."],
  ["Verb tense", "EASY", "“I ___ a letter to my aunt last Friday.”", "wrote", "have written", "write", "had written", "“Last Friday” is a finished past time, so the simple past is correct.", "Use the simple past for a finished action at a stated past time."],
  ["Verb tense", "STANDARD", "“The guests ___ when we reached the hall.”", "had already arrived", "have already arrived", "already arrive", "are already arriving", "The arrival happened before we reached the hall, so the past perfect is correct.", "Use the past perfect for the earlier of two past actions."],
  ["Verb tense", "EASY", "“Please wait here until I ___ back.”", "come", "will come", "came", "am coming", "After “until”, a future meaning uses the simple present, not “will”.", "Do not use “will” in a time clause after “until” or “when”."],

  // Conditionals
  ["Conditionals", "EASY", "“If it ___ tomorrow, we will cancel the match.”", "rains", "will rain", "rained", "would rain", "A real future condition uses the present simple in the if-clause.", "Use the present simple after “if” for a possible future result."],
  ["Conditionals", "STANDARD", "“If I ___ more time, I would learn another language.”", "had", "have", "will have", "would have", "An imaginary present condition takes the past simple in the if-clause and “would + verb” in the result.", "Use the past simple after “if” for an unreal present situation."],
  ["Conditionals", "STANDARD", "“If she ___ earlier, she would have caught the bus.”", "had left", "left", "would leave", "has left", "The result uses “would have caught”, so the if-clause needs the past perfect.", "Match a third-conditional result with the past perfect in the if-clause."],
  ["Conditionals", "EASY", "“Take an umbrella in case it ___.”", "rains", "will rain", "rained", "would rain", "After “in case” about the future, use the present simple.", "Use the present simple after “in case” for a future precaution."],
  ["Conditionals", "STANDARD", "“If I were you, I ___ that offer seriously.”", "would consider", "will consider", "considered", "would have considered", "“If I were you” gives advice about the present, so the result uses “would + verb”.", "Use “If I were you, I would …” for advice."],
  ["Conditionals", "CHALLENGING", "“Had the manager listened, the problem ___ solved sooner.”", "would have been", "will be", "would be", "had been", "The inverted third conditional “Had the manager listened” needs “would have been” in the result.", "An inverted condition omits “if” and keeps the third-conditional pattern."],
  ["Conditionals", "STANDARD", "“Unless you ___ now, you will miss the last bus.”", "leave", "will leave", "left", "would leave", "“Unless” means “if not”, so it follows the same present-simple pattern in a real future condition.", "Use the present simple after “unless” for a real future condition."],
  ["Conditionals", "EASY", "“If you heat ice, it ___.”", "melts", "will melt", "melted", "would melt", "A general scientific fact uses the present simple in both clauses.", "Use the present simple for both clauses of a general truth."],
  ["Conditionals", "STANDARD", "“I wish I ___ the answer to that question now.”", "knew", "know", "have known", "will know", "“I wish” about the present takes the past simple to show something is not true now.", "Use the past simple after “I wish” for a present regret."],
  ["Conditionals", "CHALLENGING", "“If she had taken the medicine, she ___ better now.”", "would be feeling", "would have felt", "will feel", "felt", "The mixed conditional describes an unreal past cause with a present result, so “would be feeling” is correct now.", "Use a mixed conditional when a past cause affects the present."],

  // Prepositions
  ["Prepositions", "EASY", "“She has worked at the hospital ___ 2015.”", "since", "for", "from", "during", "“Since” marks the starting point of a situation that continues.", "Use “since” with a point in time and “for” with a length of time."],
  ["Prepositions", "EASY", "“We waited ___ the rain to stop.”", "for", "to", "at", "since", "“Wait for” is the standard phrase before something expected.", "Learn fixed verb and preposition pairs such as “wait for”."],
  ["Prepositions", "STANDARD", "“The report is based ___ data from three clinics.”", "on", "in", "for", "from", "The fixed phrase is “based on”.", "Memorise fixed phrases such as “based on”."],
  ["Prepositions", "EASY", "“He is not very good ___ remembering names.”", "at", "in", "on", "for", "“Good at” is followed by a gerund or noun.", "Use “good at” for skills and abilities."],
  ["Prepositions", "STANDARD", "“The team succeeded ___ completing the project on time.”", "in", "at", "on", "for", "“Succeed in” takes a gerund or noun.", "Use “succeed in” for achievements."],
  ["Prepositions", "EASY", "“There is a small café ___ the corner of our street.”", "on", "in", "at", "by", "“On the corner” describes a street corner; “in the corner” is the inside corner of a room.", "Use “on the corner of a street” and “in the corner of a room”."],
  ["Prepositions", "STANDARD", "“The new rule applies ___ all students in the college.”", "to", "for", "on", "with", "The fixed phrase is “applies to”.", "Use “apply to” for people affected by a rule."],
  ["Prepositions", "EASY", "“We arrived ___ Islamabad late at night.”", "in", "at", "to", "on", "Use “arrive in” with a city or country.", "Use “arrive in” for cities and countries and “arrive at” for specific places."],
  ["Prepositions", "STANDARD", "“The teacher congratulated the students ___ their performance.”", "on", "for", "about", "at", "“Congratulate someone on something” is the standard pattern.", "Learn the fixed phrase “congratulate on”."],
  ["Prepositions", "EASY", "“Please turn ___ the left at the second traffic light.”", "to", "on", "in", "at", "The fixed phrase for a direction is “turn to the left” or “turn left”.", "Use “to the left” and “to the right” after “turn”."],

  // Articles and determiners
  ["Articles and determiners", "EASY", "“She is ___ honest researcher.”", "an", "a", "the", "no article", "“Honest” begins with a vowel sound because the “h” is silent, so “an” is correct.", "Choose “a” or “an” by sound, not by spelling."],
  ["Articles and determiners", "EASY", "“I bought ___ umbrella on my way home.”", "an", "a", "the", "some", "“Umbrella” begins with a vowel sound, so use “an”.", "Use “an” before a vowel sound."],
  ["Articles and determiners", "EASY", "“___ sun rises in the east.”", "The", "A", "An", "No article", "Use “the” for a unique object such as the sun.", "Use “the” for things that are unique."],
  ["Articles and determiners", "STANDARD", "“She plays ___ piano very well.”", "the", "a", "an", "no article", "Musical instruments take “the” after “play”.", "Use “the” with “play” and a musical instrument."],
  ["Articles and determiners", "EASY", "“We need ___ advice before we decide.”", "some", "a", "an", "many", "“Advice” is uncountable, so “some” fits but “a” or “many” do not.", "Uncountable nouns do not take “a” or “many”."],
  ["Articles and determiners", "STANDARD", "“There are ___ students in the library today than yesterday.”", "fewer", "less", "little", "much", "“Students” is countable, so use “fewer” for a comparison.", "Use “fewer” with countable nouns and “less” with uncountable nouns."],
  ["Articles and determiners", "EASY", "“I have ___ homework to finish tonight.”", "a lot of", "many", "a few", "several", "“Homework” is uncountable, so “a lot of” fits.", "Use “a lot of” with uncountable nouns."],
  ["Articles and determiners", "STANDARD", "“___ of the two answers is correct.”", "Neither", "Both", "All", "Every", "“Neither” refers to one of two things and takes a singular verb.", "Use “neither” for “not one of two”."],
  ["Articles and determiners", "EASY", "“My sister is ___ engineer.”", "an", "a", "the", "no article", "“Engineer” begins with a vowel sound, so use “an”.", "Use “an” before a vowel sound."],
  ["Articles and determiners", "STANDARD", "“We visited ___ museum that opened last year.”", "a", "an", "the", "no article", "The museum is mentioned for the first time and does not name a specific known one, so “a” fits.", "Use “a” or “an” for a first mention."],

  // Pronouns
  ["Pronouns", "EASY", "“Between you and ___, this plan is too costly.”", "me", "I", "myself", "mine", "After the preposition “between”, use the object pronoun “me”.", "A preposition takes an object pronoun such as “me” or “him”."],
  ["Pronouns", "EASY", "“The teacher gave the books to ___.”", "us", "we", "ours", "ourselves", "After the preposition “to”, use the object pronoun “us”.", "Use object pronouns after prepositions."],
  ["Pronouns", "STANDARD", "“Each of the girls brought ___ own lunch.”", "her", "their", "its", "our", "“Each” is singular, so the possessive pronoun “her” matches it.", "A singular subject takes a singular possessive pronoun."],
  ["Pronouns", "EASY", "“If anyone calls, tell ___ I am out.”", "them", "him", "their", "they", "In standard modern English, “them” is used as a singular gender-neutral object pronoun for “anyone”.", "Use “them” for a person whose gender is not stated."],
  ["Pronouns", "STANDARD", "“My brother and I cooked dinner ___.”", "ourselves", "themselves", "ourself", "myself", "The subject is plural and includes the speaker, so the reflexive pronoun is “ourselves”.", "A reflexive pronoun must match the subject in number and person."],
  ["Pronouns", "EASY", "“The book on the table is ___.”", "mine", "my", "me", "I", "The possessive pronoun “mine” stands alone without a noun after it.", "Use “mine”, “yours” and “hers” when the noun is already understood."],
  ["Pronouns", "STANDARD", "“It was ___ who broke the window.”", "he", "him", "his", "himself", "After “It was”, formal English uses the subject pronoun “he”.", "Use a subject pronoun after “It was …”."],
  ["Pronouns", "EASY", "“The dog hurt ___ while jumping the fence.”", "itself", "himself", "themselves", "ourselves", "The subject “the dog” is singular and non-human, so “itself” is correct.", "Use “itself” for a singular non-human subject."],
  ["Pronouns", "STANDARD", "“Everybody should keep ___ ticket ready.”", "their", "his", "its", "our", "“Everybody” is singular in form but takes “their” in modern standard English to cover any person.", "Use “their” to refer back to indefinite pronouns such as “everybody”."],
  ["Pronouns", "EASY", "“The keys are on the hook; please bring ___ to me.”", "them", "they", "their", "themselves", "“The keys” is plural and is the object of “bring”, so use “them”.", "Use “them” as a plural object pronoun."],

  // Modal verbs
  ["Modal verbs", "EASY", "“You ___ wear a helmet when you ride a motorcycle.”", "must", "can", "might", "may", "“Must” expresses a strong rule or obligation.", "Use “must” for rules and strong obligations."],
  ["Modal verbs", "EASY", "“___ I borrow your pen for a moment?”", "May", "Must", "Should", "Can", "“May I …?” is the polite form for asking permission.", "Use “May I …?” to ask politely for permission."],
  ["Modal verbs", "STANDARD", "“The lights are off, so she ___ be at home.”", "cannot", "must not", "should not", "may not", "The evidence makes it impossible, so “cannot” expresses a strong negative deduction.", "Use “cannot” for a deduction that something is impossible."],
  ["Modal verbs", "EASY", "“You look tired. You ___ take a rest.”", "should", "must", "can", "will", "“Should” gives advice about what is wise.", "Use “should” to give advice."],
  ["Modal verbs", "STANDARD", "“I ___ finish the report yesterday because the system was down.”", "could not", "cannot", "must not", "should not", "“Could not” expresses an inability in the past.", "Use “could not” for inability in the past."],
  ["Modal verbs", "EASY", "“She ___ speak three languages.”", "can", "must", "should", "may", "“Can” expresses ability.", "Use “can” for ability."],
  ["Modal verbs", "STANDARD", "“You ___ have told me earlier; I would have helped.”", "should", "must", "can", "may", "“Should have + past participle” criticises a past action that did not happen.", "Use “should have” to express regret or criticism about the past."],
  ["Modal verbs", "EASY", "“It ___ rain later, so take a coat.”", "might", "must", "should", "will", "“Might” shows a possibility.", "Use “might” for a weak possibility."],
  ["Modal verbs", "STANDARD", "“He ___ be at the office; I saw his car outside.”", "must", "can", "should", "might", "The car is strong evidence, so “must” expresses a confident deduction.", "Use “must” for a confident deduction from evidence."],
  ["Modal verbs", "EASY", "“___ you please close the door?”", "Would", "Must", "Should", "May", "“Would you please …?” is a polite request.", "Use “Would you please …?” for a polite request."],

  // Passive voice
  ["Passive voice", "EASY", "“The proposal ___ by the committee yesterday.”", "was approved", "approved", "is approving", "has approved", "The subject “proposal” receives the action, and the time is past, so the past passive “was approved” fits.", "Use “was” or “were” + past participle for a past passive."],
  ["Passive voice", "EASY", "“English ___ in many countries around the world.”", "is spoken", "speaks", "was speaking", "has spoken", "The subject “English” receives the action of speaking, so the present passive “is spoken” is correct.", "Use “is” or “are” + past participle for a present passive."],
  ["Passive voice", "STANDARD", "“The results will ___ next week.”", "be announced", "announce", "be announcing", "have announced", "After “will”, a passive needs “be + past participle”.", "A modal passive uses “modal + be + past participle”."],
  ["Passive voice", "EASY", "“The room ___ cleaned every evening.”", "is", "has", "does", "was been", "The present passive is “is cleaned”; “every evening” shows a routine.", "Use the simple present passive for routines."],
  ["Passive voice", "STANDARD", "“The old bridge ___ repaired before the flood came.”", "had been", "has been", "was being", "is", "The repair was complete before another past event, so the past perfect passive “had been repaired” is needed.", "Use “had been” + past participle for an earlier past passive."],

  // Comparatives
  ["Comparatives", "EASY", "“This book is ___ than the one I read last month.”", "more interesting", "most interesting", "interesting", "interestinger", "A comparison with “than” needs the comparative form “more interesting”.", "Use a comparative form with “than”."],
  ["Comparatives", "EASY", "“Karachi is much ___ than Quetta in summer.”", "hotter", "hot", "hottest", "more hot", "Short adjectives form the comparative with “-er”, so “hotter” is correct.", "Use “-er” for short adjectives, with doubling after a short vowel."],
  ["Comparatives", "STANDARD", "“The harder you practise, ___ you become.”", "the better", "the best", "better", "best", "The “the + comparative, the + comparative” pattern links two changes, so “the better” fits.", "Use “the + comparative” in both halves of this pattern."],
  ["Comparatives", "EASY", "“She is ___ tallest student in the class.”", "the", "a", "an", "more", "A superlative needs “the” before it.", "Use “the” with a superlative adjective."],
  ["Comparatives", "STANDARD", "“My new phone is not ___ expensive as my old one.”", "as", "so", "more", "than", "The comparison “not as … as” is complete only with “as”.", "Use “as + adjective + as” for equality and “not as … as” for inequality."],

  // Gerunds and infinitives
  ["Gerunds and infinitives", "EASY", "“She enjoys ___ to classical music.”", "listening", "listen", "to listen", "listened", "“Enjoy” is followed by a gerund, so “listening” is correct.", "Use a gerund after “enjoy”."],
  ["Gerunds and infinitives", "EASY", "“He decided ___ a new course.”", "to take", "taking", "take", "taken", "“Decide” is followed by a to-infinitive.", "Use a to-infinitive after “decide”."],
  ["Gerunds and infinitives", "STANDARD", "“I look forward to ___ from you soon.”", "hearing", "hear", "heard", "be hearing", "In “look forward to”, “to” is a preposition, so it is followed by a gerund.", "Use a gerund after “look forward to”."],
  ["Gerunds and infinitives", "EASY", "“Please remember ___ the lights when you leave.”", "to turn off", "turning off", "turn off", "turned off", "“Remember” + to-infinitive means remember a task you must do.", "Use “remember to + verb” for a task to complete."],
  ["Gerunds and infinitives", "STANDARD", "“The teacher made the students ___ the poem aloud.”", "read", "to read", "reading", "readed", "After “make” + object, use the bare infinitive without “to”.", "Use a bare infinitive after “make” or “let” + object."],
];

export function curatedExtraGrammarPool(): RawItem[] {
  return ROWS.map(([topic, difficulty, prompt, correct, w1, w2, w3, explanation, takeaway]) => ({
    topic,
    difficulty,
    prompt,
    correct,
    wrong: [w1, w2, w3],
    explanation: explanation + " The correct choice is “" + correct + "”.",
    takeaway,
  }));
}
