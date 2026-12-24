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
