/**
 * Leading Supreme Court criminal cases added in December 2026 to fill gaps the
 * relevance test showed (tests/unit/retrievalCoverageSet.js, written first).
 *
 * Every citation, the facts and the holding were checked against a published
 * source on Dec 12, 2026 (the Supreme Court's own decisions site, Wikipedia's
 * case articles, vLex headnotes, or a law-school case comment). Facts and
 * ratios are written in plain words, not quoted.
 *
 * Most entries carry `onlyIfScenarioMentions`: each case is about one fact
 * pattern (a drug dog, a 911 call, a school search), so it is offered only
 * when the scenario mentions it. That keeps a wider corpus from leaking into
 * unrelated questions.
 */
export const criminalLeadingCases = [
  // ── Parties, defences, causation ────────────────────────────────────────
  {
    citation: "[1979] 2 SCR 881",
    title: "Dunlop and Sylvester v. The Queen",
    year: 1979,
    court: "SCC",
    topics: ["Parties to an Offence", "Aiding and Abetting", "s. 21"],
    tags: [
      "mere presence",
      "just watching",
      "was there",
      "watched",
      "never touched",
      "didn't touch",
      "did not touch",
      "aiding",
      "abetting",
      "party to the offence",
      "bystander",
    ],
    onlyIfScenarioMentions: [
      "watching",
      "watched",
      "was there",
      "i was there",
      "present",
      "never touched",
      "didn't touch",
      "did not touch",
      "bystander",
      "just there",
      "aiding",
      "abetting",
    ],
    facts:
      "Two men were at a dump where a young woman was sexually assaulted by members of a motorcycle gang. They admitted being there but said they took no part, and they were convicted as parties.",
    ratio:
      "Being present at a crime is not enough to make someone a party to it. To aid or abet, the person must do something that encourages or helps the offence, such as being there by prior agreement or to deter interference, knowing what is happening.",
  },
  {
    citation: "2002 SCC 29",
    title: "R. v. Cinous",
    year: 2002,
    court: "SCC",
    topics: ["Self-Defence", "Air of Reality", "Murder"],
    tags: [
      "self-defence",
      "self defence",
      "air of reality",
      "about to kill me",
      "going to kill me",
      "believed he would kill",
      "jury",
      "defence put to the jury",
    ],
    onlyIfScenarioMentions: [
      "jury",
      "air of reality",
      "about to kill",
      "going to kill",
      "kill me",
    ],
    facts:
      "The accused shot a man in the back of the head at a gas station, saying he believed the man and an accomplice were about to kill him. The trial judge left self-defence with the jury and the accused was acquitted.",
    ratio:
      "A defence goes to the jury only if it has an air of reality: evidence on which a properly instructed jury acting reasonably could acquit. Where the accused had obvious alternatives to killing, such as leaving or going to police, self-defence had no air of reality, and the murder conviction was restored.",
  },
  {
    citation: "[1995] 2 SCR 973",
    title: "R. v. Hibbert",
    year: 1995,
    court: "SCC",
    topics: ["Duress", "Parties to an Offence", "Mens Rea"],
    tags: [
      "duress",
      "forced me",
      "at gunpoint",
      "gun to my head",
      "threatened to kill me",
      "made me do it",
      "under threat",
    ],
    onlyIfScenarioMentions: [
      "duress",
      "forced me",
      "forced to",
      "gunpoint",
      "gun to my head",
      "threatened to kill me",
      "made me",
      "under threat",
    ],
    facts:
      "The accused was forced at gunpoint to lead a gunman to a friend's apartment building and call the friend down, and the gunman shot the friend. The accused was convicted as a party to aggravated assault.",
    ratio:
      "Being threatened does not by itself remove the intent needed to aid an offence, but duress remains a separate excuse. Duress excuses a person who had no safe way out of the threat, and the jury must be told so; a new trial was ordered.",
  },
  {
    citation: "2013 SCC 3",
    title: "R. v. Ryan",
    year: 2013,
    court: "SCC",
    topics: ["Duress", "Self-Defence", "Domestic Abuse"],
    tags: [
      "duress",
      "abusive husband",
      "hired someone to kill",
      "pay someone to kill",
      "hit man",
      "hitman",
      "counselling",
    ],
    onlyIfScenarioMentions: [
      "duress",
      "hire",
      "hired",
      "pay someone",
      "paid someone",
      "hit man",
      "hitman",
      "forced me",
      "forced to",
      "gunpoint",
    ],
    facts:
      "A woman who said her husband had abused and threatened her for years tried to hire an undercover officer posing as a hit man to kill him. She was charged with counselling murder and acquitted at trial on the basis of duress.",
    ratio:
      "Duress applies only when someone is compelled by threats to commit an offence against a third party. It is not available to a person who acts against the very person threatening them; that situation is governed by self-defence. The acquittal was set aside and a stay entered.",
  },
  {
    citation: "2001 SCC 1",
    title: "R. v. Latimer",
    year: 2001,
    court: "SCC",
    topics: ["Necessity", "Murder", "Charter", "s. 12"],
    tags: [
      "necessity",
      "no other choice",
      "end suffering",
      "suffering",
      "mercy killing",
      "imminent peril",
    ],
    onlyIfScenarioMentions: [
      "necessity",
      "suffering",
      "mercy",
      "no other choice",
    ],
    facts:
      "A farmer killed his severely disabled 12-year-old daughter with carbon monoxide to spare her from pain and further surgery. He was convicted of second-degree murder and given the mandatory life sentence with ten years before parole.",
    ratio:
      "Necessity requires imminent peril, no reasonable legal alternative, and proportionality between the harm caused and the harm avoided. None was present, so necessity could not go to the jury, and the mandatory minimum was not cruel and unusual punishment.",
  },
  {
    citation: "[1984] 2 SCR 232",
    title: "R. v. Perka",
    year: 1984,
    court: "SCC",
    topics: ["Necessity", "Drug Importing", "Excuse"],
    tags: ["necessity", "no other choice", "emergency", "imminent peril"],
    onlyIfScenarioMentions: [
      "necessity",
      "emergency",
      "no other choice",
      "storm",
    ],
    facts:
      "Drug smugglers whose ship broke down came ashore in Canada with a large load of marijuana and said they landed only to save their lives.",
    ratio:
      "Necessity is an excuse, not a justification. It applies only in urgent situations of clear and imminent peril where compliance with the law is demonstrably impossible and there is no reasonable legal alternative.",
  },
  {
    citation: "[1994] 3 SCR 63",
    title: "R. v. Daviault",
    year: 1994,
    court: "SCC",
    topics: ["Extreme Intoxication", "Automatism", "Sexual Assault"],
    tags: [
      "extreme intoxication",
      "intoxication",
      "no memory",
      "blacked out",
      "automatism",
      "too drunk",
    ],
    onlyIfScenarioMentions: [
      "intoxication",
      "intoxicated",
      "no memory",
      "blacked out",
      "blackout",
      "automatism",
      "too drunk",
    ],
    facts:
      "A chronic alcoholic drank most of a bottle of brandy and sexually assaulted a woman who used a wheelchair; he said he remembered nothing.",
    ratio:
      "Barring an intoxication defence for general intent offences, even where intoxication reaches a state like automatism, violates ss. 7 and 11(d) of the Charter. Extreme intoxication akin to automatism, proven by the accused on a balance of probabilities with expert evidence, can be a defence.",
  },
  {
    citation: "2022 SCC 18",
    title: "R. v. Brown",
    year: 2022,
    court: "SCC",
    topics: ["Extreme Intoxication", "Automatism", "Charter", "s. 33.1"],
    tags: [
      "extreme intoxication",
      "magic mushrooms",
      "no memory",
      "automatism",
      "self-induced intoxication",
      "s. 33.1",
    ],
    onlyIfScenarioMentions: [
      "intoxication",
      "intoxicated",
      "no memory",
      "blacked out",
      "blackout",
      "automatism",
      "mushrooms",
      "psilocybin",
    ],
    facts:
      "After drinking and taking magic mushrooms at a party, the accused broke into a home and violently attacked a woman, and had no memory of it. The Crown relied on s. 33.1, which barred an extreme-intoxication defence for violent offences.",
    ratio:
      "The 1995 version of s. 33.1 of the Criminal Code violated ss. 7 and 11(d) of the Charter and was struck down. (Parliament replaced it in 2022 with a new s. 33.1 based on criminal negligence in becoming intoxicated.)",
  },
  {
    citation: "[1978] 1 SCR 506",
    title: "Smithers v. The Queen",
    year: 1978,
    court: "SCC",
    topics: ["Manslaughter", "Causation", "Thin Skull"],
    tags: [
      "causation",
      "caused his death",
      "medical condition",
      "thin skull",
      "died",
      "kicked",
    ],
    onlyIfScenarioMentions: [
      "medical",
      "condition",
      "nobody knew",
      "thin skull",
      "choked",
      "heart",
      "causation",
    ],
    facts:
      "After a hockey game a player punched and kicked an opponent in the stomach; the victim vomited, choked and died because of an unusual malfunction of his epiglottis.",
    ratio:
      "An act causes death if it is a contributing cause beyond the trivial (de minimis) range. Under the thin skull rule the accused takes the victim as he finds him, so an unforeseen medical vulnerability does not break the chain of causation.",
  },
  {
    citation: "2001 SCC 78",
    title: "R. v. Nette",
    year: 2001,
    court: "SCC",
    topics: ["Murder", "Causation", "Robbery"],
    tags: [
      "causation",
      "significant contributing cause",
      "caused the death",
      "died later",
      "tied up",
    ],
    onlyIfScenarioMentions: [
      "tied up",
      "contributing cause",
      "significant contributing",
      "causation",
      "cause of death",
      "caused his death",
      "caused her death",
      "caused the death",
    ],
    facts:
      "An elderly widow was robbed and left hog-tied in her home and died of suffocation about a day or two later.",
    ratio:
      "The causation standard for all homicide offences is the same as in Smithers, better described as whether the accused's act was a significant contributing cause of death. It need not be the only or main cause.",
  },

  // ── Police powers: dogs, homes, cars, schools, computers ─────────────────
  {
    citation: "2008 SCC 18",
    title: "R. v. Kang-Brown",
    year: 2008,
    court: "SCC",
    topics: ["Charter", "s. 8", "Sniffer Dog", "Search and Seizure"],
    tags: [
      "sniffer dog",
      "drug dog",
      "dog sniff",
      "police dog",
      "bus station",
      "bus terminal",
      "backpack",
    ],
    onlyIfScenarioMentions: [
      "dog",
      "dogs",
      "sniff",
      "sniffer",
      "canine",
      "k9",
      "k-9",
    ],
    facts:
      "Police at a bus terminal approached a passenger who seemed nervous and had a drug dog sniff his bag; the dog reacted and drugs were found.",
    ratio:
      "A sniffer-dog sniff of a person's belongings is a search under s. 8. Police may use a dog without a warrant only on reasonable suspicion that drugs are present; here there was none, so the search was unreasonable and the drugs were excluded.",
  },
  {
    citation: "2013 SCC 49",
    title: "R. v. Chehil",
    year: 2013,
    court: "SCC",
    topics: ["Charter", "s. 8", "Sniffer Dog", "Reasonable Suspicion"],
    tags: [
      "sniffer dog",
      "drug dog",
      "dog sniff",
      "reasonable suspicion",
      "airport",
      "luggage",
      "bag",
    ],
    onlyIfScenarioMentions: [
      "dog",
      "dogs",
      "sniff",
      "sniffer",
      "canine",
      "k9",
      "k-9",
    ],
    facts:
      "Police flagged an air passenger from the flight manifest (one-way ticket bought late with cash, travelling alone) and had a drug dog sniff his checked bag, which held cocaine.",
    ratio:
      "Reasonable suspicion means a reasonable possibility, not probability, of crime, judged on the whole of the circumstances. The factors here together gave reasonable suspicion, so the dog sniff did not breach s. 8.",
  },
  {
    citation: "2013 SCC 50",
    title: "R. v. MacKenzie",
    year: 2013,
    court: "SCC",
    topics: ["Charter", "s. 8", "Sniffer Dog", "Traffic Stop"],
    tags: [
      "sniffer dog",
      "drug dog",
      "dog sniff",
      "pulled over",
      "highway",
      "nervous",
      "traffic stop",
    ],
    onlyIfScenarioMentions: [
      "dog",
      "dogs",
      "sniff",
      "sniffer",
      "canine",
      "k9",
      "k-9",
    ],
    facts:
      "A driver stopped for speeding on a highway seemed very nervous and gave inconsistent travel details; the officer called a drug dog, which found marijuana in the trunk.",
    ratio:
      "A narrow majority held the officer had reasonable suspicion from the driver's nervousness, route and story, so the dog sniff was lawful. Courts judge reasonable suspicion objectively, giving weight to an officer's training and experience.",
  },
  {
    citation: "[1997] 2 SCR 13",
    title: "R. v. Feeney",
    year: 1997,
    court: "SCC",
    topics: ["Charter", "s. 8", "Warrantless Entry", "Arrest in a Home"],
    tags: [
      "warrantless entry",
      "entered my home",
      "walked into my",
      "came into my house",
      "trailer",
      "no warrant",
      "without a warrant",
      "arrested me at home",
    ],
    onlyIfScenarioMentions: [
      "home",
      "house",
      "apartment",
      "trailer",
      "basement",
      "living room",
      "bedroom",
      "residence",
      "dwelling",
      "condo",
    ],
    onlyIfScenarioMentionsAll: [["arrest", "arrested", "arresting"]],
    facts:
      "Investigating a beating death, police entered the trailer where the suspect was sleeping without a warrant, woke and arrested him, and later found the victim's property.",
    ratio:
      "Police generally need a warrant to enter a home to make an arrest, absent hot pursuit or exigent circumstances. The warrantless entry breached s. 8 and the evidence was excluded.",
  },
  {
    citation: "[1999] 1 SCR 311",
    title: "R. v. Godoy",
    year: 1999,
    court: "SCC",
    topics: ["Charter", "s. 8", "911 Call", "Police Duty to Protect Life"],
    tags: [
      "911 call",
      "911",
      "hung up",
      "disconnected call",
      "forced their way in",
      "everything was fine",
    ],
    onlyIfScenarioMentions: [
      "911",
      "9-1-1",
      "emergency call",
      "hung up",
      "disconnected call",
    ],
    facts:
      "A 911 call from an apartment was cut off. Police went there, the man at the door said there was no problem, and officers forced their way in and found his injured wife.",
    ratio:
      "Police have a common-law duty to protect life, which justifies forced entry into a home to find a 911 caller and make sure they are safe. The entry is limited to that purpose; it does not allow a general search of the home.",
  },
  {
    citation: "2022 SCC 11",
    title: "R. v. Stairs",
    year: 2022,
    court: "SCC",
    topics: ["Charter", "s. 8", "Search Incident to Arrest", "Home"],
    tags: [
      "search incident to arrest",
      "looked around",
      "living room",
      "arrested in my home",
      "plain view",
      "basement",
    ],
    onlyIfScenarioMentions: [
      "home",
      "house",
      "apartment",
      "trailer",
      "basement",
      "living room",
      "bedroom",
      "residence",
      "dwelling",
      "condo",
    ],
    onlyIfScenarioMentionsAll: [["arrest", "arrested", "arresting"]],
    facts:
      "Responding to a 911 report of a man hitting a woman in a car, police entered a home, arrested the man in the basement and then scanned the next room, where they saw methamphetamine in plain view.",
    ratio:
      "Searching a home incident to arrest is allowed in areas outside the arrested person's physical control only if police have reason to suspect a safety risk, and the search must be done in a reasonable way. That test was met here.",
  },
  {
    citation: "[1998] 1 SCR 51",
    title: "R. v. Caslake",
    year: 1998,
    court: "SCC",
    topics: ["Charter", "s. 8", "Search Incident to Arrest", "Vehicle"],
    tags: [
      "search incident to arrest",
      "inventory search",
      "towed",
      "impounded",
      "searched my car",
      "hours later",
    ],
    onlyIfScenarioMentions: ["car", "vehicle", "truck"],
    onlyIfScenarioMentionsAll: [
      [
        "towed",
        "impound",
        "impounded",
        "inventory",
        "hours later",
        "hours after",
        "next day",
      ],
      [
        "police",
        "officer",
        "officers",
        "arrest",
        "arrested",
        "cop",
        "cops",
        "rcmp",
      ],
    ],
    facts:
      "After a man was arrested for a marijuana offence, his car was towed and an officer searched it hours later for an inventory, finding cash and cocaine.",
    ratio:
      "A search incident to arrest must be truly for a valid purpose connected to the arrest (safety, preventing escape, finding evidence), and the officer must have that purpose in mind. An inventory search is not incident to arrest; the search breached s. 8, though the evidence was admitted.",
  },
  {
    citation: "[1990] 1 SCR 1257",
    title: "R. v. Ladouceur",
    year: 1990,
    court: "SCC",
    topics: ["Charter", "s. 9", "Random Vehicle Stops", "s. 1"],
    tags: [
      "random stop",
      "random vehicle stop",
      "stopped at random",
      "licence and insurance",
      "check my licence",
      "routine check",
    ],
    onlyIfScenarioMentions: [
      "random",
      "randomly",
      "licence",
      "license",
      "insurance",
      "registration",
    ],
    facts:
      "A driver was pulled over in a random stop with no reason to suspect anything and found to be driving while suspended.",
    ratio:
      "Random vehicle stops are arbitrary detentions under s. 9, but they are justified under s. 1 for checking licences, insurance, mechanical fitness and sobriety. Police may not use such a stop as a pretext for an unrelated search.",
  },
  {
    citation: "[1998] 3 SCR 393",
    title: "R. v. M. (M.R.)",
    year: 1998,
    court: "SCC",
    topics: ["Charter", "s. 8", "School Search", "Youth"],
    tags: [
      "vice-principal",
      "vice principal",
      "principal",
      "school search",
      "searched at school",
      "school dance",
    ],
    onlyIfScenarioMentions: ["principal", "vice-principal", "teacher"],
    onlyIfScenarioMentionsAll: [
      ["school"],
      [
        "search",
        "searched",
        "searching",
        "pockets",
        "locker",
        "bag",
        "backpack",
      ],
    ],
    facts:
      "A vice-principal, told a student would sell drugs at a school dance, searched him with a police officer present and found marijuana.",
    ratio:
      "Students have a reduced expectation of privacy at school. A teacher or principal may search a student without a warrant on reasonable grounds to believe a school rule has been broken and evidence will be found, as long as the search is reasonable; the principal was not acting as an agent of police.",
  },
  {
    citation: "2012 SCC 53",
    title: "R. v. Cole",
    year: 2012,
    court: "SCC",
    topics: ["Charter", "s. 8", "Work Computer", "Privacy"],
    tags: [
      "work laptop",
      "work computer",
      "employer",
      "school board",
      "illegal images",
      "handed it to police",
    ],
    onlyIfScenarioMentions: ["laptop", "computer", "computers"],
    onlyIfScenarioMentionsAll: [
      [
        "police",
        "officer",
        "officers",
        "rcmp",
        "warrant",
        "charged",
        "arrested",
      ],
    ],
    facts:
      "A technician found nude images of a student on a teacher's school-issued laptop; the school board gave the laptop to police, who searched it without a warrant.",
    ratio:
      "People have a reasonable, though reduced, expectation of privacy in personal information on a work computer when personal use is allowed. An employer cannot consent to a police search on the employee's behalf, so the warrantless police search breached s. 8 (the evidence was admitted).",
  },
  {
    citation: "2020 SCC 11",
    title: "R. v. Ahmad",
    year: 2020,
    court: "SCC",
    topics: ["Entrapment", "Dial-a-Dope", "Abuse of Process"],
    tags: [
      "entrapment",
      "entrapped",
      "undercover officer",
      "called my phone",
      "phone number",
      "dial-a-dope",
      "unverified tip",
    ],
    onlyIfScenarioMentions: [
      "phone",
      "cell",
      "text",
      "texted",
      "called",
      "call",
      "tip",
      "number",
    ],
    onlyIfScenarioMentionsAll: [["entrapment", "entrapped", "undercover"]],
    facts:
      "Acting on unverified tips that phone numbers were used to sell drugs, undercover officers called the numbers and asked to buy drugs.",
    ratio:
      "Police may offer someone the chance to commit a crime only if they already reasonably suspect that the person, or a phone number or place, is involved in that crime. A bare tip that a number sells drugs is not enough before the offer is made; without it the accused is entrapped and the charge is stayed.",
  },

  // ── Questioning and counsel ─────────────────────────────────────────────
  {
    citation: "2007 SCC 48",
    title: "R. v. Singh",
    year: 2007,
    court: "SCC",
    topics: ["Charter", "s. 7", "Right to Silence", "Confessions"],
    tags: [
      "right to silence",
      "remain silent",
      "stay silent",
      "kept questioning",
      "interrogation",
      "detective",
      "confessed",
    ],
    onlyIfScenarioMentions: [
      "silent",
      "silence",
      "interrogation",
      "interrogated",
    ],
    facts:
      "A detained murder suspect said 18 times during an interview that he did not want to talk, but the officer kept questioning him and he made admissions.",
    ratio:
      "The right to silence does not require police to stop questioning when a detainee says they want to stay silent. Continued questioning is judged under the confessions rule: whether the statement was voluntary and the will of the detainee was not overborne.",
  },
  {
    citation: "[1994] 3 SCR 173",
    title: "R. v. Bartle",
    year: 1994,
    court: "SCC",
    topics: ["Charter", "s. 10(b)", "Duty Counsel", "Impaired Driving"],
    tags: [
      "duty counsel",
      "legal aid",
      "free lawyer",
      "toll-free number",
      "1-800 number",
      "never told",
      "right to counsel",
    ],
    onlyIfScenarioMentions: [
      "duty counsel",
      "legal aid",
      "free lawyer",
      "toll-free",
      "1-800",
      "free legal",
    ],
    facts:
      "A driver arrested for impaired driving was read a rights card that did not mention free duty counsel or the toll-free legal aid number, and he gave breath samples.",
    ratio:
      "Under s. 10(b) police must tell a detainee about the right to counsel, including the existence of duty counsel and legal aid and how to reach them, give a reasonable chance to call, and hold off questioning. The breath evidence was excluded.",
  },
  {
    citation: "[1985] 1 SCR 613",
    title: "R. v. Therens",
    year: 1985,
    court: "SCC",
    topics: ["Charter", "s. 10(b)", "Detention", "Breathalyzer"],
    tags: [
      "breathalyzer",
      "breath sample",
      "breath demand",
      "go to the station",
      "call a lawyer",
      "refused to let me call",
      "detention",
    ],
    onlyIfScenarioMentions: [
      "breathalyzer",
      "breathalyser",
      "breath sample",
      "breath test",
      "breath demand",
      "blow into",
    ],
    onlyIfScenarioMentionsAll: [["lawyer", "counsel"]],
    facts:
      "After crashing into a tree, a driver was made to go to the police station for a breathalyzer test and was not told he could call a lawyer.",
    ratio:
      "A breath demand is a detention, which triggers the right to counsel under s. 10(b), including psychological detention where a person reasonably feels they must comply. The breach meant the breath results were excluded.",
  },

  // ── Bail ────────────────────────────────────────────────────────────────
  {
    citation: "2020 SCC 14",
    title: "R. v. Zora",
    year: 2020,
    court: "SCC",
    topics: ["Bail", "Breach of Conditions", "s. 145", "Mens Rea"],
    tags: [
      "breach of bail",
      "bail conditions",
      "failing to comply",
      "fail to comply",
      "curfew check",
      "answer the door",
      "release conditions",
    ],
    onlyIfScenarioMentions: [
      "bail",
      "release order",
      "conditions",
      "curfew",
      "breach",
    ],
    facts:
      "A man released on bail with a condition to answer the door for police curfew checks failed to come to the door twice and was charged with breaching his bail.",
    ratio:
      "Failing to comply with a bail condition requires subjective fault: the Crown must prove the accused knowingly or recklessly breached the condition. Bail conditions should be few, necessary and tied to the bail grounds, and courts should impose them with restraint.",
  },
  {
    citation: "2015 SCC 27",
    title: "R. v. St-Cloud",
    year: 2015,
    court: "SCC",
    topics: ["Bail", "s. 515(10)(c)", "Public Confidence", "Detention"],
    tags: [
      "denied bail",
      "bail denied",
      "detained",
      "public confidence",
      "confidence in the administration of justice",
      "tertiary ground",
      "video",
    ],
    onlyIfScenarioMentions: ["confidence", "tertiary", "515(10)(c)"],
    facts:
      "A man charged with aggravated assault for a violent attack on a bus driver, caught on video, was detained to maintain confidence in the administration of justice.",
    ratio:
      "Detention to maintain confidence in the administration of justice (s. 515(10)(c)) is a separate ground and is not limited to rare or exceptional cases. The judge weighs the strength of the case, the gravity of the offence, its circumstances and the possible penalty, from the view of a reasonable, informed member of the public.",
  },

  // ── Driving and sentencing ──────────────────────────────────────────────
  {
    citation: "2008 SCC 5",
    title: "R. v. Beatty",
    year: 2008,
    court: "SCC",
    topics: ["Dangerous Driving", "Mens Rea", "Marked Departure"],
    tags: [
      "dangerous driving",
      "momentary lapse",
      "drifted",
      "centre line",
      "oncoming traffic",
      "marked departure",
    ],
    onlyIfScenarioMentions: [
      "momentary",
      "moment",
      "lapse",
      "inattention",
      "drifted",
      "distracted",
      "few seconds",
      "second",
      "marked departure",
    ],
    facts:
      "A driver's truck crossed the centre line for a few seconds for no apparent reason and hit an oncoming car, killing three people.",
    ratio:
      "Dangerous driving requires a marked departure from the standard of care of a reasonable driver. A momentary lapse of attention, without more, is not enough; the acquittals were restored.",
  },
  {
    citation: "2000 SCC 5",
    title: "R. v. Proulx",
    year: 2000,
    court: "SCC",
    topics: ["Sentencing", "Conditional Sentence", "House Arrest"],
    tags: [
      "dangerous driving",
      "dangerous driving causing death",
      "conditional sentence",
      "house arrest",
      "serve my sentence at home",
      "at home instead of jail",
      "serve my time at home",
    ],
    onlyIfScenarioMentions: [
      "conditional sentence",
      "house arrest",
      "home instead",
      "serve my time at home",
      "serve my sentence at home",
    ],
    facts:
      "An 18-year-old pleaded guilty to dangerous driving causing death and bodily harm after driving an unsafe car erratically on slippery roads.",
    ratio:
      "A conditional sentence (served in the community) is a real punishment that should usually include punitive conditions such as house arrest. It is available when the sentence is under two years and serving it in the community would not endanger the public and fits the purposes of sentencing.",
  },
  {
    citation: "2015 SCC 64",
    title: "R. v. Lacasse",
    year: 2015,
    court: "SCC",
    topics: ["Sentencing", "Impaired Driving Causing Death", "Appeals"],
    tags: [
      "sentence appeal",
      "sentencing range",
      "above the usual range",
      "lower my sentence",
      "impaired driving causing death",
      "court of appeal",
    ],
    onlyIfScenarioMentions: ["sentence", "sentencing", "sentenced"],
    facts:
      "A drunk driver who lost control and killed two passengers pleaded guilty and was sentenced to six and a half years; the Court of Appeal cut it to four years.",
    ratio:
      "Sentencing ranges are guides, not rigid limits. An appeal court may change a sentence only if it is demonstrably unfit or the judge made an error that affected it; the original sentence was restored.",
  },
  {
    citation: "2020 SCC 9",
    title: "R. v. Friesen",
    year: 2020,
    court: "SCC",
    topics: ["Sentencing", "Sexual Offences Against Children"],
    tags: [
      "sexual interference",
      "child",
      "sexual offence against a child",
      "child sexual abuse",
      "sentencing principles",
      "higher sentences",
    ],
    onlyIfScenarioMentions: [
      "child",
      "children",
      "kid",
      "minor",
      "sexual interference",
    ],
    facts:
      "The accused sexually assaulted a four-year-old girl and then tried to extort her mother, and pleaded guilty to sexual interference and attempted extortion.",
    ratio:
      "Sentences for sexual offences against children must reflect their profound harm and Parliament's higher maximums; mid-single-digit penitentiary terms are normal and substantially higher sentences are often appropriate. The six-year sentence was restored.",
  },

  // ── Evidence ────────────────────────────────────────────────────────────
  {
    citation: "[1991] 2 SCR 577",
    title: "R. v. Seaboyer",
    year: 1991,
    court: "SCC",
    topics: ["Sexual Assault", "Rape Shield", "Charter", "Evidence"],
    tags: [
      "sexual history",
      "past sexual history",
      "prior sexual activity",
      "rape shield",
      "cross-examine the complainant",
      "question the complainant",
    ],
    onlyIfScenarioMentions: [
      "sexual history",
      "sexual activity",
      "rape shield",
      "past relationships",
    ],
    facts:
      "Two men charged with sexual assault challenged the Criminal Code rules that barred them from questioning complainants about their sexual history.",
    ratio:
      "The blanket rape-shield rule in the old s. 276 was struck down because it could exclude evidence essential to a fair defence. Sexual history cannot be used to suggest a complainant is more likely to have consented or is less believable; it is admitted only for a specific relevant purpose after the judge weighs its value against its harm.",
  },
  {
    citation: "2006 SCC 57",
    title: "R. v. Khelawon",
    year: 2006,
    court: "SCC",
    topics: ["Evidence", "Hearsay", "Principled Approach"],
    tags: [
      "hearsay",
      "died before trial",
      "video statement",
      "videotaped statement",
      "statement to police",
      "can't testify",
    ],
    onlyIfScenarioMentions: [
      "hearsay",
      "died before",
      "video statement",
      "videotaped",
      "statement to police",
      "police statement",
      "unable to testify",
      "can't testify",
    ],
    facts:
      "A care-home manager was charged with assaulting elderly residents; one complainant died before trial and the Crown relied on his videotaped statement to police.",
    ratio:
      "Hearsay is admissible under the principled approach only if it is necessary and reliable. Reliability can come from the way the statement was made or from evidence that confirms it; here it was not reliable enough and was excluded.",
  },
];
