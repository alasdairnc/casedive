export const criminalCases = [
  // ── CHARTER: SECTION 11(b) (DELAY) ─────────────────────────
  {
    citation: "2016 SCC 27",
    title: "R. v. Jordan",
    year: 2016,
    court: "SCC",
    topics: ["Charter", "s. 11(b)", "Trial Delay", "Stay of Proceedings"],
    tags: [
      "unreasonable delay",
      "trial delay",
      "delay",
      "stayed",
      "too long",
      "time limits",
      "ceilings",
      "institutional delay",
      "11b",
      "jordan",
    ],
    facts:
      "The accused was charged with drug offences. The delay between the charges and the end of the trial was 49.5 months, well beyond historical norms.",
    ratio:
      "Establishes a hard ceiling beyond which delay is presumptively unreasonable: 18 months for provincial courts without a preliminary inquiry, and 30 months for superior courts or cases with a preliminary inquiry. Exceeding the ceiling mandates a stay of proceedings absent exceptional circumstances.",
  },

  // ── CHARTER: SECTION 24(2) (EXCLUSION OF EVIDENCE) ────────
  {
    citation: "2009 SCC 32",
    title: "R. v. Grant",
    year: 2009,
    court: "SCC",
    topics: [
      "Charter",
      "s. 24(2)",
      "s. 9",
      "Arbitrary Detention",
      "Exclusion of Evidence",
    ],
    tags: [
      "admissibility",
      "grant test",
      "charter breach",
      "detention",
      "firearm",
      "police conduct",
      "court exclude",
      "exclude the evidence",
      "exclude evidence",
      "exclude a statement",
    ],
    facts:
      "A young Black man was stopped by three police officers while walking down the street. The Supreme Court found he was psychologically detained without reasonable suspicion, leading to the discovery of a firearm.",
    ratio:
      "Establishes the three-part 'Grant test' for excluding evidence under s. 24(2): (1) the seriousness of the Charter-infringing state conduct, (2) the impact of the breach on the Charter-protected interests of the accused, and (3) society's interest in the adjudication of the case on its merits.",
  },
  {
    citation: "2004 SCC 52",
    title: "R. v. Mann",
    year: 2004,
    court: "SCC",
    topics: [
      "Charter",
      "s. 9",
      "Investigative Detention",
      "Search and Seizure",
    ],
    tags: [
      "investigative detention",
      "reasonable suspicion",
      "pat down",
      "s. 9",
      "s. 8",
    ],
    facts:
      "Police detained a suspect while investigating a break and enter and conducted a protective pat-down search, during which an officer reached into his pocket and found marijuana.",
    ratio:
      "Recognizes a limited common-law power of investigative detention based on reasonable suspicion of a link to a recent crime, with a protective pat-down only where officer safety justifies it. Reaching into the pocket went beyond that pat-down, so the marijuana was excluded and the acquittal restored.",
  },
  {
    citation: "2009 SCC 33",
    title: "R. v. Suberu",
    year: 2009,
    court: "SCC",
    topics: ["Charter", "s. 10(b)", "Right to Counsel", "Detention"],
    tags: ["right to counsel", "immediate advice", "detention", "s. 10(b)"],
    facts:
      "Police stopped and detained the accused during a fraud investigation and delayed providing Charter right-to-counsel advice.",
    ratio:
      "Section 10(b) rights are triggered immediately on detention, and police must provide access to counsel without delay subject only to narrow operational safety limits.",
  },

  // ── CHARTER: SECTION 8 (SEARCH & SEIZURE) ─────────────────
  {
    citation: "2017 SCC 59",
    // Digital-privacy case: offered only when the scenario mentions the technology.
    onlyIfScenarioMentions: [
      "text",
      "texts",
      "text message",
      "text messages",
      "texting",
      "messages",
      "phone",
      "phones",
      "cellphone",
      "cell phone",
      "smartphone",
    ],
    title: "R. v. Marakah",
    year: 2017,
    court: "SCC",
    topics: ["Charter", "s. 8", "Search and Seizure", "Privacy"],
    tags: [
      "text messages",
      "cell phones",
      "electronic evidence",
      "reasonable expectation of privacy",
    ],
    facts:
      "Police seized the accused's cell phone and his accomplice's cell phone, finding incriminating text messages relating to firearms trafficking. The accused challenged the search of the text messages found on the accomplice's phone.",
    ratio:
      "An accused can have a reasonable expectation of privacy in text messages sent to and found on another person's seized phone, depending on the totality of circumstances. The sender implicitly retains a privacy interest in the electronic conversation.",
  },
  {
    citation: "2013 SCC 60",
    // Digital-privacy case: offered only when the scenario mentions the technology.
    onlyIfScenarioMentions: [
      "computer",
      "computers",
      "laptop",
      "tablet",
      "hard drive",
      "device",
      "devices",
    ],
    title: "R. v. Vu",
    year: 2013,
    court: "SCC",
    topics: ["Charter", "s. 8", "Search and Seizure", "Computers"],
    tags: ["warrant", "computer search", "electronic devices", "privacy"],
    facts:
      "Police obtained a warrant to search a residence for theft of electricity but the warrant did not specifically authorize the search of computers. Police found a computer and searched it, discovering evidence of marijuana production.",
    ratio:
      "A warrant authorizing the search of a place does not implicitly authorize the search of computers or cell phones found within that place. Specific prior authorization is required to search personal electronic devices due to their uniquely high privacy interests.",
  },

  // ── SEXUAL ASSAULT & CONSENT ──────────────────────────────
  {
    citation: "[1999] 1 SCR 330",
    title: "R. v. Ewanchuk",
    year: 1999,
    court: "SCC",
    topics: ["Sexual Assault", "Consent", "Mens Rea"],
    tags: [
      "implied consent",
      "sexual assault",
      "myth",
      "affirmative consent",
      "rape",
    ],
    facts:
      "The accused sexually assaulted a complainant who came to his trailer for a job interview. He argued she 'impliedly consented' by not physically resisting his advances.",
    ratio:
      "There is no defence of 'implied consent' to sexual assault in Canadian law. Consent must be given affirmatively. The trier of fact must determine whether the complainant subjectively consented in her mind. Furthermore, the accused's belief in consent must be based on reasonable steps.",
  },
  {
    citation: "2011 SCC 28",
    title: "R. v. J.A.",
    year: 2011,
    court: "SCC",
    topics: ["Sexual Assault", "Consent", "Incapacity"],
    tags: [
      "unconscious",
      "choking",
      "prior agreement",
      "revocation of consent",
    ],
    facts:
      "The accused and his partner agreed that he would choke her to the point of unconsciousness and then perform sexual acts on her while she was passed out.",
    ratio:
      "An individual cannot legally consent in advance to sexual activity that occurs while they are unconscious. Under s. 273.1 of the Criminal Code, consent requires a conscious, operating mind capable of revoking the consent at any time during the sexual activity.",
  },
  {
    citation: "2019 SCC 33",
    title: "R. v. Barton",
    year: 2019,
    court: "SCC",
    topics: ["Sexual Assault", "Murder", "Evidence"],
    tags: [
      "rape shield",
      "indigenous victim",
      "prejudice",
      "prior sexual history",
      "s. 276",
    ],
    facts:
      "An Indigenous woman was found dead in a motel room. The accused claimed her death was the result of an accidental injury during consensual sexual activity. The trial was characterized by prejudiced stereotyping regarding the victim's sex work.",
    ratio:
      "Evidence of a complainant's sexual history (including sex work) is strictly governed by the s. 276 rape shield provisions. Judges must explicitly instruct juries to dispel myths and stereotypes regarding Indigenous women and sex workers to ensure a fair trial.",
  },
  {
    citation: "[1991] 2 SCR 714",
    title: "R. v. Jobidon",
    year: 1991,
    court: "SCC",
    topics: ["Assault", "Consent", "Bodily Harm"],
    tags: ["assault", "consent to fight", "bodily harm", "public policy"],
    facts:
      "The accused participated in a consensual fistfight that resulted in serious bodily harm to the other participant.",
    ratio:
      "As a matter of public policy, there is generally no valid consent defence to assaults causing serious hurt in street-fight contexts, especially where bodily harm is intended or likely.",
  },
  {
    citation: "2021 SCC 37",
    title: "R. v. Khill",
    year: 2021,
    court: "SCC",
    topics: ["Assault", "Self-Defence", "Reasonableness"],
    tags: [
      "self-defence",
      "self defence",
      "reasonableness",
      "proportionality",
      "use of force",
      "defend myself",
      "protect my family",
      "intruder",
      "broke into",
      "s. 34",
    ],
    // A use-of-force case: only when the scenario has a fight, an attack or a
    // defence in it (not every scenario with "home" in it).
    onlyIfScenarioMentions: [
      "self-defence",
      "self defence",
      "self-defense",
      "self defense",
      "defend",
      "defended",
      "defending",
      "protect",
      "protecting",
      "intruder",
      "broke into",
      "attack",
      "attacked",
      "fight",
      "fought",
      "confrontation",
      "came at me",
      "jumped me",
      "threatened me",
      "shot",
      "stabbed",
      "kill me",
    ],
    facts:
      "The accused shot and killed a person he believed was stealing from his truck in his driveway, raising self-defence.",
    ratio:
      "Self-defence under s. 34 requires a contextual reasonableness assessment of the accused's perception of threat and proportionality of the force used.",
  },

  // ── FRAUD (s. 380) ────────────────────────────────────────
  {
    citation: "[1993] 2 SCR 5",
    title: "R. v. Théroux",
    year: 1993,
    court: "SCC",
    topics: ["Fraud", "Mens Rea", "Deprivation"],
    tags: [
      "fraud",
      "s. 380",
      "dishonesty",
      "deceit",
      "investors",
      "misrepresentation",
    ],
    facts:
      "The accused, through his company, took deposits from people buying homes in a residential project after telling them the deposits were insured when they were not. The company failed and most depositors lost their money.",
    ratio:
      "Fraud needs a dishonest act (deceit, falsehood or other fraudulent means) that causes deprivation, which includes putting the victim's economic interests at risk. The mental element is subjective knowledge of the dishonest act and that it could cause that deprivation; a belief that the victims would not lose in the end is no defence.",
  },
  {
    citation: "[1993] 2 SCR 29",
    title: "R. v. Zlatic",
    year: 1993,
    court: "SCC",
    topics: ["Fraud", "Other Fraudulent Means"],
    tags: [
      "fraud",
      "s. 380",
      "other fraudulent means",
      "dishonesty",
      "misuse of funds",
      "gambling",
    ],
    facts:
      "The accused bought merchandise on credit from suppliers for his business, then took the proceeds and gambled them away, leaving the suppliers unpaid.",
    ratio:
      "Other fraudulent means covers any means a reasonable person would see as dishonest, even without a lie. Using money that others rely on for an unauthorized purpose that puts their interests at risk can be fraud.",
  },
  {
    citation: "[1978] 2 SCR 1175",
    title: "R. v. Olan",
    year: 1978,
    court: "SCC",
    topics: ["Fraud", "Deprivation"],
    tags: [
      "fraud",
      "defraud",
      "s. 380",
      "dishonesty",
      "deprivation",
      "risk of prejudice",
      "economic interests",
    ],
    facts:
      "The accused took control of a company and had it trade its sound investments for debentures of another company they controlled, which were of doubtful value.",
    ratio:
      "To defraud has two elements, dishonesty and deprivation. Deprivation is met by detriment, prejudice or risk of prejudice to the victim's economic interests; no actual loss has to be proven.",
  },

  // ── SENTENCING & GLADUE RIGHTS ────────────────────────────
  {
    citation: "[1999] 1 SCR 688",
    title: "R. v. Gladue",
    year: 1999,
    court: "SCC",
    topics: ["Sentencing", "Indigenous Offenders", "s. 718.2(e)"],
    tags: [
      "gladue report",
      "aboriginal",
      "incarceration principles",
      "restorative justice",
    ],
    facts:
      "An Indigenous woman fatally stabbed her common-law husband. During sentencing, the judge failed to consider her Indigenous background as a mitigating factor under s. 718.2(e).",
    ratio:
      "Section 718.2(e) requires sentencing judges to consider the unique systemic and background factors affecting Indigenous offenders, and to explicitly consider all available sanctions other than imprisonment that are reasonable under the circumstances.",
  },
  {
    citation: "2012 SCC 13",
    title: "R. v. Ipeelee",
    year: 2012,
    court: "SCC",
    topics: ["Sentencing", "Indigenous Offenders", "Long-Term Offenders"],
    tags: ["gladue analysis", "aboriginal", "breach of condition"],
    facts:
      "Involved two Indigenous offenders who breached long-term supervision orders. The lower courts failed to appropriately apply Gladue principles.",
    ratio:
      "Reaffirms and forcefully expands R. v. Gladue. Gladue principles apply to all Indigenous offenders in every sentencing context (including breaches of long-term orders). Courts must take judicial notice of the systemic factors affecting Indigenous peoples, such as the legacy of colonialism and residential schools.",
  },

  // ── IMPAIRED DRIVING & BREATHALYZERS ──────────────────────
  {
    citation: "2005 SCC 42",
    title: "R. v. Woods",
    year: 2005,
    court: "SCC",
    topics: ["Impaired Driving", "Charter", "s. 10(b)"],
    tags: [
      "right to counsel",
      "breathalyzer",
      "roadside screening",
      "ASD",
      "forthwith",
    ],
    facts:
      "After a roadside screening (ASD) demand the accused gave no sample at the roadside. Only later, at the detachment and after speaking to counsel, did he give a screening sample; it registered a fail and was used to justify breathalyzer demands.",
    ratio:
      '"Forthwith" in the roadside screening provision means immediately. A screening sample given later at the detachment was not a valid one, so it could not justify the breathalyzer demand, and the acquittal was upheld.',
  },
  {
    citation: "2012 SCC 57",
    title: "R. v. St-Onge Lamoureux",
    year: 2012,
    court: "SCC",
    topics: ["Impaired Driving", "Evidence", "Over 80"],
    tags: [
      "breathalyzer accuracy",
      "presumption",
      "Carter defence",
      "evidence to the contrary",
      "charter",
      "detention",
      "reasonable grounds",
    ],
    facts:
      "Parliament severely restricted the 'evidence to the contrary' defence (the Carter defence) for impaired driving, making it exceptionally difficult to challenge breathalyzer results.",
    ratio:
      "Upheld most legislative limits restricting challenges to breathalyzer accuracy, reaffirming that the state's interest in preventing drunk driving justifies stringent evidentiary presumptions against the accused, provided the machine is properly maintained and operated.",
  },
  {
    // Was listed as "R. v. Smith, 2015 SCC 34" until Dec 2026, but that
    // citation is the medical cannabis (s. 7) case; the content below is Lloyd.
    citation: "2016 SCC 13",
    title: "R. v. Lloyd",
    year: 2016,
    court: "SCC",
    topics: ["Drug Trafficking", "CDSA", "Sentencing", "s. 12"],
    tags: [
      "cdsa",
      "trafficking",
      "possession for the purpose of trafficking",
      "mandatory minimum",
      "section 5",
      "cruel and unusual punishment",
      "cocaine",
    ],
    facts:
      "The accused was convicted of possession for the purpose of trafficking and, because of a prior drug conviction within ten years, faced the one-year mandatory minimum in CDSA s. 5(3)(a)(i)(D).",
    ratio:
      "The one-year mandatory minimum for trafficking by an offender with a prior designated drug conviction violates s. 12 of the Charter because it can catch conduct, such as sharing a small amount with a friend, where a year in jail would be grossly disproportionate.",
  },

  // ── DISCLOSURE & EVIDENCE ─────────────────────────────────
  {
    citation: "[1991] 3 SCR 326",
    title: "R. v. Stinchcombe",
    year: 1991,
    court: "SCC",
    topics: ["Disclosure", "Charter", "s. 7", "Fair Trial"],
    tags: ["crown obligation", "withholding evidence", "witness statements"],
    facts:
      "The Crown prosecutor withheld statements given by a key witness from the defence, believing they were not relevant or trustworthy.",
    ratio:
      "The Crown has a constitutional obligation under s. 7 of the Charter to disclose all relevant information to the defence, whether exculpatory or inculpatory. Withholding evidence violates the right to make full answer and defence.",
  },

  // ── THE OAKES TEST (CHARTER JUSTIFICATION) ────────────────
  {
    citation: "[1986] 1 SCR 103",
    title: "R. v. Oakes",
    year: 1986,
    court: "SCC",
    topics: [
      "Charter",
      "s. 1",
      "s. 11(d)",
      "Presumption of Innocence",
      "Reasonable Limits",
    ],
    tags: [
      "oakes test",
      "justification",
      "proportionality",
      "section 1",
      "narcotics",
      "reverse onus",
      "limit is justified",
      "limit justified",
      "reasonable limit",
      "justify a limit",
    ],
    facts:
      "The accused was found with narcotics. A provision in the law required him to prove he was not trafficking, reversing the presumption of innocence under s. 11(d).",
    ratio:
      "Establishes the 'Oakes test' for justifying Charter infringements under Section 1: The law must have a pressing and substantial objective, and the means must be proportional (rationally connected, minimally impairing, and balancing salutary/deleterious effects). The reverse onus provision failed the minimal impairment test.",
  },
  {
    citation: "[1980] 2 SCR 331",
    title: "R. v. McLaughlin",
    onlyIfScenarioMentions: [
      "computer",
      "computers",
      "laptop",
      "data",
      "program",
      "programs",
      "files",
      "hacked",
      "hacking",
      "password",
      "account",
    ],
    year: 1980,
    court: "SCC",
    topics: ["Theft", "Criminal Code", "Computers"],
    tags: [
      "theft",
      "s. 287",
      "computer data",
      "telecommunication facility",
      "colour of right",
    ],
    facts:
      "The accused used a computer, without colour of right, to obtain internal programs of the computer and information from other persons' files stored on it. He was charged with theft of a telecommunication service under s. 287(1)(b) of the Criminal Code.",
    ratio:
      "A computer is a 'data processing facility', not a 'telecommunication facility' within s. 287(1)(b) of the Criminal Code: although intelligence was transmitted within the machine, it was not emitted to or received by outside facilities. Unauthorized computer use therefore did not constitute theft of a telecommunication, and the conviction was set aside. (Parliament later enacted the dedicated unauthorized-use-of-computer offence, s. 342.1.)",
  },
  {
    citation: "[1988] 1 SCR 963",
    title: "R. v. Stewart",
    onlyIfScenarioMentions: [
      "confidential",
      "information",
      "data",
      "trade secret",
      "list",
      "names",
      "customer",
      "employee list",
      "secret",
      "secrets",
    ],
    year: 1988,
    court: "SCC",
    topics: ["Theft", "Property", "Confidential Information"],
    tags: [
      "theft",
      "s. 322",
      "confidential information",
      "intangible property",
      "what is property",
    ],
    facts:
      "A man was hired to obtain the names, addresses and telephone numbers of a hotel's employees and offered a hotel security guard money for that confidential information. He was charged in connection with attempting to take it.",
    ratio:
      "Confidential information, by itself, is not 'property' capable of being stolen under the Criminal Code. Copying or memorizing confidential information deprives the owner of nothing tangible, so it is not theft (s. 322). The decision marks the outer limit of what can be the subject of theft.",
  },
  {
    citation: "[1990] 1 SCR 852",
    title: "R. v. Lavallee",
    year: 1990,
    court: "SCC",
    topics: ["Domestic Assault", "Self-Defence", "Battered Woman Syndrome"],
    tags: [
      "domestic violence",
      "intimate partner",
      "self-defence",
      "spouse",
      "assault",
    ],
    facts:
      "The accused shot her abusive partner after prolonged domestic violence and raised self-defence supported by expert evidence.",
    ratio:
      "Confirms that self-defence reasonableness must be assessed contextually, including the reality of intimate-partner violence and power dynamics over time.",
  },
  // ── CRIMINAL LIABILITY & FAULT ────────────────────────────
  {
    citation: "[1978] 2 SCR 1299",
    title: "R. v. Sault Ste. Marie (City)",
    year: 1978,
    court: "SCC",
    topics: ["Criminal Law", "Mens Rea", "Strict Liability"],
    tags: [
      "regulatory offences",
      "absolute liability",
      "strict liability",
      "due diligence defence",
    ],
    facts:
      "The city was charged with pollution after waste leaked into a creek. The case centered on what level of mental fault is required for regulatory vs criminal offences.",
    ratio:
      "Created three categories of offences: (1) Mens rea offences (require proof of intent), (2) Strict liability (the Crown doesn't need to prove intent, but the accused can avoid conviction by proving they exercised 'due diligence'), and (3) Absolute liability (no fault required).",
  },
  // ── SECTION 7 & FUNDAMENTAL JUSTICE ───────────────────────
  {
    citation: "[1985] 2 SCR 486",
    title: "Re B.C. Motor Vehicle Act",
    year: 1985,
    court: "SCC",
    topics: ["Charter", "s. 7", "Principles of Fundamental Justice"],
    tags: ["substantive justice", "absolute liability jail", "mens rea"],
    facts:
      "The BC government created an absolute liability offence for driving while prohibited, which mandated a minimum jail term even if the driver didn't know they were prohibited.",
    ratio:
      "Ruled that the 'Principles of Fundamental Justice' in Section 7 are not just procedural but substantive. It is unconstitutional to send someone to jail for an absolute liability offence that requires no mental element (mens rea).",
  },
  {
    citation: "2013 SCC 72",
    title: "Canada (AG) v. Bedford",
    year: 2013,
    court: "SCC",
    topics: ["Charter", "s. 7", "Prostitution"],
    tags: ["sex work", "safety", "overbreadth", "grossly disproportionate"],
    facts:
      "Sex workers challenged three provisions of the Criminal Code (keeping a bawdy house, living on the avails, and communicating in public) arguing they made their work dangerous.",
    ratio:
      "Struck down Canada's prostitution laws. The laws were found to be arbitrary, overbroad, or grossly disproportionate because they prevented sex workers from taking safety measures (like working indoors or hiring security), violating their Section 7 right to security of the person.",
  },
  // ── SECTION 8: WARRANTS & PRIVACY ─────────────────────────
  {
    citation: "[1984] 2 SCR 145",
    title: "Hunter v. Southam Inc.",
    year: 1984,
    court: "SCC",
    topics: ["Charter", "s. 8", "Search and Seizure"],
    tags: [
      "reasonable expectation of privacy",
      "warrant requirement",
      "prior authorization",
    ],
    facts:
      "Combines investigators searched the offices of Southam Inc. under a broad administrative statute without a neutral warrant.",
    ratio:
      "The seminal s. 8 case. Established that the purpose of Section 8 is to protect reasonable expectations of privacy. Ruled that 'prior authorization' (a warrant from a neutral and impartial arbiter) is generally required for a search to be reasonable.",
  },
  {
    citation: "2004 SCC 67",
    title: "R. v. Tessling",
    year: 2004,
    court: "SCC",
    topics: ["Charter", "s. 8", "Search and Seizure", "Privacy"],
    tags: ["flir", "infrared", "heat sensing", "marijuana grow op"],
    facts:
      "Police flew a plane over the accused's house using Forward Looking Infra-Red (FLIR) technology to detect heat patterns consistent with a marijuana grow op.",
    ratio:
      "At the time, the court ruled that heat patterns escaping a home are 'waste heat' and do not reveal intimate details of private life; therefore, FLIR usage did not violate a reasonable expectation of privacy under s. 8.",
  },
  // ── EXCLUSION OF EVIDENCE (PRE-GRANT) ─────────────────────
  {
    citation: "[1997] 1 SCR 607",
    title: "R. v. Stillman",
    year: 1997,
    court: "SCC",
    topics: ["Charter", "s. 24(2)", "Exclusion of Evidence"],
    tags: ["conscriptive evidence", "bodily samples", "trial fairness"],
    facts:
      "Police forcibly took hair samples and teeth impressions from a youth suspect without a warrant or consent.",
    ratio:
      "Established the pre-2009 framework for evidence exclusion. Classified evidence as either 'conscriptive' (compelled from the accused) or 'non-conscriptive'. Conscriptive evidence was almost always excluded as it was seen as fundamentally unfair to the trial process.",
  },
  // ── EXTRADITION & SECTION 12 ──────────────────────────────
  {
    citation: "2001 SCC 7",
    title: "United States v. Burns",
    year: 2001,
    court: "SCC",
    topics: ["Charter", "s. 7", "s. 12", "Extradition"],
    tags: ["death penalty", "assurances", "extradition to us"],
    facts:
      "The Canadian government sought to extradite two individuals to Washington State to face murder charges without seeking assurances that the death penalty would not be applied.",
    ratio:
      "Ruled that extraditing someone to a country where they face the death penalty without assurances violates the Charter (specifically s. 7 and the evolving standards of s. 12 regarding cruel and unusual punishment).",
  },
  {
    citation: "2022 SCC 19",
    title: "R. v. Bissonnette",
    year: 2022,
    court: "SCC",
    topics: ["Charter", "s. 12", "Sentencing"],
    tags: [
      "life without parole",
      "consecutive sentences",
      "cruel and unusual punishment",
      "quebec mosque shooting",
    ],
    facts:
      "The shooter in the Quebec City mosque shooting was sentenced to multiple consecutive 25-year blocks, effectively resulting in life without the possibility of parole for 40+ years.",
    ratio:
      "Consecutive life sentences that result in life without the realistic possibility of parole are 'cruel and unusual punishment' and violate s. 12 of the Charter. Such sentences deny the possibility of personal rehabilitation and human dignity.",
  },

  // ── SECTION 8: DIGITAL PRIVACY (INTERNET & PHONES) ────────
  {
    citation: "2014 SCC 43",
    // Digital-privacy case: offered only when the scenario mentions the technology.
    onlyIfScenarioMentions: [
      "internet",
      "online",
      "ip address",
      "isp",
      "website",
      "download",
      "downloaded",
      "uploaded",
      "file sharing",
      "peer-to-peer",
      "subscriber",
      "email",
    ],
    title: "R. v. Spencer",
    year: 2014,
    court: "SCC",
    topics: ["Charter", "s. 8", "Search and Seizure", "Privacy"],
    tags: [
      "internet",
      "ip address",
      "isp subscriber information",
      "anonymity",
      "reasonable expectation of privacy",
      "warrantless",
    ],
    facts:
      "Police obtained the name and address of an internet subscriber from an ISP, without a warrant, by matching it to an IP address used to share child pornography. The accused argued this was an unreasonable search.",
    ratio:
      "There is a reasonable expectation of privacy in the subscriber information linked to anonymous internet activity, because it tends to reveal intimate details of the user's biographical core. Obtaining it from an ISP without prior judicial authorization or other lawful authority is a search under s. 8 and was unreasonable (though on these facts the evidence was admitted under s. 24(2)).",
  },
  {
    citation: "2014 SCC 77",
    // Digital-privacy case: offered only when the scenario mentions the technology.
    onlyIfScenarioMentions: [
      "phone",
      "phones",
      "cellphone",
      "cell phone",
      "smartphone",
      "mobile",
    ],
    title: "R. v. Fearon",
    year: 2014,
    court: "SCC",
    topics: ["Charter", "s. 8", "Search Incident to Arrest", "Cell Phones"],
    tags: [
      "cell phone search",
      "search incident to arrest",
      "robbery",
      "digital privacy",
      "warrantless",
    ],
    facts:
      "Following an arrest for an armed robbery, police searched the accused's cell phone without a warrant, finding a draft text message and photographs of a firearm.",
    ratio:
      "Police may search a cell phone incident to a lawful arrest, but only within strict limits: the search must be truly incidental to the arrest, tailored in scope to its purpose, and police must take detailed notes of what they examine. A general or exploratory rummaging through a phone's contents is not permitted.",
  },

  // ── SECTION 9: ARBITRARY DETENTION (MODERN) ───────────────
  {
    citation: "2019 SCC 34",
    title: "R. v. Le",
    year: 2019,
    court: "SCC",
    topics: ["Charter", "s. 9", "Arbitrary Detention", "Exclusion of Evidence"],
    tags: [
      "arbitrary detention",
      "psychological detention",
      "police entry",
      "racial profiling",
      "social context",
      "s. 24(2)",
    ],
    facts:
      "Three officers entered the private backyard of a townhouse where five young racialized men were talking, questioned them, and demanded identification, with no reasonable suspicion of any offence.",
    ratio:
      "A detention under s. 9 arose the moment police entered the backyard, and it was arbitrary because there were no reasonable grounds. The detention analysis must account for the impact of race and the broader social context of how racialized people experience police encounters. The evidence was excluded under s. 24(2).",
  },

  // ── UTTERING THREATS ──────────────────────────────────────
  {
    citation: "[1991] 3 SCR 72",
    title: "R. v. McCraw",
    year: 1991,
    court: "SCC",
    topics: ["Uttering Threats", "Criminal Code", "s. 264.1"],
    tags: [
      "uttering threats",
      "s. 264.1",
      "serious bodily harm",
      "threat",
      "objective test",
    ],
    facts:
      "The accused sent letters to three women threatening to rape them and was charged with uttering threats to cause serious bodily harm under s. 264.1(1)(a).",
    ratio:
      "'Serious bodily harm' in s. 264.1 means any hurt or injury, physical or psychological, that interferes in a substantial way with the integrity, health or well-being of the victim. Whether words amount to a threat is decided objectively, in context, from the standpoint of a reasonable person; a threat to rape can be a threat to cause serious bodily harm.",
  },

  // ── EVIDENCE: CREDIBILITY & REASONABLE DOUBT ──────────────
  {
    citation: "[1991] 1 SCR 742",
    title: "R. v. W.(D.)",
    year: 1991,
    court: "SCC",
    topics: ["Evidence", "Credibility", "Reasonable Doubt"],
    tags: [
      "credibility",
      "reasonable doubt",
      "jury instruction",
      "burden of proof",
      "w(d)",
    ],
    facts:
      "In a trial turning on whether the trier of fact believed the complainant or the accused, the defence argued the jury charge improperly framed the issue as a simple choice between the two versions.",
    ratio:
      "Where credibility is central, the trier of fact must apply reasonable doubt to credibility: (1) if they believe the accused, acquit; (2) if they do not believe the accused but are left in reasonable doubt by that evidence, acquit; (3) even if not left in doubt by the accused's evidence, they must acquit unless the evidence they do accept proves guilt beyond a reasonable doubt.",
  },

  // ── SECTION 12: MANDATORY MINIMUM SENTENCES ───────────────
  {
    citation: "2015 SCC 15",
    title: "R. v. Nur",
    year: 2015,
    court: "SCC",
    topics: ["Charter", "s. 12", "Mandatory Minimum", "Sentencing"],
    tags: [
      "mandatory minimum",
      "cruel and unusual punishment",
      "firearms",
      "s. 95",
      "reasonable hypothetical",
      "grossly disproportionate",
    ],
    facts:
      "The accused challenged the three-year mandatory minimum sentence for possession of a loaded prohibited firearm under s. 95 of the Criminal Code.",
    ratio:
      "A mandatory minimum sentence violates s. 12 if it is grossly disproportionate either for the offender before the court or in reasonably foreseeable ('reasonable hypothetical') applications. The s. 95 mandatory minimums were struck down because they could capture licensing-type conduct far less serious than the offence's core, producing grossly disproportionate sentences.",
  },

  // ── HOMICIDE: MENS REA ────────────────────────────────────
  {
    citation: "[1990] 2 SCR 633",
    title: "R. v. Martineau",
    year: 1990,
    court: "SCC",
    topics: ["Murder", "Mens Rea", "Charter", "s. 7"],
    tags: [
      "murder",
      "subjective foresight",
      "constructive murder",
      "s. 230",
      "fundamental justice",
    ],
    facts:
      "The accused took part in a robbery during which his companion shot and killed the occupants. He was convicted of murder under the constructive (felony) murder provision, which did not require any foresight of death.",
    ratio:
      "A conviction for murder requires proof beyond a reasonable doubt of subjective foresight of death. The constructive-murder provision (then s. 213, now s. 230), which permitted a murder conviction without that foresight, violated ss. 7 and 11(d) of the Charter and was struck down.",
  },
  {
    citation: "[1993] 3 SCR 3",
    title: "R. v. Creighton",
    year: 1993,
    court: "SCC",
    topics: ["Manslaughter", "Mens Rea", "Criminal Negligence"],
    tags: [
      "unlawful act manslaughter",
      "objective foreseeability",
      "bodily harm",
      "s. 222",
      "fault",
    ],
    facts:
      "The accused injected another person with cocaine, with her consent; she died. He was charged with unlawful act manslaughter.",
    ratio:
      "The mens rea of unlawful act manslaughter is objective foreseeability of the risk of bodily harm that is neither trivial nor transitory, arising from a dangerous unlawful act — foreseeability of death is not required. The standard is that of a reasonable person in the circumstances of the accused.",
  },

  // ── CONFESSIONS & INTERROGATION ───────────────────────────
  {
    citation: "2000 SCC 38",
    title: "R. v. Oickle",
    year: 2000,
    court: "SCC",
    topics: ["Confessions", "Voluntariness", "Evidence"],
    tags: [
      "confessions rule",
      "voluntariness",
      "threats or promises",
      "oppression",
      "operating mind",
      "police trickery",
      "interrogation",
    ],
    facts:
      "The accused confessed to setting a series of fires during a police interrogation that involved suggestions of leniency and psychological pressure. The admissibility of the confession was challenged.",
    ratio:
      "Restates the common-law confessions rule: a statement to a person in authority is inadmissible unless the Crown proves beyond a reasonable doubt that it was voluntary. Voluntariness is assessed contextually through threats or promises, oppression, the operating-mind requirement, and police trickery that would shock the community.",
  },

  // ── PARTIES TO AN OFFENCE ─────────────────────────────────
  {
    citation: "2010 SCC 13",
    title: "R. v. Briscoe",
    year: 2010,
    court: "SCC",
    topics: ["Parties to an Offence", "Mens Rea", "s. 21"],
    tags: [
      "aiding and abetting",
      "party liability",
      "wilful blindness",
      "s. 21(1)",
      "knowledge",
      "intent",
      "party to the offence",
      "getaway driver",
      "drove them",
      "lookout",
      "helped them",
      "involved in",
      "didn't know",
    ],
    facts:
      "The accused drove a group to a secluded golf course, handed one of them pliers, told the 13-year-old victim to be quiet and watched while she was raped and murdered. He was acquitted at trial because the judge found he did not know the others meant to commit the crimes.",
    ratio:
      "To be liable as an aider or abettor under s. 21(1), the Crown must prove the accused did or omitted something to assist or encourage the principal, intended to do so, and knew the principal intended to commit the offence. Wilful blindness — deliberately declining to inquire once one's suspicion is aroused — can substitute for actual knowledge. The trial judge had not considered it, so a new trial was ordered.",
  },

  // ── BAIL / JUDICIAL INTERIM RELEASE ───────────────────────
  {
    citation: "2017 SCC 27",
    title: "R. v. Antic",
    year: 2017,
    court: "SCC",
    topics: ["Bail", "Charter", "s. 11(e)", "Judicial Interim Release"],
    tags: [
      "bail",
      "ladder principle",
      "release",
      "surety",
      "cash bail",
      "reasonable bail",
      "s. 515",
    ],
    facts:
      "An accused was detained when a bail review judge insisted on a cash deposit, despite other adequate forms of release being available.",
    ratio:
      "The right not to be denied reasonable bail without just cause (s. 11(e)) requires courts to follow the 'ladder principle' in s. 515: release on the least onerous form of bail appropriate, moving up the ladder only as necessary. Conditions must address a statutory ground for detention, not punish the accused or change behaviour; a cash deposit should not be required where other forms suffice.",
  },

  // ── DANGEROUS DRIVING ─────────────────────────────────────
  {
    citation: "2012 SCC 26",
    title: "R. v. Roy",
    year: 2012,
    court: "SCC",
    topics: ["Dangerous Driving", "Mens Rea", "Criminal Code"],
    tags: [
      "dangerous driving",
      "marked departure",
      "modified objective standard",
      "criminal negligence",
      "s. 320",
    ],
    facts:
      "In poor winter visibility, the accused drove his motorhome from a stop onto a highway into the path of an oncoming tractor-trailer; the collision killed his passenger. He was convicted of dangerous driving causing death.",
    ratio:
      "The mens rea of dangerous driving is a marked departure from the standard of care a reasonable person would observe in the accused's circumstances (a modified objective standard). A momentary lapse or simple carelessness sufficient for civil negligence is not enough; the trier of fact must identify how the driving was a marked departure.",
  },

  // ── SECTION 8: STRIP SEARCH ───────────────────────────────
  {
    citation: "2001 SCC 83",
    title: "R. v. Golden",
    year: 2001,
    court: "SCC",
    topics: ["Charter", "s. 8", "Strip Search", "Search Incident to Arrest"],
    tags: [
      "strip search",
      "search incident to arrest",
      "reasonable grounds",
      "dignity",
      "s. 8",
    ],
    facts:
      "Police strip-searched the accused in the stairwell of a restaurant after arresting him for drug trafficking, seizing cocaine.",
    ratio:
      "A strip search is inherently humiliating and is permissible incident to arrest only where police have reasonable and probable grounds for the strip search itself (beyond those grounding the arrest) and conduct it reasonably — generally at a police station, absent exigent circumstances. The search here breached s. 8.",
  },

  // ── SECTION 10(b): SCOPE OF RIGHT TO COUNSEL ──────────────
  {
    citation: "2010 SCC 35",
    title: "R. v. Sinclair",
    year: 2010,
    court: "SCC",
    topics: ["Charter", "s. 10(b)", "Right to Counsel", "Interrogation"],
    tags: [
      "right to counsel",
      "interrogation",
      "counsel present",
      "custodial questioning",
      "s. 10(b)",
    ],
    facts:
      "After arrest for murder, the accused spoke briefly with counsel twice, then repeatedly asked to have his lawyer present during a lengthy interrogation; police continued questioning.",
    ratio:
      "Section 10(b) does not give a detainee the right to have counsel present throughout a custodial interrogation. The right is generally satisfied by a reasonable opportunity to consult counsel at the outset; a further consultation is required only where changed circumstances make it necessary (such as a new procedure or a significant change in jeopardy).",
  },

  // ── ENTRAPMENT ────────────────────────────────────────────
  {
    citation: "[1988] 2 SCR 903",
    title: "R. v. Mack",
    year: 1988,
    court: "SCC",
    topics: ["Entrapment", "Abuse of Process", "Criminal Code"],
    tags: [
      "entrapment",
      "abuse of process",
      "stay of proceedings",
      "reasonable suspicion",
      "police inducement",
      "undercover officer",
      "kept pressing",
      "pressured me to sell",
    ],
    facts:
      "Over roughly six months the accused repeatedly refused a police agent's requests to sell drugs, eventually relenting under persistent pressure and an implied threat. He raised entrapment.",
    ratio:
      "Entrapment occurs where (a) police provide a person the opportunity to commit an offence without reasonable suspicion that the person is already engaged in criminal activity (or without a bona fide inquiry), or (b) police go beyond providing an opportunity and actually induce the offence. Entrapment is an abuse of process; the remedy is a stay of proceedings, determined by the judge after a finding of guilt.",
  },

  // ── CONFESSIONS: MR. BIG OPERATIONS ───────────────────────
  {
    citation: "2014 SCC 52",
    title: "R. v. Hart",
    year: 2014,
    court: "SCC",
    topics: ["Confessions", "Evidence", "Mr. Big"],
    tags: [
      "mr big",
      "undercover operation",
      "confession",
      "presumptively inadmissible",
      "probative value",
      "prejudicial effect",
    ],
    facts:
      "Undercover officers running a 'Mr. Big' sting drew the accused into a fictitious criminal organization and elicited a confession to the deaths of his young daughters.",
    ratio:
      "Confessions obtained through 'Mr. Big' operations are presumptively inadmissible. The Crown must establish that the confession's probative value (a function of its reliability) outweighs its prejudicial effect; separately, abuse of process (such as coercion) can also require exclusion. The rule targets unreliable confessions and state abuse.",
  },

  // ── EVERYDAY OFFENCES (provincial courts of appeal + Sekhon) ───────────
  // Written from the judgments (read on CanLII 2026-10-08), not from headnotes.
  {
    citation: "2010 MBCA 22",
    title: "R. v. Moquin",
    year: 2010,
    court: "MBCA",
    topics: ["Assault", "Bodily Harm", "Domestic Assault", "s. 267(b)"],
    tags: [
      "assault causing bodily harm",
      "bodily harm",
      "common assault",
      "bruising",
      "sore throat",
      "choking",
      "domestic assault",
      "interferes with health or comfort",
      "transient and trifling",
      "psychological harm",
    ],
    facts:
      "The accused had moved in with the complainant weeks after meeting her and assaulted her in five incidents: he pulled her hair, grabbed her by the throat hard enough that it was difficult to breathe, squeezed her hand and bruised her arms. She had bruising that lasted from several days to over two weeks, a sore throat and a sore hand that meant her daughter had to open doors for her for a few days. The trial judge convicted him of common assault but acquitted him of assault causing bodily harm, finding the injuries were not bodily harm.",
    ratio:
      "Bodily harm under s. 2 of the Criminal Code is any hurt or injury that interferes with the health or comfort of the person and is more than merely transient and trifling. Interference with comfort is enough: pain or discomfort that is more than trifling and transient can be bodily harm even if it does not impair function, and the injuries may be considered together. Whether the facts as found amount to bodily harm is a question of law, so the Crown could appeal the acquittal. The Court of Appeal set the acquittal aside and entered a conviction for assault causing bodily harm.",
  },
  {
    citation: "2009 ABCA 310",
    title: "R. v. Auger",
    year: 2009,
    court: "ABCA",
    topics: ["Break and Enter", "Sentencing", "Theft"],
    tags: [
      "break and enter",
      "breaking and entering",
      "dwelling house",
      "theft under",
      "laptop",
      "guilty plea",
      "confession",
      "sentence appeal",
      "least restrictive sentence",
      "pre-sentence custody",
    ],
    facts:
      "The accused and another man went to the complainant's home and tried to sell her a computer and a keyboard. She declined and told them to leave, and they left the items near her front door. After she locked up and went out, the door was unlocked, and when she returned a borrowed laptop was missing. The accused pleaded guilty to breaking and entering a dwelling house and to two breaches of recognizance. He had earlier convictions for break and enter, theft, possession of stolen property and mischief. The sentencing judge imposed 18 months, more than either the Crown or the defence had asked for.",
    ratio:
      "Eighteen months was demonstrably unfit for a repeat offender's break and enter into a home where there was no damage, quick apprehension, a confession and a guilty plea; the last two are substantial mitigating factors. Courts should impose the least restrictive sentence that achieves the goals of sentencing, and the offender was not shown to be incorrigible. The Court of Appeal substituted 12 months less 3 months' credit for pre-sentence custody.",
  },
  {
    citation: "2014 SCC 15",
    title: "R. v. Sekhon",
    year: 2014,
    court: "SCC",
    topics: ["Drug Trafficking", "CDSA", "Knowledge", "Expert Evidence"],
    tags: [
      "possession for the purpose of trafficking",
      "importing cocaine",
      "cocaine",
      "hidden compartment",
      "knowledge",
      "drug courier",
      "expert evidence",
      "curative proviso",
      "border",
    ],
    facts:
      "The accused drove a pickup truck from Washington State toward British Columbia and was stopped at the border, where customs officers found 50 one-kilogram bricks of cocaine in a concealed compartment worked by a hydraulic mechanism. The key fob in his pocket had been engineered to open the compartment when its buttons were pressed in sequence. He was charged with importing cocaine and possessing it for the purpose of trafficking; the only issue at trial was whether he knew the cocaine was there. The trial judge found that he did and rejected his evidence, relying in part on a police expert's testimony about the drug trade.",
    ratio:
      "Where knowledge of the drug is the issue it can be proved by circumstantial evidence. A police expert may explain the customs and practices of the drug trade but may not give opinion evidence about the guilt of other people he has investigated; that testimony was inadmissible and the trial judge should not have relied on it. The Supreme Court nonetheless applied the curative proviso in s. 686(1)(b)(iii) and upheld the convictions because the remaining evidence that the accused knew about the cocaine was overwhelming.",
  },
  {
    citation: "2013 ABCA 428",
    title: "R. v. Wright",
    year: 2013,
    court: "ABCA",
    topics: ["Theft", "Shoplifting", "Sentencing", "Discharge", "s. 334(b)"],
    tags: [
      "shoplifting",
      "theft under $5000",
      "section 334(b)",
      "retail theft",
      "merchandise",
      "without paying",
      "loss prevention officer",
      "conditional discharge",
      "section 730",
    ],
    facts:
      "A loss prevention officer at a Rona store saw the 39-year-old accused, who had no prior record, put hand tools worth $181.44 into a shop vac box in his cart. He paid for the shop vac but not the tools and was stopped outside the store. He pleaded guilty to theft under $5,000 under s. 334(b) after 11 court appearances over about a year. The sentencing judge imposed a $200 fine and a $30 victim surcharge and refused a conditional discharge, which the defence had asked for.",
    ratio:
      "A sentence is only varied on appeal for an error in principle, a failure to consider a relevant factor, an overemphasis of a proper factor, or if it is demonstrably unfit. A conditional discharge is available for theft under $5,000, but it also has to be in the offender's best interests and not contrary to the public interest. Where an offender goes ahead with deliberation despite the measures merchants use against theft, such as tagging and loss prevention officers, deterrence is an objective and a judge may refuse a discharge. A late guilty plea after repeated trial dates is not aggravating but is not much mitigation. The Court of Appeal dismissed the sentence appeal and left the $200 fine in place.",
  },
  {
    citation: "2010 ABCA 232",
    title: "R. v. Cador",
    year: 2010,
    court: "ABCA",
    topics: ["Aggravated Assault", "Party to an Offence", "s. 21(2)", "s. 268"],
    tags: [
      "aggravated assault",
      "section 268",
      "objective foresight of bodily harm",
      "party to the offence",
      "common unlawful purpose",
      "joint assault",
      "group beating",
      "lured",
      "serious injuries",
    ],
    // A party to a beating: only for violent scenarios, not every party case.
    onlyIfScenarioMentions: [
      "assault",
      "assaulted",
      "beat",
      "beating",
      "beaten",
      "kicked",
      "stomped",
      "hit",
      "punched",
      "stabbed",
      "knife",
      "fight",
      "attack",
      "attacked",
      "confrontation",
      "injured",
      "hurt",
      "bodily harm",
    ],
    facts:
      "Three men, one of them the accused's current boyfriend, beat her former boyfriend outside a bar while two held him down and the third repeatedly stomped and kicked his head, causing serious injuries. She had lured him to the bar and out the door where they lay in wait, stood by smoking a cigarette, did not intervene or call for help, and later told his sister 'it wasn't supposed to be that bad'. She did not strike him. She was convicted of aggravated assault and sentenced to seven years.",
    ratio:
      "The fault element for aggravated assault, including for a party under s. 21(2), is objective foresight of bodily harm; the Crown does not have to prove she foresaw the specific harm that resulted. A party to a joint plan to assault is bound by the consequences the same way as the person who struck the blows. The trial judge could infer from her role in the plan and her words that bodily harm was a foreseeable result of it. The Court of Appeal dismissed the appeal from conviction.",
  },
  {
    citation: "2022 ABCA 89",
    title: "R. v. Sheppard",
    year: 2022,
    court: "ABCA",
    topics: ["Criminal Harassment", "s. 264", "Domestic"],
    tags: [
      "criminal harassment",
      "section 264",
      "harassed",
      "repeatedly communicating",
      "reasonable fear",
      "fear for their safety",
      "psychological safety",
      "lawful authority",
      "former partner",
      "letters",
    ],
    facts:
      "While in custody on charges of attempted murder and reckless discharge of a firearm against his former intimate partner, a former teacher, the accused wrote letters to the Alberta Teachers' Association, a university and Alberta's Minister of Education falsely alleging that she used illegal drugs with, and had a sexual relationship with, a former student. She was devastated when she received the first letter, took it to police, and feared he would keep harassing her and try to kill her. He was convicted of criminal harassment under s. 264(1).",
    ratio:
      "The Crown must prove that the accused repeatedly communicated, directly or indirectly, with the complainant or someone known to her; that she was harassed (tormented, troubled, worried, plagued, bedevilled or badgered); that he knew, or was reckless or wilfully blind that she was harassed; that his conduct caused her to fear for her safety; and that the fear was reasonable in all the circumstances. Safety includes emotional and psychological safety, reasonableness is judged objectively but takes in the history of the relationship, and communications to third parties can qualify. 'Lawful authority' does not cover false accusations of serious misconduct made to professional bodies. The appeal was dismissed.",
  },
  {
    citation: "[1999] 1 SCR 455",
    title: "Smith v. Jones",
    year: 1999,
    court: "SCC",
    topics: ["Evidence", "Privilege", "Confidentiality", "Public Safety Exception"],
    tags: [
      "my therapist",
      "my counsellor",
      "my psychiatrist",
      "my psychologist",
      "confidentiality",
      "solicitor-client privilege",
      "public safety exception",
      "duty to warn",
    ],
    facts:
      "A man charged with aggravated sexual assault was referred by the defence to a psychiatrist for an assessment, on the understanding that it was privileged. He described in detail his plan to kidnap and kill his victim, and said she was to be the first of several. The psychiatrist concluded he was dangerous, learned that his concerns would not be raised at sentencing, and asked a court for permission to disclose them in the interests of public safety.",
    ratio:
      "Confidentiality is not absolute, even for what an accused tells a psychiatrist hired by the defence, which was treated as covered by solicitor-client privilege. It can be set aside for public safety when three factors point to it: a clear risk to an identifiable person or group, a risk of serious bodily harm or death, and imminent danger. Disclosure must be limited to what is needed to protect the public. The case is about preventing future harm: it does not decide that a confession to a past crime can be used at trial.",
  },
];
