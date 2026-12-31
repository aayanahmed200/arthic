// Content data for the rebuilt menu pages.

export const featurePages = [
  {
    slug: "guide-score",
    title: "Guide Score — Arthic College Planning",
    desc: "Seven areas, one clear score, and one next step. Guide Score turns the details you enter into a profile read you can act on.",
    eyebrow: "Features · Guide Score",
    h1: "See your profile the way a [[mark:reader]] will.",
    lead: "Guide Score reads the details you enter and shows where your application is strong, where it is thin, and the one change that helps most.",
    points: ["0 to 100 planning score", "Seven scoring areas", "One next step"],
    art: { src: "/images/mascot-plan.webp", mode: "cover", tint: "#fbf3e6", alt: "Arthic owl checking a list on a clipboard" },
    steps: [
      { t: "Enter your profile", d: "Grades, curriculum, class rank, SAT or ACT, English tests, intended field, activities, leadership, awards, projects, and your subject story." },
      { t: "Read the breakdown", d: "Get a 0 to 100 score, six profile bars, a radar view, and a short archetype label that describes how the profile reads." },
      { t: "Fix the biggest gap", d: "See the single next step that helps most. Update your profile and run it again to track what moved." }
    ],
    split: {
      eyebrow: "Built for planning",
      h2: "A read you can act on, not just a number",
      p: "Guide Score is a planning guide based on the details you enter. It shows which area is strong, which is thin, and what to fix first.",
      checks: [
        "Seven areas, from academics to your subject story",
        "Six profile bars and a radar view",
        "A short archetype label that describes how the profile reads",
        "Run it again after edits to see what moved"
      ],
      mock: `
        <div class="mock__backdrop"></div>
        <div class="mock">
          <div class="mock__top"><span class="mock__label">Guide Score</span><span class="mock__dots"><i></i><i></i><i></i></span></div>
          <div class="mock-ring"><span>79</span></div>
          <p class="mock__sub" style="text-align:center">Out of 100 · Builder</p>
          <div class="mock-row"><span>Academics</span><span class="mock-bar"><i style="--w:82%"></i></span></div>
          <div class="mock-row"><span>Tests</span><span class="mock-bar"><i style="--w:74%"></i></span></div>
          <div class="mock-row"><span>Activities</span><span class="mock-bar"><i style="--w:68%"></i></span></div>
          <div class="mock-row"><span>Leadership</span><span class="mock-bar"><i style="--w:61%"></i></span></div>
          <div class="mock-row"><span>Awards</span><span class="mock-bar"><i style="--w:55%"></i></span></div>
          <div class="mock-row"><span>Subject story</span><span class="mock-bar"><i style="--w:71%"></i></span></div>
          <div class="mock-note" style="margin-top:12px">Next step: add two concrete results to your leadership role.</div>
        </div>`
    },
    faqs: [
      { q: "What does Guide Score measure?", a: "It turns the details you enter into a planning read across seven areas, with a 0 to 100 score, six profile bars, and one suggested next step." },
      { q: "Is Guide Score an admission chance?", a: "No. It is a planning tool based on your own data. It is not official admissions data and it does not promise admission." },
      { q: "What should I fix first?", a: "Start with the next step shown in your read. Fix the biggest gap first, update your profile, then run the score again." },
      { q: "Who can see my profile?", a: "Your profile is saved to your own account. Only you can open your data, and Arthic does not sell it." }
    ],
    related: [
      { href: "/pages/chance-me.html", title: "Chance Me", text: "See how your profile reads at each university." },
      { href: "/pages/shortlist.html", title: "Shortlist &amp; compare", text: "Check the balance of your reach, target and likely choices." },
      { href: "/pages/final-read.html", title: "Final Read", text: "Catch clichés, repetition and missing detail in your essay." }
    ]
  },
  {
    slug: "chance-me",
    title: "Chance Me — Arthic College Planning",
    desc: "Know where you stand before you apply. See how your profile reads at each university, with clear next steps to improve.",
    eyebrow: "Features · Chance Me",
    h1: "A second read on your list before you [[mark:apply]].",
    lead: "Chance Me compares your profile with each school's planning baseline and gives a Reach, Target or Likely label, with the reasons behind it.",
    points: ["150 universities", "Reach, Target, Likely labels", "Reasons behind each label"],
    art: { src: "/images/email-owl.png", mode: "contain", tint: "#f2e3cf", alt: "Arthic owl holding a score sheet marked 98" },
    steps: [
      { t: "Pick a school", d: "Choose any of the 150 universities across Pakistan, the US, the UK, Canada and Europe, or start from your shortlist." },
      { t: "Compare with the baseline", d: "Your grades, tests, activities and subject story are compared with the school's planning baseline." },
      { t: "Read the reasons", d: "See what reads strongly, what is holding you back, and what to improve before you apply." }
    ],
    split: {
      eyebrow: "Planning labels",
      h2: "Reach, Target, Likely — with the reasons why",
      p: "Chance Me compares your profile with each school's planning baseline. The label comes with the parts that read strongly and the parts to improve.",
      checks: [
        "Planning labels, not acceptance probabilities",
        "Works across all 150 universities in Arthic",
        "See what stands out for that school",
        "Short list of what to improve before you apply"
      ],
      mock: `
        <div class="mock__backdrop"></div>
        <div class="mock">
          <div class="mock__top"><span class="mock__label">Chance Me</span><span class="mock__dots"><i></i><i></i><i></i></span></div>
          <p class="mock__title">Three schools on your list</p>
          <p class="mock__sub">Planning labels, not probabilities</p>
          <div class="mock-row"><span>MIT</span><span class="mock-chip mock-chip--reach">Reach</span></div>
          <div class="mock-row"><span>University of Toronto</span><span class="mock-chip mock-chip--target">Target</span></div>
          <div class="mock-row"><span>LUMS</span><span class="mock-chip mock-chip--likely">Likely</span></div>
          <div class="mock-note" style="margin-top:12px">Each label comes with the reasons: what reads strongly and what to improve.</div>
        </div>`
    },
    faqs: [
      { q: "Is Chance Me an acceptance prediction?", a: "No. It gives Reach, Target or Likely planning labels based on your profile and the school's baseline. It is not an admissions office." },
      { q: "Does it work for UK and Canadian schools?", a: "Yes. You can pick from all 150 universities in Arthic, across Pakistan, the US, the UK, Canada and Europe." },
      { q: "What do I need before I start?", a: "Fill in your profile with grades, tests, activities and your intended field. Chance Me uses those details for the read." },
      { q: "What should I do with a Reach label?", a: "Read the what-to-improve list. You can still apply to reaches, but balance them with target and likely choices." }
    ],
    related: [
      { href: "/pages/universities.html", title: "Universities", text: "Search 150 schools across five regions." },
      { href: "/pages/shortlist.html", title: "Shortlist &amp; compare", text: "Balance your reach, target and likely choices." },
      { href: "/pages/guide-score.html", title: "Guide Score", text: "Get a planning read on your whole profile." }
    ]
  },
  {
    slug: "universities",
    title: "Universities — Arthic College Planning",
    desc: "Search 150 universities across five regions and add the ones that fit. Every school has a profile with fields, cost band, aid level, and test policy.",
    eyebrow: "Features · Universities",
    h1: "150 universities, one clear profile for [[mark:each]].",
    lead: "Search universities across five regions. See fields, cost band, aid level and test policy before you add a school to your shortlist.",
    points: ["150 universities", "Five regions", "Compare up to three"],
    art: { src: "/images/owl-camp-hero.webp", mode: "cover", tint: "#f2e3cf", alt: "Arthic owl reading a map at a campsite" },
    steps: [
      { t: "Search and filter", d: "Filter by region and intended field across Pakistan, the US, the UK, Canada and Europe." },
      { t: "Read the profile", d: "Check fields, cost band, aid level and test policy, then open the official website when you need details." },
      { t: "Shortlist and compare", d: "Add schools to your shortlist and open up to three side by side to compare what matters." }
    ],
    split: {
      eyebrow: "University profiles",
      h2: "What every school page shows you",
      p: "Each profile gives you the details that change a plan, so you can compare schools without ten open tabs.",
      checks: [
        "Fields offered, from CS and engineering to humanities",
        "Cost band and aid level",
        "Test policy: SAT or ACT, tests optional, own entry test or grades",
        "Region and a link to the official website"
      ],
      mock: `
        <div class="mock__backdrop"></div>
        <div class="mock">
          <div class="mock__top"><span class="mock__label">Universities</span><span class="mock__dots"><i></i><i></i><i></i></span></div>
          <div class="mock-search">Search 150 universities…</div>
          <div class="mock-crests"><img src="/images/crests/crest-01.webp" alt="" /><img src="/images/crests/crest-02.webp" alt="" /><img src="/images/crests/crest-03.webp" alt="" /><img src="/images/crests/crest-04.webp" alt="" /><img src="/images/crests/crest-11.webp" alt="" /><img src="/images/crests/crest-12.webp" alt="" /><img src="/images/crests/crest-08.webp" alt="" /><img src="/images/crests/crest-17.webp" alt="" /></div>
          <div class="mock-row" style="margin-top:12px"><span>Regions</span><span class="mock-chip mock-chip--target">Pakistan · US · UK · Canada · Europe</span></div>
        </div>`
    },
    faqs: [
      { q: "How many universities are in Arthic?", a: "Arthic includes 150 universities across Pakistan, the US, the UK, Canada and Europe." },
      { q: "Where does the school information come from?", a: "Profiles are short planning summaries. Always confirm fees, requirements and deadlines on the university's official website." },
      { q: "Can I compare more than two schools?", a: "You can compare up to three universities side by side." },
      { q: "Is Arthic free to use?", a: "Yes. Create a free account to search universities, save a shortlist and compare schools." }
    ],
    related: [
      { href: "/pages/shortlist.html", title: "Shortlist &amp; compare", text: "Check your balance and compare up to three schools." },
      { href: "/pages/chance-me.html", title: "Chance Me", text: "See how your profile reads at each school." },
      { href: "/pages/qs.html", title: "QS World University Rankings", text: "Browse the top 100 from the 2026 QS ranking." }
    ]
  },
  {
    slug: "shortlist",
    title: "Shortlist &amp; compare — Arthic College Planning",
    desc: "Balance reach, target, and likely choices. Your shortlist shows whether your list is balanced and where it needs another school.",
    eyebrow: "Features · Shortlist",
    h1: "Build a list that is not all [[mark:reaches]].",
    lead: "Add schools to your shortlist, see the balance across reach, target and likely choices, and compare up to three side by side.",
    points: ["Balance across reach, target and likely", "Compare up to three", "Saved to your account"],
    art: { src: "/images/mascot.webp", mode: "contain", tint: "#eaf2fa", alt: "Arthic owl holding a score sheet" },
    steps: [
      { t: "Add schools", d: "Search universities and add the ones you would happily attend to your shortlist." },
      { t: "Check the balance", d: "See how many choices are reaches, targets and likelies, and where your list needs another school." },
      { t: "Compare side by side", d: "Open up to three schools together and compare fields, cost, aid level and test policy." }
    ],
    split: {
      eyebrow: "List balance",
      h2: "See whether your list is top-heavy",
      p: "A shortlist is not a ranking. It is a set of schools you would happily attend, with enough likely choices to protect your plan.",
      checks: [
        "Counts reaches, targets and likelies at a glance",
        "Compare up to three schools side by side",
        "Check cost, aid, fields and test policy together",
        "Change your list as your plans change"
      ],
      mock: `
        <div class="mock__backdrop"></div>
        <div class="mock">
          <div class="mock__top"><span class="mock__label">Shortlist</span><span class="mock__dots"><i></i><i></i><i></i></span></div>
          <p class="mock__title">8 schools</p>
          <p class="mock__sub">4 target · 2 likely · 2 reach</p>
          <div class="mock-row"><span>LUMS</span><span class="mock-chip mock-chip--likely">Likely</span></div>
          <div class="mock-row"><span>University of Toronto</span><span class="mock-chip mock-chip--target">Target</span></div>
          <div class="mock-row"><span>University of Manchester</span><span class="mock-chip mock-chip--target">Target</span></div>
          <div class="mock-row"><span>MIT</span><span class="mock-chip mock-chip--reach">Reach</span></div>
          <div class="mock-note" style="margin-top:12px">Add one more likely school you would happily attend.</div>
        </div>`
    },
    faqs: [
      { q: "What is a balanced list?", a: "A list with a mix of reach, target and likely schools, including at least one likely school you would happily attend." },
      { q: "How many schools can I compare?", a: "You can compare up to three universities side by side." },
      { q: "Are Reach, Target and Likely predictions?", a: "No. They are planning labels from your profile and each school's baseline. They are not acceptance probabilities." },
      { q: "Can I change my shortlist later?", a: "Yes. Add or remove schools whenever your plans change, and check the balance again." }
    ],
    related: [
      { href: "/pages/universities.html", title: "Universities", text: "Search 150 schools across five regions." },
      { href: "/pages/chance-me.html", title: "Chance Me", text: "See how your profile reads at each school." },
      { href: "/pages/applications.html", title: "Applications", text: "Track deadlines and checklists for every school." }
    ]
  },
  {
    slug: "applications",
    title: "Applications — Arthic College Planning",
    desc: "Keep every application moving. Track deadlines, documents, and status for every school in one clean list.",
    eyebrow: "Features · Applications",
    h1: "Every deadline and checklist in [[mark:one place]].",
    lead: "Plan each application from the earliest deadline. Track tasks, documents and notes for every school without a spreadsheet.",
    points: ["Deadlines in one view", "Per-school checklists", "Notes and status"],
    art: { src: "/images/owl-camp.webp", mode: "cover", tint: "#f2e3cf", alt: "Arthic owl with a tent and a map at camp" },
    steps: [
      { t: "Add your schools and dates", d: "Each university from Arthic, its deadline and the steps you need to finish." },
      { t: "Work back from the earliest date", d: "The plan breaks the season into dated steps, so you always know what is coming next." },
      { t: "Tick off tasks as you go", d: "Keep documents, essays and test scores in one checklist and see what is still open this week." }
    ],
    split: {
      eyebrow: "Your application plan",
      h2: "Work back from the earliest deadline",
      p: "When every deadline and document sits in one list, a long season turns into small weekly tasks.",
      checks: [
        "Each school with its deadline and status",
        "Checklists for documents, essays and tests",
        "Notes for requirements and next steps",
        "A plan that starts from your earliest date"
      ],
      mock: `
        <div class="mock__backdrop"></div>
        <div class="mock">
          <div class="mock__top"><span class="mock__label">Applications</span><span class="mock__dots"><i></i><i></i><i></i></span></div>
          <p class="mock__title">Next 30 days</p>
          <p class="mock__sub">Seven dated steps from your earliest deadline</p>
          <div class="mock-timeline">
            <div class="mock-event"><i></i><span>Nov 1 · Early action deadline: send test scores and school forms</span></div>
            <div class="mock-event"><i></i><span>Nov 8 · Request one recommendation letter</span></div>
            <div class="mock-event"><i></i><span>Nov 15 · Financial aid form due</span></div>
            <div class="mock-event"><i></i><span>Dec 1 · Scholarship application closes</span></div>
          </div>
        </div>`
    },
    faqs: [
      { q: "Which applications can I track?", a: "Add any university from Arthic, set its deadline and track the steps you need for that application." },
      { q: "Does Arthic submit my applications?", a: "No. You still apply on Common App, UCAS or each university's own portal. Arthic helps you plan and keep track." },
      { q: "Can I change a deadline or add a task?", a: "Yes. Update deadlines and add the tasks that fit each school's requirements." },
      { q: "Is the application tracker free?", a: "Yes. It is part of the free Arthic workspace." }
    ],
    related: [
      { href: "/pages/shortlist.html", title: "Shortlist &amp; compare", text: "Check your list balance before you commit." },
      { href: "/pages/final-read.html", title: "Final Read", text: "Get a last read on your essay before you submit." },
      { href: "/pages/cost-planner.html", title: "Cost planner", text: "Compare the real yearly price at each school." }
    ]
  },
  {
    slug: "final-read",
    title: "Final Read — Arthic College Planning",
    desc: "Catch the mistakes before you submit. Get a final read on your essay for clichés, repetition, and missing detail.",
    eyebrow: "Features · Final Read",
    h1: "A last read before you press [[mark:submit]].",
    lead: "Final Read checks your essay for clichés, repetition, missing detail and structure through three reader lenses. It shows what to fix. It does not write for you.",
    points: ["Three reader lenses", "Version history", "School name check"],
    art: { src: "/images/mascot-essay.webp", mode: "cover", tint: "#eaf2fa", alt: "Arthic owl reading an essay with a pencil" },
    steps: [
      { t: "Add your draft and essay type", d: "Common App essays, personal statements, supplemental essays, statements of purpose and scholarship essays are supported." },
      { t: "Run the three readers", d: "Academic checks structure and detail. Community checks voice and named places. Critical checks clichés, hooks, repetition and spelling." },
      { t: "Fix one thing and read again", d: "Edit one thing at a time, run another read, and restore an earlier version if a change does not feel right." }
    ],
    split: {
      eyebrow: "Three reader lenses",
      h2: "Structure, voice and the details that slip",
      p: "Final Read does not rewrite your essay. It reads the draft the way three different readers would and shows what to fix.",
      checks: [
        "Academic: structure, sentence length, concrete detail and word range",
        "Community: voice, named people and places, and the change you show",
        "Critical: clichés, opening hook, repetition and spelling",
        "Version history and a school name check"
      ],
      mock: `
        <div class="mock__backdrop"></div>
        <div class="mock">
          <div class="mock__top"><span class="mock__label">Final Read</span><span class="mock__dots"><i></i><i></i><i></i></span></div>
          <p class="mock__title">Personal statement · Draft 3</p>
          <p class="mock__sub">Three readers · Version history saved</p>
          <div class="mock-draft">When I was twelve, I built a <span class="mock-highlight">bridge out of popsicle sticks</span>. It kept falling down, so I rebuilt it again and again.</div>
          <div class="mock-note" style="margin-top:12px">Critical: the opening explains what you made, but not why it mattered to you.</div>
        </div>`
    },
    faqs: [
      { q: "Does Final Read write my essay?", a: "No. Arthic does not write or rewrite your essay. It shows what to fix and leaves the editing to you." },
      { q: "What essay types are supported?", a: "Common App essays, personal statements, supplemental essays, statements of purpose and scholarship essays." },
      { q: "What is version history?", a: "Every final read saves a version of your draft, so you can restore an earlier version later." },
      { q: "Is using AI allowed for college essays?", a: "Use AI as a thinking aid, not a ghostwriter. Check structure and mistakes, follow each school's rules, and make sure the work is your own." }
    ],
    related: [
      { href: "/pages/applications.html", title: "Applications", text: "Keep deadlines and checklists in one place." },
      { href: "/pages/guide-score.html", title: "Guide Score", text: "See where the rest of your profile stands." },
      { href: "/pages/scholarships.html", title: "Scholarships", text: "Find aid programmes and their official pages." }
    ]
  },
  {
    slug: "cost-planner",
    title: "Cost planner — Arthic College Planning",
    desc: "See what college could cost you. Start with the cost from an official page, add grants and scholarships, and plan your net price for every year.",
    eyebrow: "Features · Cost planner",
    h1: "The real yearly price, not the [[mark:sticker]] price.",
    lead: "Compare cost of attendance, aid and net price over four years, with numbers you can show your family.",
    points: ["Yearly cost after aid", "Four-year view", "Works with scholarships"],
    art: { src: "/images/mascot-costs.webp", mode: "cover", tint: "#fbf3e6", alt: "Arthic owl with a calculator and stacks of coins" },
    steps: [
      { t: "Add one school's costs", d: "Start with tuition, housing, food and fees from the university's official page." },
      { t: "Add aid and scholarships", d: "Enter grants, scholarships and other aid to see the net price for one year." },
      { t: "Compare over four years", d: "Put two schools side by side and see what each could cost before you commit." }
    ],
    split: {
      eyebrow: "Real numbers",
      h2: "Plan with net price, not sticker price",
      p: "Start with the cost of attendance from the school's official page. Add grants and scholarships. See what one year and four years could actually cost.",
      checks: [
        "Enter tuition, housing, food and fees from official pages",
        "Add grants and scholarships",
        "Compare net price between schools",
        "See the four-year total before you commit"
      ],
      mock: `
        <div class="mock__backdrop"></div>
        <div class="mock">
          <div class="mock__top"><span class="mock__label">Cost planner</span><span class="mock__dots"><i></i><i></i><i></i></span></div>
          <p class="mock__title">Sample school</p>
          <p class="mock__sub">Illustrative numbers · use your own from official pages</p>
          <div class="mock-row"><span>Tuition and fees</span><span>$42,000</span></div>
          <div class="mock-row"><span>Housing and food</span><span>$14,000</span></div>
          <div class="mock-row"><span>Scholarship aid</span><span>−$18,000</span></div>
          <div class="mock-row"><span><strong>Net price per year</strong></span><span><strong>$38,000</strong></span></div>
          <div class="mock-note" style="margin-top:12px">Four-year estimate at this net price: $152,000. Confirm all aid with the school's financial aid office.</div>
        </div>`
    },
    faqs: [
      { q: "Where do the numbers come from?", a: "You enter them from each university's official cost and aid pages. Arthic does not guess your costs or your aid." },
      { q: "What is net price?", a: "Net price is the cost of attendance minus grants and scholarships. It is usually closer to what your family pays each year." },
      { q: "Does it include scholarships?", a: "Yes. Add the scholarships and grants in your offer or estimate to see the net price for one year and over four years." },
      { q: "Is this financial aid advice?", a: "No. It is a planning tool. Confirm aid, fees and payment options with each school's financial aid office." }
    ],
    related: [
      { href: "/pages/scholarships.html", title: "Scholarships", text: "Explore 11 aid programmes and their official pages." },
      { href: "/pages/shortlist.html", title: "Shortlist &amp; compare", text: "Make sure your list has affordable choices." },
      { href: "/pages/universities.html", title: "Universities", text: "Compare cost band and aid level by school." }
    ]
  },
  {
    slug: "scholarships",
    title: "Scholarships — Arthic College Planning",
    desc: "11 scholarship and aid programmes for Pakistani and international students. Filter, open the official page, and save what fits.",
    eyebrow: "Features · Scholarships",
    h1: "11 aid programmes, with links to the [[mark:official]] pages.",
    lead: "Explore scholarships for Pakistan, the UK, the US and Europe. Filter by level and region, then check the rules on the official site before you apply.",
    points: ["11 programmes", "Pakistan, UK, US and Europe", "Official page links"],
    art: { src: "/images/mascot-compass.webp", mode: "cover", tint: "#eaf2fa", alt: "Arthic owl holding two compasses" },
    steps: [
      { t: "Filter by region and level", d: "Pick Pakistan, the UK, the US or Europe, and undergraduate or postgraduate study." },
      { t: "Read who can apply", d: "Each entry shows the provider, funding, eligibility and a short deadline note." },
      { t: "Apply on the official page", d: "Open the provider's page to confirm rules, dates and documents before you apply." }
    ],
    split: {
      eyebrow: "Aid programmes",
      h2: "Eleven programmes, one clear starting point",
      p: "Arthic lists scholarship and aid programmes for Pakistan, the UK, the US and Europe, with a short note on who can apply and a link to the official page.",
      checks: [
        "Filter by region and by level",
        "See funding, eligibility and deadline notes",
        "Every entry links to the official page",
        "Always confirm rules and dates on the official site"
      ],
      mock: `
        <div class="mock__backdrop"></div>
        <div class="mock">
          <div class="mock__top"><span class="mock__label">Scholarships</span><span class="mock__dots"><i></i><i></i><i></i></span></div>
          <p class="mock__title">Programmes to explore</p>
          <p class="mock__sub">Region and level filters</p>
          <div class="mock-row"><span>LUMS National Outreach Programme</span><span class="mock-chip mock-chip--target">Pakistan</span></div>
          <div class="mock-row"><span>Chevening Scholarships</span><span class="mock-chip mock-chip--likely">UK</span></div>
          <div class="mock-row"><span>Fulbright Foreign Student Program</span><span class="mock-chip mock-chip--reach">US</span></div>
          <div class="mock-note" style="margin-top:12px">Deadlines and eligibility change. Confirm on the official page before you apply.</div>
        </div>`
    },
    faqs: [
      { q: "How many scholarships are listed?", a: "Arthic lists 11 scholarship and aid programmes across Pakistan, the UK, the US and Europe." },
      { q: "Are the deadlines live?", a: "The deadline notes are short guides only. Always check the official provider page for current dates and rules." },
      { q: "Can I apply through Arthic?", a: "No. Arthic points you to the official page. You apply directly with the provider or university." },
      { q: "Which regions are covered?", a: "Pakistan, the UK, the US and Europe, for undergraduate and postgraduate study." }
    ],
    related: [
      { href: "/pages/cost-planner.html", title: "Cost planner", text: "See what each school could cost after aid." },
      { href: "/pages/universities.html", title: "Universities", text: "Compare cost band and aid level by school." },
      { href: "/pages/guide-score.html", title: "Guide Score", text: "Get a planning read on your profile." }
    ]
  }
];

