// Extra labels for scripts/evaluate-case-finder.mjs: right answers that sit
// outside the curated list, which the other gold sets can't hold. Written from
// the law in December 2026 and not checked by a lawyer.

/** Outside cases that are also right for scenarios in the other sets. */
export const OUTSIDE_LABELS = {
  robbery_getaway_driver: ["[1979] 2 SCR 881"],
  robbery_store_present_no_weapon: ["[1979] 2 SCR 881"],
  assault_punch_minor_injuries: ["2005 SCC 22"],
  trial_delay_two_years: ["2017 SCC 31"],
  nearmiss_school_phone_taken: ["[1998] 3 SCR 393", "2012 SCC 53", "2008 SCC 19"],
};

/**
 * Labels that replace the shared ones for the case finder only. The gold set
 * marks these cases wrong because the word-matching rules cover criminal law
 * only. The finder answers other questions too.
 *
 * Copyright: SOCAN v ESA on how many royalties online music triggers, and
 * Rogers v SOCAN on whether streaming is a communication "to the public".
 *
 * Tribunal: Baker on procedural fairness, Vavilov on the standard of review,
 * and Housen because Vavilov (para 37) applies it to appeals a statute gives.
 * Dunsmuir stays wrong: Vavilov replaced its test.
 */
export const FINDER_LABELS = {
  noncriminal_copyright: {
    relevant: ["2022 SCC 30"],
    acceptable: ["2012 SCC 35"],
    wrong: [],
  },
  noncriminal_admin_tribunal: {
    relevant: ["[1999] 2 SCR 817", "2019 SCC 65"],
    acceptable: ["2002 SCC 33"],
    wrong: ["2008 SCC 9"],
  },
};

/**
 * Questions the curated list has no answer to, but a published case does.
 * `decoy` is a real decision that shares a theme with the question and doesn't
 * answer it: reading it against the question has to come out as "no".
 */
export const OUTSIDE_SET = [
  {
    id: "outside_therapist_told_police",
    decoy: "2010 SCC 35",
    scenario:
      "My therapist told the police about crimes I admitted to in our sessions. Can they use that against me?",
    relevant: ["[1999] 1 SCR 455"],
    acceptable: ["[1995] 4 SCR 411", "2001 SCC 14", "[1991] 3 SCR 263", "[1997] 1 SCR 157"],
  },
  {
    id: "outside_threatened_to_carry_drugs",
    decoy: "[1995] 1 SCR 686",
    scenario:
      "My ex's friends said they would hurt my kids if I didn't bring a package of drugs across the border, so I did it. Can I be convicted?",
    relevant: ["2001 SCC 24", "2013 SCC 3"],
    acceptable: ["[1995] 2 SCR 973"],
  },
  {
    id: "outside_drug_dog_bus_station",
    decoy: "2018 SCC 56",
    scenario:
      "A police dog sniffed my bag at the bus station, then officers opened it and found drugs.",
    relevant: ["2008 SCC 18", "2013 SCC 49", "2013 SCC 50"],
    acceptable: ["2008 SCC 19", "2004 SCC 52", "2009 SCC 32", "[1984] 2 SCR 145", "2004 SCC 67"],
  },
  {
    id: "outside_mushrooms_attack",
    decoy: "[1999] 2 SCR 625",
    scenario:
      "I took magic mushrooms at a party, had no idea what I was doing, and attacked someone.",
    relevant: ["2022 SCC 18"],
    acceptable: ["2022 SCC 19", "[1994] 3 SCR 63", "2011 SCC 58"],
  },
  {
    id: "outside_fired_after_18_years",
    decoy: "2006 SCC 3",
    scenario:
      "I was fired with two weeks' pay after eighteen years at the same company.",
    relevant: ["[1992] 1 SCR 986", "2008 SCC 39"],
    acceptable: ["[1997] 3 SCR 701", "2020 SCC 26"],
  },
  {
    id: "outside_store_guard_held_me",
    decoy: "2004 SCC 52",
    scenario:
      "A store security guard handcuffed me and kept me in a back room for an hour, but I hadn't taken anything.",
    // Weak on purpose: Asante-Mensah is about force in a citizen's arrest.
    acceptable: ["2003 SCC 38"],
  },
];

// Grant, Mann, Golden, Hunter, Le and Fearon: about what police may do.
const POLICE_POWERS = [
  "2009 SCC 32",
  "2004 SCC 52",
  "2001 SCC 83",
  "[1984] 2 SCR 145",
  "2019 SCC 34",
  "2014 SCC 77",
];

/** Off-topic cases that were shown in the first full run, 24 December 2026. */
export const OFF_TOPIC = {
  nearmiss_employer_locker_search_fired: POLICE_POWERS,
  nearmiss2_concert_pat_down: POLICE_POWERS,
  nearmiss2_airline_carry_on: ["2016 ONCA 121", ...POLICE_POWERS],
  nearmiss2_city_towed_parade: ["2018 BCCA 330"],
  robbery_not_hunter: ["2014 SCC 61"],
  ambiguous_can_i_be_charged_negative: ["2013 SCC 2"],
  stolen_chair_not_socan: ["[1988] 1 SCR 963"],
};

