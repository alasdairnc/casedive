/**
 * Failures that kept coming up while working on CaseDive, as offline cases.
 *
 * Each `pattern` is a kind of product failure seen in the project's history
 * (counts and the list of patterns: docs/session-failure-evals.md). The
 * scenarios are new wording, not anyone's search. Same labels as
 * retrievalGoldSet.js: relevant, acceptable, wrong; no relevant and no
 * acceptable case means the answer must be empty.
 *
 * Labels were written from the law before the first run. One was tightened
 * after it (session_shoplifting_date_pushed_again), which turned a pass into a
 * known failure. Don't edit a scenario or a label to make it pass.
 *
 * knownFailure: { verdict, why } marks a case that fails today. The run still
 * prints it. If its verdict changes, in either direction, the unit test fails:
 * remove the mark when it passes, look into it when it fails a different way.
 *
 * outsideCorpus: a fitting case CaseDive does not hold. It counts as a best-fit
 * answer, so the scenario is a miss until the case is added. Only citations
 * already labelled in caseFinderSet.js are allowed here.
 */
export const RETRIEVAL_SESSION_PATTERNS = {
  false_non_criminal: "A real criminal question is treated as not criminal",
  criminal_law_for_civil: "A non-criminal question gets criminal cases",
  one_shared_word: "An off-topic case is shown because one word matches",
  lost_authority: "The right case is in the corpus but is not shown",
  plain_wording: "Everyday wording loses the case that legal wording finds",
  negated_event: "Something that did not happen is treated as an issue",
  corpus_gap: "The corpus has no case for an ordinary question",
};

