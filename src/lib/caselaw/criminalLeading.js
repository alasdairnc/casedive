/**
 * Leading Supreme Court criminal cases added in December 2026 to fill gaps the
 * relevance test showed (tests/unit/retrievalCoverageSet.js, written first).
 *
 * On Dec 28, 2026 every citation, facts and ratio was read against the
 * judgment itself on api.a2aj.ca: the Court's official summary, plus the
 * paragraphs behind any detail that was in doubt. Notes in brackets about
 * later law are not from the judgment. Facts and ratios are plain words, not
 * quotes.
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
      "A woman was gang-raped by members of a motorcycle club at a former dump. She identified the two accused as attackers. They denied it, saying they only delivered beer, one of them saw a woman having intercourse, and they left after about three minutes. The jury was told it could also convict them as parties to the crime, and it convicted them.",
    ratio:
      "Mere presence at a crime is not enough to make someone a party to it, even if they do nothing to stop it. To aid or abet, there must be something more, such as encouraging the offender, keeping watch, stopping the victim from escaping or being ready to help. Presence can be evidence of aiding if the person knew beforehand that the offence was planned or came to encourage it. The convictions were replaced with acquittals.",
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
      "The accused shot a criminal associate in the back of the head in a van at a gas station, saying he believed the man and another associate were about to kill him. The trial judge left self-defence with the jury, which convicted him of second-degree murder. The Court of Appeal ordered a new trial.",
    ratio:
      "A defence goes to the jury only if it has an air of reality: evidence on which a properly instructed jury acting reasonably could acquit. Nothing here could show it was reasonable to believe there was no way out but to kill, since he had got out of the van and could have fled. Self-defence should not have gone to the jury, and the murder conviction was restored. (Decided under the self-defence rules in force before 2013.)",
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
      "The accused said an armed man punched him, threatened him and forced him to call a friend down to the lobby of the friend's apartment building, where the man shot the friend, who survived. The accused was acquitted of attempted murder but convicted of aggravated assault as a party.",
    ratio:
      "Being threatened does not by itself remove the intent needed to aid an offence, but duress remains a separate excuse. Duress excuses a person who had no safe way out of the threat. A new trial was ordered because the jury was never told that duress could excuse him even if he had that intent.",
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
      "A woman whose violent husband had threatened to kill her and their daughter agreed to pay an undercover officer posing as a hit man to kill him. She was charged with counselling an offence that was not committed and acquitted at trial on the basis of duress.",
    ratio:
      "Duress applies only when someone is threatened for the purpose of making them commit an offence. It is not available to a person who acts against the one threatening them when no one is forcing them to commit a crime; their only defence is self-defence. The acquittal was set aside, but the case was stayed because another trial would be unfair to her.",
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
      "A farmer killed his severely disabled 12-year-old daughter with carbon monoxide, saying he wanted to spare her from pain and further surgery. He was convicted of second-degree murder. The trial judge gave him a much shorter sentence, but the Court of Appeal imposed the mandatory life sentence with no parole for ten years.",
    ratio:
      "Necessity requires imminent peril, no reasonable legal alternative, and proportionality between the harm caused and the harm avoided. There was no air of reality to any of the three, so necessity could not go to the jury, and the mandatory minimum was not cruel and unusual punishment in his case.",
  },
  {
    citation: "[1984] 2 SCR 232",
    title: "Perka v. The Queen",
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
      "Drug smugglers bound for Alaska had mechanical trouble in worsening weather, took shelter on the Canadian coast and unloaded a large cargo of marijuana. They said they landed only for the safety of the ship and crew.",
    ratio:
      "Necessity is an excuse, not a justification. It applies only in urgent situations of clear and imminent peril, where there is no reasonable legal alternative and the harm done is less than the harm avoided. Being involved in a crime when the emergency arose does not by itself rule it out. They had been acquitted, but a new trial was ordered because the jury was not told to consider whether there was a legal alternative.",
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
      "Barring an intoxication defence for general intent offences, even where intoxication reaches a state like automatism, violates ss. 7 and 11(d) of the Charter. Extreme intoxication akin to automatism, proven by the accused on a balance of probabilities with expert evidence, can be a defence; ordinary drunkenness is not. A new trial was ordered. (For violent offences, s. 33.1 of the Criminal Code, rewritten in 2022, now limits this defence.)",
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
      "After drinking and taking magic mushrooms at a party, the accused fell into a psychotic state, broke into a stranger's home and violently attacked the woman inside. The Crown relied on s. 33.1, which barred an extreme-intoxication defence for violent offences.",
    ratio:
      "The old s. 33.1 of the Criminal Code violated ss. 7 and 11(d) of the Charter and was struck down, and the acquittal was restored. Being drunk or high short of automatism is still no defence to assault or sexual assault. (Parliament replaced s. 33.1 in 2022 with a version based on criminal negligence in becoming intoxicated.)",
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
      "After a hockey game a player punched an opponent in the head and kicked him in the stomach; the victim vomited, choked and died within minutes because his epiglottis failed to close his airway. The player was convicted of manslaughter.",
    ratio:
      "An act causes death if it is a contributing cause beyond the trivial (de minimis) range. It did not matter that the victim's malfunctioning epiglottis was also part of the cause, or that the accused did not expect a death. The thin skull rule applies in criminal law too: you take your victim as you find them. The conviction was upheld.",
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
      "A 95-year-old widow was robbed and left hog-tied on her bed with a garment around her neck, and she died of asphyxiation some 24 to 48 hours later. The accused was convicted of second-degree murder.",
    ratio:
      "The basic causation standard is the same for all homicide offences as in Smithers, but is better put to a jury as whether the accused's act was a significant contributing cause of death. First-degree murder under s. 231(5) also requires that the accused's actions were an essential, substantial and integral part of the killing. The conviction was upheld.",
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
      "Police watching for drug couriers at a bus terminal approached a passenger who had stared at an officer. When he pulled his bag away and looked nervous, they had a drug dog sniff it; the dog reacted and drugs were found.",
    ratio:
      "A dog sniff of a traveller's bag is a search under s. 8. The judges split on what police need before using a dog, but six of nine agreed this search was unreasonable because police were acting on speculation or without proper grounds, and the drugs were excluded. The later Chehil decision confirms that the test is reasonable suspicion.",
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
      "Police may use a drug dog without a warrant if they have reasonable suspicion: a reasonable possibility, not probability, of crime, based on objective facts and judged on the whole of the circumstances. The factors here together met that test, so the dog sniff did not breach s. 8. A new trial was ordered.",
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
      "Police followed a driver on a highway to warn him about speeding. He was extremely nervous, had pinkish eyes and gave contradictory travel dates; a drug dog was used and police found 31.5 pounds of marijuana in the rear hatch.",
    ratio:
      "A 5-4 majority held the officers had reasonable suspicion from the erratic driving, extreme nervousness, pinkish eyes, route and contradictory story together, so the dog sniff was lawful. Courts judge reasonable suspicion objectively and may consider an officer's training and experience, but not a hunch. The case was sent back for trial.",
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
      "Investigating a beating death, police entered the trailer where the suspect was sleeping without a warrant or permission, woke him and arrested him after seeing blood on his shirt. They later seized shoes, cigarettes and cash.",
    ratio:
      "Police generally need a warrant to enter a home to make an arrest, except in hot pursuit. The court left open whether other urgent situations are an exception; s. 529.3 of the Criminal Code now covers them. The entry breached s. 8, he was not properly told of his right to counsel, and the evidence was excluded. His murder conviction was set aside and a new trial ordered.",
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
      "A 911 call from an apartment was cut off before the caller spoke. The man at the door told police there was no problem and tried to close it; officers forced their way in and found his common-law wife crying and injured.",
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
      "Police may search areas of a home outside the arrested person's physical control, but close to the arrest, only if they have reason to suspect a safety risk the search would address, and the search must be carefully limited to that risk. That test was met here, so the drugs were admitted.",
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
      "In 1990 a 5-4 majority held that random vehicle stops are arbitrary detentions under s. 9 but were justified under s. 1 for checking licences, insurance, mechanical fitness and sobriety. The Supreme Court overturned the s. 1 part in December 2026 in Quebec (Attorney General) v. Luamba, 2026 SCC 45, because of evidence of racial profiling, and struck down Quebec's random-stop law. It did not rule directly on other provinces' similar laws. Fixed checkpoints that stop every car are different.",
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
      "Students have a reduced expectation of privacy at school. A teacher or principal may search a student without a warrant on reasonable grounds to believe a school rule has been broken and evidence will be found, as long as the search is reasonable; the vice-principal was not acting as an agent of the police.",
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
      "A technician found nude images of an underage student on a teacher's school-issued laptop; the school passed the laptop and copied files to police, who searched them without a warrant.",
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
      "In two cases, police had unverified tips that a phone number was being used to sell drugs. Undercover officers called the numbers, asked for drugs and arranged to meet. Both men were charged and claimed entrapment.",
    ratio:
      "Police may offer someone the chance to commit a crime only if they already reasonably suspect that the person, or a phone number or place, is involved in that crime. A bare tip that a number sells drugs is not enough, but what is said on the call before the offer can add to it. Ahmad was not entrapped because his answers backed up the tip first; Williams was, so his charges were stayed.",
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
      "A man arrested for murder spoke to a lawyer, then said 18 times in police interviews that he did not want to talk. The officer kept questioning him and he made admissions that helped identify him.",
    ratio:
      "The right to silence does not require police to stop questioning when a detainee says they want to stay silent. Continued questioning is judged under the confessions rule: whether the statement was voluntary and the person could still freely choose whether to speak. Persistent questioning can make a statement involuntary, but the trial judge found these admissions were freely made, and a 5-4 majority upheld the conviction.",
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
      "A driver arrested for impaired driving in the early hours was told about legal aid but not that he could get free, immediate advice from duty counsel through a toll-free number printed on the officer's card. He made an incriminating statement and took breathalyzer tests.",
    ratio:
      "Under s. 10(b) police must tell every detainee about the right to counsel, including any duty counsel and legal aid services that exist and how to reach them. If the person asks for a lawyer, police must give a reasonable chance to call and hold off questioning. The statement and breath results were excluded.",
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
      "A person who must go with police to the station for a breath test, facing a charge if they refuse, is detained and must be told of the right to counsel under s. 10(b). He was not, so the breath results were excluded.",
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
      "Failing to comply with a bail condition requires subjective fault: the Crown must prove the accused knowingly or recklessly breached the condition. Bail conditions should be few, necessary and tied to the bail grounds, and courts should impose them with restraint. The convictions were quashed and a new trial ordered.",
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
      "A man charged with aggravated assault for a violent group attack on a bus driver, caught on video, was detained for public safety and to maintain confidence in the administration of justice. A reviewing judge released him.",
    ratio:
      "Detention to maintain confidence in the administration of justice (s. 515(10)(c)) is a separate ground and is not limited to rare or exceptional cases. The judge weighs all the circumstances, including the strength of the case, the gravity of the offence, how it was committed and whether a long prison term is possible, from the view of a reasonable, informed member of the public. The detention order was restored.",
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
      "An 18-year-old pleaded guilty to dangerous driving causing death and bodily harm after driving an unsafe car erratically on slippery roads. The trial judge gave him 18 months in jail; the Court of Appeal changed it to a conditional sentence.",
    ratio:
      "A conditional sentence (served in the community) is a real punishment that should usually include punitive conditions such as house arrest. Under the law at the time, it was available when the offence had no minimum prison term, the sentence was under two years, and serving it in the community would not endanger the public and fit the purposes of sentencing. The jail sentence was restored here, though he did not have to serve it. (Section 742.1 has since been amended and also rules out some serious offences.)",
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
      "A drunk driver lost control of his car and two passengers died. He pleaded guilty and was sentenced to six and a half years; the Court of Appeal cut it to four years.",
    ratio:
      "Sentencing ranges are guides, not rigid limits. An appeal court may change a sentence only if it is demonstrably unfit or the judge made an error that affected it. The six-and-a-half-year prison term was restored, but the driving ban was shortened.",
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
      "The accused and a four-year-old girl's mother sexually abused the girl. When a friend took the child away, he threatened the mother to get her brought back. He pleaded guilty to sexual interference and attempted extortion.",
    ratio:
      "Sentences for sexual offences against children must reflect their profound harm and Parliament's higher maximums. Mid-single-digit penitentiary terms are normal, and upper-single-digit and double-digit terms should not be rare or exceptional. The six-year sentence for sexual interference was restored.",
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
      "The blanket rape-shield rule in the old s. 276 was struck down because it could exclude evidence essential to a fair defence. Sexual history cannot be used to suggest a complainant is more likely to have consented or is less believable; it is admitted only for a specific relevant purpose after the judge weighs its value against its harm. (Parliament passed a new s. 276 in 1992, which still restricts this evidence.)",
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
      "A retirement-home manager was charged with assaulting five elderly residents. By trial four had died and the fifth could not testify, so the Crown relied on statements they had given, including videotaped statements to police. He was convicted of some charges at trial, but the Court of Appeal excluded the statements and acquitted him. This appeal was about one resident's videotaped statement.",
    ratio:
      "Hearsay is presumed inadmissible. Under the principled approach it is admitted only if it is necessary and reliable enough, either because of how the statement was made or because its truth can be tested in some way other than cross-examination. Judges may look at evidence that supports or contradicts it. This statement was not reliable enough, and the acquittals were upheld.",
  },
];