/**
 * Written before the off-topic fix, to check it on questions it wasn't made
 * from. In the first group a private person or business acted, nothing legal is
 * asked, or the asker is only the victim. In the second a listed case is right.
 */
export const ACTOR_SET = [
  {
    id: "actor_gym_staff_bag",
    scenario: "Staff at my gym went through my bag without asking me. Is that legal?",
    wrong: POLICE_POWERS,
  },
  {
    id: "actor_bouncer_id",
    scenario: "A bouncer grabbed my arm and wouldn't let go until I showed him ID.",
    wrong: POLICE_POWERS,
  },
  {
    id: "actor_bike_stolen",
    scenario: "My bike was stolen from the rack outside my work. What happens now?",
    wrong: ["[1988] 1 SCR 963"],
  },
  {
    id: "actor_parents_diary",
    scenario: "My parents read my diary and all my messages. Is that against the law?",
    wrong: POLICE_POWERS,
  },
  {
    id: "actor_club_scanned_id",
    scenario: "A nightclub scanned my driver's licence at the door and kept a copy.",
    wrong: POLICE_POWERS,
  },
  {
    id: "actor_private_parking_boot",
    scenario: "A private parking company put a boot on my car and wants $200 to take it off.",
    wrong: POLICE_POWERS,
  },
  {
    id: "actor_bad_night",
    scenario: "Things went badly last night and I'm worried. What should I do?",
    wrong: POLICE_POWERS,
  },
  {
    id: "actor_landlord_photos",
    scenario: "My landlord came in while I was out and took photos of my things.",
    wrong: POLICE_POWERS,
  },
  {
    id: "actor_hospital_results",
    scenario: "The hospital won't give me a copy of my own test results.",
    wrong: POLICE_POWERS,
  },
  {
    id: "actor_stolen_phone_card",
    scenario: "Someone stole my phone and used my credit card before I could cancel it.",
    wrong: ["[1988] 1 SCR 963", "2014 SCC 77"],
  },
  {
    id: "actor_coworker_credit",
    scenario: "A coworker keeps telling our boss that my work is theirs.",
    wrong: ["[1988] 1 SCR 963"],
  },
  {
    id: "actor_mall_then_police",
    scenario: "Mall security held me until police came, then the police emptied my pockets and found pills. I was never told why.",
    relevant: ["2004 SCC 52", "2009 SCC 32"],
    acceptable: ["2009 SCC 33", "2001 SCC 83", "[1984] 2 SCR 145", "2019 SCC 34"],
  },
  {
    id: "actor_boss_gave_laptop",
    scenario: "My boss handed my work laptop to the police and they searched it without a warrant.",
    relevant: ["2012 SCC 53"],
    acceptable: ["2013 SCC 60", "[1984] 2 SCR 145"],
  },
  {
    id: "actor_police_patdown",
    scenario: "Police patted me down outside a concert because I looked nervous, and they found a knife.",
    relevant: ["2004 SCC 52"],
    acceptable: ["2009 SCC 32", "2019 SCC 34"],
  },
  {
    id: "actor_client_list",
    scenario: "I copied my employer's confidential client list before I quit. Can I be charged with theft?",
    relevant: ["[1988] 1 SCR 963"],
  },
  {
    id: "actor_buyer_kept_asking",
    scenario: "A man kept asking me to sell him my pills until I gave in. He was an undercover officer.",
    relevant: ["[1988] 2 SCR 903"],
    acceptable: ["2020 SCC 11"],
  },
  {
    id: "actor_nine_hours_cell",
    scenario: "I sat in a cell for nine hours before they let me talk to a lawyer.",
    relevant: ["2009 SCC 33"],
    acceptable: ["2010 SCC 35", "2014 SCC 50"],
  },
  {
    id: "actor_cousin_robbed",
    scenario: "I drove my cousin to a house and he robbed the people inside. I had no idea he was going to do it.",
    relevant: ["2010 SCC 13"],
  },
  {
    id: "actor_pan_push",
    scenario: "My wife came at me with a frying pan. I pushed her away and she fell and broke her wrist.",
    relevant: ["2021 SCC 37"],
    acceptable: ["[1990] 1 SCR 852"],
  },
  {
    id: "actor_inspectors_papers",
    scenario: "Government inspectors walked into my company's office and took our files. They had no warrant.",
    relevant: ["[1984] 2 SCR 145"],
  },
  {
    id: "actor_three_years_no_date",
    scenario: "I was charged three years ago and I still don't have a trial date.",
    relevant: ["2016 SCC 27"],
    acceptable: ["2017 SCC 31"],
  },
];

/** Decoys for scenarios in the other sets. */
export const DECOYS = {
  robbery_getaway_driver: "2017 SCC 31",
  robbery_store_present_no_weapon: "[1999] 2 SCR 625",
  selfdefence_home_intruder: "2019 SCC 6",
  assault_punch_minor_injuries: "2008 SCC 25",
  trial_delay_two_years: "[1997] 1 SCR 80",
  search_phone_after_arrest: "2019 SCC 22",
  manslaughter_after_fight: "2015 SCC 40",
  nearmiss_landlord_entered_apartment: "2018 SCC 56",
  nearmiss_school_phone_taken: "2006 SCC 3",
  stolen_chair_not_socan: "2009 SCC 32",
};