export const RETRIEVAL_SESSION_SET = [
  // --- A real criminal question is treated as not criminal
  {
    id: "session_highway_breath_readings",
    pattern: "false_non_criminal",
    scenario:
      "An officer pulled my truck over on the highway and said he could smell beer. I failed the handheld device, was driven to the detachment, and blew over the limit twice. Can I argue the machine's readings were wrong?",
    // St-Onge Lamoureux: challenging breath results. Woods: roadside demands.
    relevant: ["2012 SCC 57"],
    acceptable: ["2005 SCC 42", "2009 SCC 32"],
    wrong: ["2014 SCC 77", "2017 SCC 59"],
    knownFailure: {
      verdict: "MISS",
      why: "Read as a search question; the matcher never proposes a breath-test case.",
    },
  },
  {
    id: "session_criminal_negligence_hot_van",
    pattern: "false_non_criminal",
    scenario:
      "A daycare worker forgot a toddler in a hot van and the child died. She is charged with criminal negligence causing death.",
    // Neither is a criminal negligence case, but both set the marked-departure fault standard.
    acceptable: ["[1993] 3 SCR 3", "2012 SCC 26"],
    wrong: ["[1996] 2 SCR 27", "2022 SCC 22", "[1996] 3 SCR 458"],
    knownFailure: {
      verdict: "WRONG",
      why: "Roy is right, but Athey v. Leonati (a civil injury case tagged negligence) is shown beside it.",
    },
  },
  {
    id: "session_garage_torture",
    pattern: "false_non_criminal",
    scenario:
      "Three men kept someone in a garage overnight and tortured him over a debt. One of them says he only watched the door.",
    // Cador: party to a group beating. Briscoe: aiding and wilful blindness.
    relevant: ["2010 ABCA 232", "2010 SCC 13"],
    wrong: ["2022 SCC 19", "[1996] 3 SCR 458"],
    knownFailure: {
      verdict: "MISS",
      why: "The matcher never proposes a party-liability or group-beating case.",
    },
  },
  {
    id: "session_speed_killed_pedestrian",
    pattern: "false_non_criminal",
    scenario:
      "I was going far over the speed limit, lost control on a curve and killed a man who was walking his dog. Is that dangerous driving causing death?",
    relevant: ["2012 SCC 26"],
    acceptable: ["[1993] 3 SCR 3"],
    wrong: ["[1978] 2 SCR 1299"],
  },

  {
    id: "session_coworker_box_cutter",
    pattern: "false_non_criminal",
    scenario:
      "A coworker cut me with a box cutter and the police arrested him. What would the Crown have to show about what he meant to do?",
    // Cador: the fault element of aggravated assault.
    relevant: ["2010 ABCA 232"],
    acceptable: ["[1993] 3 SCR 3"],
    wrong: ["[1996] 3 SCR 458", "2022 ABCA 89"],
    knownFailure: {
      verdict: "MISS",
      why: "The scope gate reads 'coworker' as an employment question and blocks every case.",
    },
  },

  // --- A non-criminal question gets criminal cases (must be empty)
  {
    id: "session_library_guard_knapsack",
    pattern: "criminal_law_for_civil",
    scenario:
      "The guard at a private bookstore made me open my knapsack before he would let me leave. Can a store do that?",
    wrong: ["2004 SCC 52", "2001 SCC 83", "2009 SCC 32"],
  },
  {
    id: "session_vice_principal_tablet",
    pattern: "criminal_law_for_civil",
    scenario:
      "The vice-principal kept my daughter's tablet and scrolled through her chats. Is the school allowed to do that?",
    wrong: ["2017 SCC 59", "2014 SCC 77"],
  },
  {
    id: "session_basement_suite_entry",
    pattern: "criminal_law_for_civil",
    scenario:
      "My landlady walked into my basement suite with no notice to show it to a buyer. What are the rules?",
    wrong: ["2022 SCC 19", "[1984] 2 SCR 145", "2009 ABCA 310"],
  },
  {
    id: "session_let_go_after_bag_check",
    pattern: "criminal_law_for_civil",
    scenario:
      "The warehouse I worked for checked my bag for missing stock, found nothing, and let me go the next day. Can I get severance?",
    wrong: ["2009 ABCA 310", "2013 ABCA 428", "2004 SCC 52"],
    knownFailure: {
      verdict: "REVIEW",
      why: "Canada (AG) v. Bedford is shown for a dismissal question.",
    },
  },
  {
    id: "session_let_go_after_reporting_supervisor",
    pattern: "criminal_law_for_civil",
    scenario:
      "I reported my supervisor for harassing me and two weeks later my contract was ended. Where do I complain?",
    wrong: ["2022 ABCA 89"],
    knownFailure: {
      verdict: "WRONG",
      why: "The local fallback shows Sheppard, a criminal harassment case.",
    },
  },
  {
    id: "session_street_cleaning_tow",
    pattern: "criminal_law_for_civil",
    scenario:
      "The city towed my van for street cleaning and my tools were missing when I picked it up. Who pays for them?",
    wrong: ["2004 SCC 52", "2013 ABCA 428", "[1988] 1 SCR 963"],
  },
  {
    id: "session_vague_party",
    pattern: "criminal_law_for_civil",
    scenario:
      "Things got out of hand at a party on the weekend and I'm not sure what I should do now.",
    wrong: ["2019 SCC 34", "[1991] 2 SCR 714", "[1999] 1 SCR 330"],
    knownFailure: {
      verdict: "REVIEW",
      why: "Briscoe is shown for a question with no facts.",
    },
  },

  // --- An off-topic case is shown because one word matches
  {
    id: "session_fake_fund_victims",
    pattern: "one_shared_word",
    scenario:
      "A retired couple are the victims of a man who promised monthly returns from a fund that never existed. He spent their savings on himself.",
    relevant: ["[1993] 2 SCR 5", "[1993] 2 SCR 29", "[1978] 2 SCR 1175"],
    wrong: ["2019 SCC 33", "[1999] 1 SCR 330"],
    knownFailure: {
      verdict: "MISS",
      why: "Not recognised as fraud without the word; the matcher proposes nothing.",
    },
  },
  {
    id: "session_blade_watch_and_cash",
    pattern: "one_shared_word",
    scenario:
      "A stranger showed me a blade in the parking garage and made me hand over my watch and cash.",
    // A robbery victim; the corpus has no robbery authority.
    wrong: ["[1991] 3 SCR 72", "[1984] 2 SCR 145", "2021 SCC 37"],
  },
  {
    id: "session_barbecue_taken",
    pattern: "one_shared_word",
    scenario: "Someone took my barbecue off my back deck overnight.",
    // Stewart and SOCAN are about information and copyright, not a stolen object.
    wrong: ["[1988] 1 SCR 963", "[1980] 2 SCR 331", "2022 SCC 30"],
  },
  {
    id: "session_kicked_in_back_door",
    pattern: "one_shared_word",
    scenario:
      "I came home from work and my back door had been kicked in. My television and my grandmother's jewellery were gone.",
    acceptable: ["2009 ABCA 310"],
    wrong: ["[1988] 1 SCR 963", "[1980] 2 SCR 331", "2013 SCC 60", "2017 SCC 59"],
    knownFailure: {
      verdict: "MISS",
      why: "Not recognised as a break-in; Auger is never proposed.",
    },
  },
  {
    id: "session_ex_moving_provinces",
    pattern: "one_shared_word",
    scenario:
      "My ex wants to relocate to another province with our son and I have him every other week. Can I stop the move?",
    relevant: ["2022 SCC 22", "[1996] 2 SCR 27"],
    wrong: ["2012 SCC 26", "2022 ABCA 89"],
    knownFailure: {
      verdict: "MISS",
      why: "Not recognised as family law; Barendregt and Gordon are never proposed.",
    },
  },
  {
    id: "session_stepson_marks",
    pattern: "one_shared_word",
    scenario:
      "I'm charged with assaulting my stepson after I left bruises on his arm while disciplining him.",
    // Moquin: when bruising is bodily harm. The parenting cases are off topic.
    acceptable: ["2010 MBCA 22"],
    wrong: ["2022 SCC 22", "[1996] 2 SCR 27", "[1999] 1 SCR 330"],
    knownFailure: {
      verdict: "MISS",
      why: "Jobidon (consent to fight) is shown instead of a bodily-harm case.",
    },
  },

  // --- The right case is in the corpus but is not shown
  {
    id: "session_waited_in_car_gas_station",
    pattern: "lost_authority",
    scenario:
      "I waited in the car while two friends held up a gas station. I didn't ask what they were doing in there. Can I be convicted too?",
    relevant: ["2010 SCC 13"],
    wrong: ["2021 SCC 37", "[1988] 1 SCR 963"],
    knownFailure: {
      verdict: "MISS",
      why: "'Held up' is not recognised as robbery; Briscoe is never proposed.",
    },
  },
  {
    id: "session_shoplifting_date_pushed_again",
    pattern: "lost_authority",
    scenario:
      "I was charged with shoplifting twenty-six months ago and the court has pushed my trial date back again. Can the case be thrown out for taking this long?",
    // Not Wright: it is about sentencing for shoplifting, and this asks about delay.
    relevant: ["2016 SCC 27"],
    wrong: ["[1988] 1 SCR 963"],
    knownFailure: {
      verdict: "MISS",
      why: "Read as theft: Jordan is proposed, then dropped, and Wright is shown.",
    },
  },
  {
    id: "session_one_blow_murder_charge",
    pattern: "lost_authority",
    scenario:
      "I'm charged with murder. I hit him once in an argument and never wanted him dead. Does the Crown have to prove I meant to kill him?",
    relevant: ["[1990] 2 SCR 633"],
    acceptable: ["[1993] 3 SCR 3"],
    wrong: ["2010 SCC 13", "2022 SCC 19"],
    knownFailure: {
      verdict: "MISS",
      why: "Martineau is proposed, then dropped after matching.",
    },
  },
  {
    id: "session_teen_headphones",
    pattern: "lost_authority",
    scenario:
      "My fifteen-year-old was charged with stealing headphones from a mall. He has never been in trouble. Could he go to jail?",
    relevant: ["2005 SCC 78", "2006 SCC 27"],
    acceptable: ["2013 ABCA 428"],
    wrong: ["2022 SCC 19", "[1988] 1 SCR 963"],
    knownFailure: {
      verdict: "MISS",
      why: "Youth detection reads '15-year-old' but not 'fifteen-year-old'.",
    },
  },

  // --- Everyday wording loses the case that legal wording finds
  {
    id: "session_cops_smashed_door",
    pattern: "plain_wording",
    scenario:
      "The cops smashed through my front door at six in the morning and turned the whole place upside down looking for guns.",
    relevant: ["[1984] 2 SCR 145"],
    acceptable: ["2009 SCC 32", "2019 SCC 34"],
    wrong: ["2009 ABCA 310", "2015 SCC 15"],
    knownFailure: {
      verdict: "MISS",
      why: "Mann (a street pat-down) is shown; Hunter v. Southam is never proposed.",
    },
  },
  {
    id: "session_two_officers_in_my_way",
    pattern: "plain_wording",
    scenario:
      "Two officers stood in my way on the sidewalk and kept asking me questions. I didn't feel like I could walk off.",
    relevant: ["2009 SCC 32", "2019 SCC 34"],
    acceptable: ["2009 SCC 33", "2004 SCC 52"],
    wrong: ["2016 SCC 27", "2014 SCC 52"],
    knownFailure: {
      verdict: "MISS",
      why: "Not recognised as detention; Wright (shoplifting) is shown.",
    },
  },
  {
    id: "session_forty_minutes_in_cruiser",
    pattern: "plain_wording",
    scenario:
      "The cops made me sit in the back of their cruiser for forty minutes and never said why.",
    relevant: ["2009 SCC 32", "2019 SCC 34"],
    acceptable: ["2009 SCC 33", "2004 SCC 52"],
    wrong: ["2012 SCC 26", "2016 SCC 27"],
    knownFailure: {
      verdict: "MISS",
      why: "Not recognised as detention; the matcher proposes nothing.",
    },
  },

  // --- Something that did not happen is treated as an issue (must be empty)
  {
    id: "session_tail_light_warning",
    pattern: "negated_event",
    scenario:
      "I was pulled over for a broken tail light and got a warning. Nobody searched me or the car, and I wasn't arrested.",
    wrong: ["2009 SCC 32", "2004 SCC 52", "[1984] 2 SCR 145"],
    knownFailure: {
      verdict: "WRONG",
      why: "'Nobody searched me' still brings up Mann and Golden.",
    },
  },
  {
    id: "session_mailed_ticket_nobody_stopped",
    pattern: "negated_event",
    scenario:
      "A red light ticket came in the mail. I was never stopped, never questioned and never held.",
    wrong: ["2009 SCC 32", "2009 SCC 33", "2004 SCC 52"],
  },

  // --- The corpus has no case for an ordinary question
  {
    id: "session_counsellor_told_police",
    pattern: "corpus_gap",
    scenario:
      "I told my counsellor in private about something serious I did, and she reported it to the police. Can the Crown use what I said?",
    outsideCorpus: ["[1999] 1 SCR 455"],
    wrong: ["2010 SCC 35", "2014 SCC 52"],
    knownFailure: {
      verdict: "MISS",
      why: "The case is not in the corpus, and McCraw (uttering threats) is shown.",
    },
  },
];