// ---------- Rankings ----------

export const rankingPages = [
  {
    slug: "us-news",
    title: "U.S. News National Universities — Arthic College Planning",
    desc: "U.S. News ranks national universities in the United States. This page shows the top 100 from the 2026 edition, with a link to the complete official list.",
    eyebrow: "Rankings · U.S. News",
    heading: "U.S. News Best National Universities 2026",
    lead: "U.S. News ranks national universities in the United States that award bachelor's, master's and doctoral degrees. This page shows only the top 100 from the 2026 edition, not the complete ranking.",
    edition: "2026 edition",
    scopeLabel: "Top 100 only",
    tableTitle: "Top 100 national universities · 2026",
    note: "<strong>Top 100 only.</strong> This table shows the top 100 institutions from the 2026 edition, not the complete U.S. News ranking. U.S. News publishes and owns this ranking. Arthic is not affiliated with or endorsed by U.S. News. For the complete list and methodology, open the official U.S. News table:",
    official: "https://www.usnews.com/best-colleges/rankings/national-universities",
    officialLabel: "Open the complete U.S. News list",
    steps: [
      { t: "Read the method first", d: "U.S. News publishes its own method and updates it over time. Read the official page before you compare ranks from different years." },
      { t: "Check the school in Arthic", d: "Search the same university in Arthic and view its fields, cost band, aid level and test policy." },
      { t: "Use it with your own list", d: "A high rank does not tell you if a school fits your field, budget or test policy. Treat it as one input." }
    ],
    faqs: [
      { q: "Is this the complete U.S. News ranking?", a: "No. This table shows only the top 100 from the 2026 edition. For the complete list, open the official U.S. News table linked on this page." },
      { q: "How is the ranking built?", a: "U.S. News publishes its own method and updates it over time. Check the official page for the current measures and weights." },
      { q: "Does a high rank mean the school fits me?", a: "No. Rankings measure different things from admissions and fit. Use them with your profile, budget and goals." },
      { q: "Where can I compare these schools in Arthic?", a: "Open Universities to search schools, or Shortlist & compare to view up to three side by side." }
    ],
    rows: [
      [1, "Princeton University"], [2, "Massachusetts Institute of Technology"], [3, "Harvard University"], [4, "Stanford University"], [4, "Yale University"],
      [6, "University of Chicago"], [7, "Duke University"], [7, "Johns Hopkins University"], [7, "Northwestern University"], [7, "University of Pennsylvania"],
      [11, "California Institute of Technology"], [12, "Cornell University"], [13, "Brown University"], [13, "Dartmouth College"], [15, "Columbia University"],
      [15, "University of California, Berkeley"], [17, "Rice University"], [17, "University of California, Los Angeles"], [17, "Vanderbilt University"], [20, "Carnegie Mellon University"],
      [20, "University of Michigan-Ann Arbor"], [20, "University of Notre Dame"], [20, "Washington University in St. Louis"], [24, "Emory University"], [24, "Georgetown University"],
      [26, "University of North Carolina at Chapel Hill"], [26, "University of Virginia"], [28, "University of Southern California"], [29, "University of California, San Diego"], [30, "The University of Texas at Austin"],
      [30, "University of Florida"], [32, "Georgia Institute of Technology"], [32, "New York University"], [32, "University of California, Davis"], [32, "University of California, Irvine"],
      [36, "Boston College"], [36, "Tufts University"], [36, "University of Illinois Urbana-Champaign"], [36, "University of Wisconsin-Madison"], [40, "University of California, Santa Barbara"],
      [41, "The Ohio State University"], [42, "Boston University"], [42, "Rutgers University-New Brunswick"], [42, "University of Maryland, College Park"], [42, "University of Washington"],
      [46, "Lehigh University"], [46, "Northeastern University"], [46, "Purdue University"], [46, "University of Georgia"], [46, "University of Rochester"],
      [51, "Case Western Reserve University"], [51, "College of William & Mary"], [51, "Florida State University"], [51, "Texas A&M University"], [51, "Virginia Polytechnic Institute and State University"],
      [51, "Wake Forest University"], [57, "University of California, Merced"], [57, "Villanova University"], [59, "George Washington University"], [59, "Santa Clara University"],
      [59, "Stony Brook University"], [59, "The Pennsylvania State University"], [59, "University of Minnesota Twin Cities"], [64, "Michigan State University"], [64, "North Carolina State University"],
      [64, "Rensselaer Polytechnic Institute"], [64, "University of Massachusetts Amherst"], [64, "University of Miami"], [69, "Brandeis University"], [69, "Tulane University"],
      [69, "University of Connecticut"], [69, "University of Pittsburgh"], [73, "Binghamton University"], [73, "Indiana University Bloomington"], [75, "Clemson University"],
      [75, "Rutgers University-Newark"], [75, "Syracuse University"], [75, "University at Buffalo"], [75, "University of California, Riverside"], [80, "Colorado School of Mines"],
      [80, "Drexel University"], [80, "New Jersey Institute of Technology"], [80, "Stevens Institute of Technology"], [84, "Pepperdine University"], [84, "University of Illinois Chicago"],
      [84, "Worcester Polytechnic Institute"], [84, "Yeshiva University"], [88, "American University"], [88, "Baylor University"], [88, "Howard University"],
      [88, "Marquette University"], [88, "Rochester Institute of Technology"], [88, "Southern Methodist University"], [88, "University of California, Santa Cruz"], [88, "University of Delaware"],
      [88, "University of South Florida"], [97, "Florida International University"], [97, "Fordham University"], [97, "Rutgers University-Camden"], [97, "Texas Christian University"]
    ]
  },
  {
    slug: "qs",
    title: "QS World University Rankings — Arthic College Planning",
    desc: "QS ranks universities around the world. This page shows the top 100 from the 2026 QS World University Rankings, with a link to the complete official list.",
    eyebrow: "Rankings · QS",
    heading: "QS World University Rankings 2026",
    lead: "QS ranks universities around the world on academic reputation, employer reputation, research and international outlook. This page shows only the top 100 from the 2026 edition, not the complete ranking.",
    edition: "2026 edition",
    scopeLabel: "Top 100 only",
    tableTitle: "Top 100 universities worldwide · 2026",
    note: "<strong>Top 100 only.</strong> This table shows the top 100 from the 2026 edition, not the complete QS ranking. QS publishes and owns this ranking. Arthic is not affiliated with or endorsed by QS. For the complete list and methodology, open the official QS table:",
    official: "https://www.topuniversities.com/world-university-rankings/2026",
    officialLabel: "Open the complete QS list",
    steps: [
      { t: "Read the method first", d: "QS explains how it weighs academic reputation, employer reputation, citations, international ratios and outcomes. The method can change between editions." },
      { t: "Check the school in Arthic", d: "Search the same university in Arthic and view its fields, cost band, aid level and test policy." },
      { t: "Use it with your own list", d: "A global rank says little about fit, cost or entry rules for your field. Treat it as one input." }
    ],
    faqs: [
      { q: "Where does this list come from?", a: "It shows only the top 100 of the QS World University Rankings 2026, not the complete ranking. Always confirm ranks and ties on the official QS page." },
      { q: "What does QS measure?", a: "QS uses measures including academic reputation, employer reputation, citations per faculty, international ratios, research network and employment outcomes. Check the official page for current weights." },
      { q: "Why do some universities share a rank?", a: "QS gives tied institutions the same rank when their scores are equal. The list continues after the tie without skipping a place for each tie." },
      { q: "Does a rank tell me my chances?", a: "No. Rankings measure the university, not your application. Use Chance Me and your own profile to see how a school might read." }
    ],
    rows: [
      [1, "Massachusetts Institute of Technology (MIT)"], [2, "Imperial College London"], [3, "Stanford University"], [4, "University of Oxford"], [5, "Harvard University"],
      [6, "University of Cambridge"], [7, "ETH Zurich (Swiss Federal Institute of Technology)"], [8, "National University of Singapore (NUS)"], [9, "UCL (University College London)"], [10, "California Institute of Technology (Caltech)"],
      [11, "The University of Hong Kong"], [12, "Nanyang Technological University, Singapore (NTU Singapore)"], [13, "University of Chicago"], [14, "Peking University"], [15, "University of Pennsylvania"],
      [16, "Cornell University"], [17, "Tsinghua University"], [17, "University of California, Berkeley (UCB)"], [19, "The University of Melbourne"], [20, "The University of New South Wales"],
      [21, "Yale University"], [22, "École Polytechnique Fédérale de Lausanne"], [22, "Technical University of Munich"], [24, "Johns Hopkins University"], [25, "Princeton University"],
      [25, "The University of Sydney"], [27, "McGill University"], [28, "PSL University"], [29, "University of Toronto"], [30, "Fudan University"],
      [31, "King's College London (KCL)"], [32, "Australian National University"], [32, "The Chinese University of Hong Kong"], [34, "University of Edinburgh"], [35, "The University of Manchester"],
      [36, "Monash University"], [36, "The University of Tokyo"], [38, "Columbia University"], [38, "Seoul National University"], [40, "University of British Columbia"],
      [41, "Institut Polytechnique de Paris"], [42, "Northwestern University"], [42, "The University of Queensland"], [44, "The Hong Kong University of Science and Technology"], [45, "University of Michigan-Ann Arbor"],
      [46, "University of California, Los Angeles (UCLA)"], [47, "Delft University of Technology"], [47, "Shanghai Jiao Tong University"], [49, "Zhejiang University"], [50, "Yonsei University"],
      [51, "University of Bristol"], [52, "Carnegie Mellon University"], [53, "The University of Amsterdam"], [54, "The Hong Kong Polytechnic University"], [55, "New York University (NYU)"],
      [56, "London School of Economics and Political Science (LSE)"], [57, "Kyoto University"], [58, "Ludwig-Maximilians-Universität München"], [58, "Universiti Malaya (UM)"], [60, "KU Leuven"],
      [61, "Korea University"], [62, "Duke University"], [63, "City University of Hong Kong"], [63, "National Taiwan University (NTU)"], [65, "The University of Auckland"],
      [66, "University of California, San Diego (UCSD)"], [67, "King Fahd University of Petroleum & Minerals"], [68, "University of Texas at Austin"], [69, "Brown University"], [70, "Université Paris-Saclay"],
      [70, "University of Illinois at Urbana-Champaign"], [72, "Lund University"], [72, "Sorbonne University"], [74, "The University of Warwick"], [75, "Trinity College Dublin, The University of Dublin"],
      [76, "University of Birmingham"], [77, "The University of Western Australia"], [78, "KTH Royal Institute of Technology"], [79, "University of Glasgow"], [80, "Ruprecht-Karls-Universität Heidelberg"],
      [81, "University of Washington"], [82, "Adelaide University"], [82, "Pennsylvania State University"], [84, "Universidad de Buenos Aires"], [85, "Tokyo Institute of Technology"],
      [86, "University of Leeds"], [87, "University of Southampton"], [88, "Boston University"], [88, "Freie Universität Berlin"], [88, "Purdue University"],
      [91, "The University of Osaka"], [92, "The University of Sheffield"], [93, "Uppsala University"], [94, "Durham University"], [94, "University of Alberta"],
      [96, "University of Technology Sydney"], [97, "The University of Nottingham"], [98, "Karlsruhe Institute of Technology (KIT)"], [98, "Politecnico di Milano"], [100, "University of Zurich (UZH)"]
    ]
  },
  {
    slug: "the",
    title: "Times Higher Education — Arthic College Planning",
    desc: "Times Higher Education ranks universities around the world across teaching, research, citations, industry and international outlook. This page shows the top 100 from 2026, with a link to the complete official list.",
    eyebrow: "Rankings · Times Higher Education",
    heading: "Times Higher Education World University Rankings 2026",
    lead: "Times Higher Education ranks universities worldwide across teaching, research, citations, industry and international outlook. This page shows only the top 100 from the 2026 edition, not the complete ranking.",
    edition: "2026 edition",
    scopeLabel: "Top 100 only",
    tableTitle: "Top 100 universities worldwide · 2026",
    note: "<strong>Top 100 only.</strong> This table shows the top 100 institutions from the 2026 edition, not the complete THE ranking. Times Higher Education publishes and owns this ranking. Arthic is not affiliated with or endorsed by THE. For the complete list and methodology, open the official THE table:",
    official: "https://www.timeshighereducation.com/world-university-rankings",
    officialLabel: "Open the complete THE list",
    steps: [
      { t: "Read the method first", d: "THE publishes how it weighs teaching, research environment, research quality, industry and international outlook. The method can change between editions." },
      { t: "Check the school in Arthic", d: "Search the same university in Arthic and view its fields, cost band, aid level and test policy." },
      { t: "Use it with your own list", d: "A global rank says little about fit, cost or entry rules for your field. Treat it as one input." }
    ],
    faqs: [
      { q: "What does THE measure?", a: "Times Higher Education scores universities across teaching, research environment, research quality, industry and international outlook. Check the official page for the current method." },
      { q: "Is this the complete THE ranking?", a: "No. This table shows only the top 100 from the 2026 edition. For the complete list, open the official THE table linked on this page." },
      { q: "Why are some ranks tied?", a: "THE gives tied institutions the same rank when their scores are equal. The next rank moves past the tie." },
      { q: "How should I use this with Arthic?", a: "Use the rank as one input, then check the school's profile in Arthic for fields, cost band, aid level and test policy." }
    ],
    rows: [
      [1, "University of Oxford"], [2, "Massachusetts Institute of Technology"], [3, "Princeton University"], [3, "University of Cambridge"], [5, "Harvard University"],
      [5, "Stanford University"], [7, "California Institute of Technology"], [8, "Imperial College London"], [9, "University of California, Berkeley"], [10, "Yale University"],
      [11, "ETH Zurich"], [12, "Tsinghua University"], [13, "Peking University"], [14, "University of Pennsylvania"], [15, "The University of Chicago"],
      [16, "Johns Hopkins University"], [17, "National University of Singapore"], [18, "University of California, Los Angeles"], [18, "Cornell University"], [20, "Columbia University"],
      [21, "University of Toronto"], [22, "University College London"], [23, "University of Michigan-Ann Arbor"], [24, "Carnegie Mellon University"], [25, "University of Washington"],
      [26, "The University of Tokyo"], [27, "Technical University of Munich"], [28, "Duke University"], [29, "University of Edinburgh"], [30, "Northwestern University"],
      [31, "Nanyang Technological University"], [31, "New York University"], [33, "University of Hong Kong"], [34, "LMU Munich"], [35, "École Polytechnique Fédérale de Lausanne"],
      [36, "Fudan University"], [37, "University of Melbourne"], [38, "King's College London"], [39, "Zhejiang University"], [40, "Shanghai Jiao Tong University"],
      [41, "McGill University"], [41, "Chinese University of Hong Kong"], [41, "Georgia Institute of Technology"], [41, "University of Illinois at Urbana-Champaign"], [45, "University of British Columbia"],
      [46, "KU Leuven"], [47, "University of California, San Diego"], [48, "PSL Research University Paris"], [49, "Heidelberg University"], [50, "University of Texas at Austin"],
      [51, "University of Science and Technology of China"], [52, "London School of Economics and Political Science"], [53, "University of Sydney"], [53, "Karolinska Institute"], [53, "University of Wisconsin-Madison"],
      [56, "University of Manchester"], [57, "Delft University of Technology"], [58, "Monash University"], [58, "Hong Kong University of Science and Technology"], [58, "Seoul National University"],
      [61, "Kyoto University"], [62, "Nanjing University"], [62, "University of Amsterdam"], [64, "University of California, Davis"], [65, "Brown University"],
      [66, "Wageningen University & Research"], [67, "Washington University in St. Louis"], [68, "Université Paris-Saclay"], [68, "Institut Polytechnique de Paris"], [70, "Korea Advanced Institute of Science and Technology"],
      [70, "Leiden University"], [72, "University of California, Santa Barbara"], [73, "Australian National University"], [73, "University of Southern California"], [75, "City University of Hong Kong"],
      [76, "Boston University"], [76, "Sorbonne University"], [78, "University of North Carolina at Chapel Hill"], [79, "University of New South Wales"], [80, "University of Queensland"],
      [80, "University of Bristol"], [82, "University of Groningen"], [83, "Hong Kong Polytechnic University"], [84, "University of Glasgow"], [85, "Purdue University"],
      [86, "Yonsei University"], [87, "Sungkyunkwan University"], [88, "University of Minnesota Twin Cities"], [89, "Humboldt University of Berlin"], [90, "University of Copenhagen"],
      [91, "Charité - University Medicine Berlin"], [92, "University of Bonn"], [92, "Vanderbilt University"], [92, "RWTH Aachen University"], [95, "University of Vienna"],
      [95, "Lund University"], [97, "University of California, Irvine"], [98, "University of Tübingen"], [98, "KTH Royal Institute of Technology"], [98, "University of Birmingham"]
    ]
  },
  {
    slug: "niche",
    title: "Niche — Arthic College Planning",
    desc: "Niche ranks colleges in the United States with student reviews and school data. This page shows 76 national universities from Niche's 2026 top 100, with a link to Niche's complete list.",
    eyebrow: "Rankings · Niche",
    heading: "Niche 2026 Best Colleges in America",
    lead: "Niche ranks colleges in the United States using student reviews and school data. This page shows only the 76 national universities inside Niche's 2026 top 100, at their published overall ranks. It is not Niche's complete list.",
    edition: "2026 edition",
    scopeLabel: "76 national universities only",
    tableTitle: "76 national universities in Niche's top 100",
    note: "<strong>76 national universities only.</strong> Niche's Best Colleges list includes both national universities and liberal arts colleges. This table shows the 76 national universities from Niche's overall top 100, at Niche's published overall ranks. It is not Niche's complete list. Niche publishes and owns this ranking. Arthic is not affiliated with or endorsed by Niche. For Niche's complete list and method, open the official Niche table:",
    official: "https://www.niche.com/colleges/search/best-colleges/",
    officialLabel: "Open Niche's complete list",
    steps: [
      { t: "Read the method first", d: "Niche combines student reviews with school data such as academics, value, diversity and campus life. Check the official page for current weights." },
      { t: "Check the school in Arthic", d: "Search the same university in Arthic and view its fields, cost band, aid level and test policy." },
      { t: "Use it with your own list", d: "A high rank does not tell you if a school fits your field, budget or test policy. Treat it as one input." }
    ],
    faqs: [
      { q: "Why are there 76 schools, not 100?", a: "Niche's Best Colleges in America top 100 includes both national universities and liberal arts colleges. This page keeps only the 76 national universities, at Niche's published overall ranks. It is not Niche's complete list." },
      { q: "Where do Niche's rankings come from?", a: "Niche combines student reviews with school data. Check the official Niche page for the current method and weights." },
      { q: "Is this the complete Niche ranking?", a: "No. This page shows only the 76 national universities from Niche's 2026 top 100. For Niche's complete list, open the official Niche table linked on this page." },
      { q: "Where can I compare these schools in Arthic?", a: "Open Universities to search schools, or Shortlist & compare to view up to three side by side." }
    ],
    rows: [
      [1, "Massachusetts Institute of Technology"], [2, "Yale University"], [3, "Stanford University"], [4, "Harvard University"], [5, "Dartmouth College"],
      [6, "Columbia University"], [7, "Vanderbilt University"], [8, "Princeton University"], [9, "California Institute of Technology"], [10, "Rice University"],
      [11, "Brown University"], [12, "University of Pennsylvania"], [13, "Washington University in St. Louis"], [14, "Duke University"], [15, "Carnegie Mellon University"],
      [17, "Georgetown University"], [18, "University of Chicago"], [19, "University of Michigan - Ann Arbor"], [20, "University of California - Los Angeles"], [21, "Cornell University"],
      [22, "Northwestern University"], [24, "Johns Hopkins University"], [25, "University of Notre Dame"], [27, "University of Southern California"], [28, "University of Virginia"],
      [29, "Georgia Institute of Technology"], [30, "University of Florida"], [33, "Emory University"], [34, "New York University"], [37, "University of North Carolina at Chapel Hill"],
      [38, "Boston University"], [39, "Northeastern University"], [41, "University of Texas at Austin"], [45, "Boston College"], [46, "Tufts University"],
      [47, "University of Illinois Urbana-Champaign"], [48, "University of California - Berkeley"], [49, "University of Miami"], [50, "University of Georgia"], [51, "Florida State University"],
      [52, "Wake Forest University"], [53, "University of Wisconsin-Madison"], [55, "University of California - San Diego"], [58, "Virginia Tech"], [59, "Texas A&M University"],
      [60, "Lehigh University"], [61, "The Ohio State University"], [62, "University of Washington"], [63, "University of California - Irvine"], [64, "Tulane University"],
      [65, "Purdue University"], [67, "University of California - Davis"], [68, "Villanova University"], [70, "Florida International University"], [71, "University of Maryland - College Park"],
      [73, "William & Mary"], [74, "University of South Florida"], [77, "Pennsylvania State University"], [79, "University of California - Santa Barbara"], [80, "Clemson University"],
      [81, "Texas Christian University"], [82, "Brigham Young University"], [83, "Case Western Reserve University"], [85, "New Mexico Tech"], [86, "North Carolina State University"],
      [87, "University of Pittsburgh"], [88, "Auburn University"], [90, "University of Oklahoma"], [91, "University of Central Florida"], [92, "Southern Methodist University"],
      [94, "Indiana University Bloomington"], [95, "University of Minnesota Twin Cities"], [97, "University of South Carolina"], [98, "Oklahoma State University"], [99, "Santa Clara University"],
      [100, "University of Iowa"]
    ]
  }
];

// ---------- Reviews (60) ----------

export const reviews = [
  ["Marcus Johnson", "owl-01", [55, 72], "Honestly cheaper and better than the private counselor my cousin used. Final Read caught stuff I missed."],
  ["Ayesha Khan", "owl-02", [58, 70], "Shortlist balance made me realise I had too many reaches. Wish the chance scores explained a bit more, but it helped."],
  ["Daniyal Raza", "owl-03", null, "Final Read found repeated words and clichés, which was useful. Some feedback felt generic, so I only used half of it."],
  ["Sofia Martinez", "owl-04", [61, 78], "Cost planner finally showed my parents the real yearly price after aid. That conversation went a lot better."],
  ["Tobi Adeyemi", "owl-05", [64, 79], "Guide Score went from 64 to 79 after I fixed my activities. Took me a while to understand the bars, but worth it."],
  ["Lina Haddad", "owl-06", [52, 68], "Final Read showed me where my essay sounded like everyone else's. The rewrite was much better. I disagreed with one suggestion."],
  ["Arjun Mehta", "owl-07", null, "Comparing UK schools side by side is clean. I wish there were more filters, but deadlines and costs are easy to see."],
  ["Emily Carter", "owl-08", [60, 75], "I am not organised, and deadlines stress me out. The plan broke everything into small steps I could actually finish."],
  ["Hamza Sheikh", "owl-09", null, "Found two scholarships I did not know about and applied to both. One listing was outdated, so check the official site like it says."],
  ["Grace Kim", "owl-10", [57, 69], "Guide Score was honest about my leadership being thin. A bit harsh at first, but the next step was clear."],
  ["Zainab Ali", "owl-11", [66, 80], "Chance Me explained why a school was a likely instead of just giving a label. The reasons are the best part."],
  ["Noah Williams", "owl-12", null, "Tracking five UK applications was easy. The page is a little crowded on my phone and takes a moment to load."],
  ["Fatima Noor", "owl-01", [59, 74], "Final Read told me my essay was 80 words over and showed where to cut. The version history saved me twice."],
  ["Lucas Silva", "owl-02", null, "Cost planner helped me pick a school I can afford instead of just chasing famous names. The numbers were eye-opening."],
  ["Mena Soliman", "owl-03", [53, 66], "Shortlist view called out that I had 8 reaches and no likelies. Fair, but the suggestions felt a bit obvious."],
  ["Aisha Bello", "owl-04", null, "Saved a scholarship before the deadline because of the reminder. Every page links to the official site, which I trust."],
  ["Rohan Patel", "owl-05", [65, 81], "Chance Me is the fastest way I have checked how a school might read my profile. Very clear and quick."],
  ["Sara Qureshi", "owl-06", null, "Final Read said my essay had no named people or places. I added one small scene and it came alive. Good nudge."],
  ["Daniel Okafor", "owl-07", [60, 74], "Keeping UCAS and Common App tasks in one checklist stopped me missing a document. I would like more custom tasks."],
  ["Mei Chen", "owl-08", [56, 67], "Guide Score helped me pick which subject story to tell. Some of the six bars are confusing and I was not sure how they are scored."],
  ["Bilal Ahmed", "owl-09", null, "I like that the plan works back from my earliest deadline. It turns a scary year into small weekly tasks."],
  ["Hannah Weber", "owl-10", [63, 76], "Compared German and Dutch options without opening ten tabs. Costs are clear, though I wanted more test policy detail."],
  ["Ibrahim Al-Sayed", "owl-11", [58, 67], "First Guide Score was 58 and the next step was obvious: fix my activity descriptions. Useful, but I expected a deeper read."],
  ["Priya Nair", "owl-12", null, "Started my essay with a dictionary definition. Final Read told me straight. Rewrote the opening and it was way better."],
  ["Omar Khalid", "owl-01", [61, 76], "Added ten schools and it spotted the imbalance right away. Suggested two likelies that fit my field. One suggestion missed."],
  ["Camille Laurent", "owl-02", null, "Net price view helped my family compare aid at two schools. I filled it in with estimates at first, which was fine."],
  ["Yusuf Rahman", "owl-03", null, "Version history saved a draft I restored a week later. That part is great. The essay check itself feels a bit slow."],
  ["Zara Hussain", "owl-04", [67, 82], "Dashboard is simple and the tools do not waste my time. I check it every Sunday and it has become a routine."],
  ["Kelvin Mensah", "owl-05", [54, 71], "Applied to four scholarships from my saved list. The level filter helped me find undergrad ones I would have missed."],
  ["Elena Rossi", "owl-06", null, "Tried three other sites before this. Arthic is the only one I kept using after a week. No fluff, just useful tools."],
  ["Amara Osei", "owl-07", [62, 78], "Chance Me gave me a target label for a school I thought was out of reach. The reasons helped me see what to strengthen."],
  ["Jack Thornton", "owl-08", null, "My list was six reaches and one likely. Shortlist pointed it out in one screen. I added two safer schools the same night."],
  ["Rania Malik", "owl-09", [59, 73], "Final Read caught that I kept using the same three adjectives. Small tip, big difference on the last read."],
  ["Leo Bianchi", "owl-10", null, "Cost planner made the aid letter easy to understand. I could compare two offers without a spreadsheet."],
  ["Sana Mirza", "owl-11", [63, 79], "Guide Score jumped after I added real numbers to my project descriptions. I finally saw which part of my profile was weak."],
  ["Nia Thompson", "owl-12", null, "The scholarship list had programmes I had never seen on other sites. Always check the official page, like it says."],
  ["Ayaan Siddiqui", "owl-01", [57, 72], "Applications kept my UCAS and US deadlines in one view. Nothing slipped after that."],
  ["Clara Dubois", "owl-02", null, "Final Read is direct without being rude. It told me my intro was generic, and it was right."],
  ["Mateo Ruiz", "owl-03", [68, 83], "Chance Me reads my profile the same way every time, so I can compare schools fairly. The labels stay honest."],
  ["Hana Suzuki", "owl-04", null, "Started my shortlist from scratch in an hour. The compare view for three schools is clean and easy to read."],
  ["Ibrahim Toure", "owl-05", null, "Final Read helped me cut my essay by 150 words without losing the story. I did not agree with every note, but the draft got tighter."],
  ["Ananya Rao", "owl-06", null, "Shortlist showed I had no true target schools. Added two and felt less nervous. The labels are a guide, not a promise, and the page says so."],
  ["Mohammed Farooq", "owl-07", null, "Cost planner made it clear that one cheap option was not cheap after travel and housing. I wish it had more scholarship data for my country."],
  ["Charlotte Evans", "owl-08", null, "Final Read flagged a cliché in my first sentence that I had not noticed after reading it ten times. That alone was worth it."],
  ["Diego Herrera", "owl-09", null, "The scholarship list is easy to scan and the deadline reminders helped. A few links were for graduate programmes, so read carefully."],
  ["Laila Hassan", "owl-10", null, "Guide Score gave me one clear next step instead of ten. I wanted more detail on how the bars are built, but the advice was fair."],
  ["Ethan Brooks", "owl-11", null, "The applications checklist kept me on track during finals week. I would like a way to add my own tasks with notes, but it works."],
  ["Nusrat Jahan", "owl-12", null, "Final Read told me my essay sounded like a list of achievements. Rewriting one paragraph as a small scene made a big difference."],
  ["Aditya Sharma", "owl-01", null, "Comparing three UK universities side by side saved me hours. The page was slow on my old phone, though fine on my laptop."],
  ["Chloé Martin", "owl-02", null, "Cost planner helped my parents see what we would really pay. We used estimates at first and updated them after the aid letter."],
  ["Samuel Boateng", "owl-03", null, "Chance Me gave me a target label for a school I assumed was a reach. The reasons showed what was missing in my profile."],
  ["Maira Siddiqui", "owl-04", null, "Final Read caught that I had written the wrong school name in my supplemental. I was embarrassed and very grateful."],
  ["Jonas Lindqvist", "owl-05", null, "The shortlist balance view is the part I use most. It is simple and does not pretend a school is safe when it is not."],
  ["Valeria Costa", "owl-06", null, "Saved scholarships and checked the official pages like the site says. One deadline had changed, so always verify."],
  ["Tariq Mahmood", "owl-07", null, "I started with no idea where to apply. The university filters helped me build a first list in one evening."],
  ["Sophie Turner", "owl-08", null, "Guide Score said my activities were thin. It was hard to hear, but the suggested fix was specific and doable."],
  ["Kenji Watanabe", "owl-09", null, "Final Read's notes on repetition were sharp. The spelling check missed one name, so I still read it myself before submitting."],
  ["Amna Riaz", "owl-10", null, "Applications kept my UCAS and Common App dates together. I stopped keeping a messy notes file on my phone."],
  ["Lucas Ferreira", "owl-11", null, "The free plan has more than I expected. I would like more universities from Latin America, but the tools themselves are strong."],
  ["Hira Zaman", "owl-12", null, "Final Read asked whether my essay answered the prompt. I had drifted from it, so I rewrote my last paragraph."]
];
