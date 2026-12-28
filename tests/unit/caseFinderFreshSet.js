// 20 new questions for the case finder, written 27 December 2026 after the
// other 192 had been run. The key was fixed before the finder saw any of them.
// The prompts were never adjusted on these. Not checked by a lawyer.
//
// relevant    a leading case on the question
// acceptable  also helps answer it
// wrong       tempting, but doesn't answer it
export const FRESH_SET = [
  {
    id: "fresh_door_smell",
    scenario:
      "Two officers knocked on my door just so they could smell for weed when I opened it. Then they got a warrant. Were they allowed to do that?",
    relevant: ["[1996] 1 SCR 8"],
    acceptable: ["2014 SCC 3", "[1984] 2 SCR 145", "2004 SCC 67", "2009 SCC 32"],
    wrong: ["2014 SCC 77", "2017 SCC 59", "2009 ABCA 310"],
  },
  {
    id: "fresh_garbage_bags",
    scenario:
      "The police took the garbage bags I left at the back of my lot and used what was inside to charge me. Isn't that a search?",
    relevant: ["2009 SCC 17"],
    acceptable: ["[1984] 2 SCR 145", "2004 SCC 67", "2009 SCC 32", "2014 SCC 43"],
    wrong: ["[1988] 1 SCR 963", "2014 SCC 77", "2009 ABCA 310"],
  },
  {
    id: "fresh_cellmate_undercover",
    scenario:
      "I told the police I wasn't talking. The guy they put in my cell got me chatting about it and he turned out to be a cop. Can they use what I said?",
    relevant: ["[1990] 2 SCR 151"],
    acceptable: ["[1991] 3 SCR 595", "[1999] 3 SCR 227", "2007 SCC 48"],
    wrong: ["2016 SCC 27", "2010 SCC 13", "2014 SCC 43"],
  },
  {
    id: "fresh_condom_condition",
    scenario:
      "I said yes only if he wore a condom, and I found out after that he never put one on. Is that sexual assault?",
    relevant: ["2022 SCC 33"],
    acceptable: ["2014 SCC 19", "[1999] 1 SCR 330", "2012 SCC 47", "[1998] 2 SCR 371", "2019 SCC 33"],
    wrong: ["[1990] 1 SCR 852", "2021 SCC 37", "[1988] 1 SCR 30"],
  },
  {
    id: "fresh_brother_voices",
    scenario:
      "My brother has schizophrenia and hurt a stranger because voices told him the man was sent to kill him. Can he be found not criminally responsible?",
    relevant: ["[1994] 2 SCR 507", "[1990] 3 SCR 1303", "[1980] 1 SCR 1149"],
    acceptable: ["[1999] 2 SCR 625", "2011 SCC 58", "[1982] 2 SCR 24", "[1991] 1 SCR 933"],
    wrong: ["2021 SCC 37", "[1999] 1 SCR 688", "[1990] 1 SCR 852"],
  },
  {
    id: "fresh_judge_ignored_deal",
    scenario:
      "The Crown and my lawyer agreed on six months. The judge gave me fourteen anyway. Can a judge just ignore the deal?",
    relevant: ["2016 SCC 43"],
    acceptable: ["2022 SCC 37"],
    wrong: ["2015 SCC 15", "2022 SCC 19", "2012 SCC 13"],
  },
  {
    id: "fresh_plea_deportation",
    scenario:
      "I pleaded guilty and only found out later that I could be deported because of it. Can I take the plea back?",
    relevant: ["2018 SCC 25"],
    acceptable: ["2013 SCC 15"],
    wrong: ["[1999] 2 SCR 817", "2001 SCC 7", "2019 SCC 65"],
  },
  {
    id: "fresh_bail_no_drinking",
    scenario:
      "I'm an alcoholic and my bail says I can't drink. I had two beers and now I'm charged with breaching. Is that condition even fair?",
    relevant: ["2020 SCC 14"],
    acceptable: ["2017 SCC 27"],
    wrong: ["2016 SCC 27", "2015 SCC 15", "2005 SCC 42"],
  },
  {
    id: "fresh_bad_back_rear_ended",
    scenario:
      "I already had a bad back, then someone rear-ended me and now I can't work. Their insurer says it's all from the old injury. Can I still get paid?",
    relevant: ["[1996] 3 SCR 458"],
    acceptable: ["2012 SCC 32", "2005 SCC 58"],
    wrong: ["[1993] 3 SCR 3", "2012 SCC 26", "2008 SCC 5"],
  },
  {
    id: "fresh_common_law_house",
    scenario:
      "We lived together for sixteen years and never married. The house is in his name, but I paid half the bills and raised the kids. Do I get anything?",
    relevant: ["2011 SCC 10", "[1980] 2 SCR 834"],
    acceptable: ["[1993] 1 SCR 980", "[1986] 2 SCR 38", "2002 SCC 83"],
    wrong: ["[1996] 2 SCR 27", "2022 SCC 22"],
  },
  {
    id: "fresh_stayed_home_divorce",
    scenario:
      "I quit nursing to stay home with our three kids for twenty years, and now my husband wants a divorce. Would he have to support me?",
    relevant: ["[1992] 3 SCR 813", "[1999] 1 SCR 420"],
    acceptable: ["2003 SCC 24", "2006 SCC 25", "2011 SCC 64"],
    wrong: ["[1996] 2 SCR 27", "2022 SCC 22"],
  },
  {
    id: "fresh_contractor_one_company",
    scenario:
      "My company calls me an independent contractor, but I've only worked for them for nine years, on their schedule and with their tools. Am I really an employee?",
    relevant: ["2001 SCC 59", "2009 ONCA 916"],
    acceptable: [],
    wrong: ["[1988] 1 SCR 963", "2008 SCC 9", "2001 SCC 38"],
  },
  {
    id: "fresh_ski_waiver",
    scenario:
      "I signed a waiver at a ski hill and then got hurt because of a broken railing. Does the waiver mean I can't sue?",
    relevant: ["2018 ONCA 313", "[1988] 1 SCR 1186", "[1985] 1 SCR 589", "2010 SCC 4"],
    acceptable: [],
    wrong: ["[1991] 2 SCR 714", "[1978] 2 SCR 1299", "[1993] 3 SCR 3"],
  },
  {
    id: "fresh_hidden_raises",
    scenario:
      "My ex got raises for years and never told me, so he underpaid child support. Can I go back and get what we should have had?",
    relevant: ["2006 SCC 37", "2020 SCC 24"],
    acceptable: ["2021 SCC 24"],
    wrong: ["[1996] 2 SCR 27", "2022 SCC 22", "[1993] 2 SCR 5"],
  },

  // Nothing to show.
  {
    id: "fresh_none_lake_incident",
    scenario:
      "There was an incident with my cousin at the lake and now the whole family is upset with me.",
    relevant: [],
    acceptable: [],
    wrong: ["[1991] 2 SCR 714", "2021 SCC 37", "[1999] 1 SCR 330"],
  },
  {
    id: "fresh_none_car_window",
    scenario:
      "Someone smashed my car window overnight and took my sunglasses and some change.",
    relevant: [],
    acceptable: [],
    wrong: ["2009 ABCA 310", "2013 ABCA 428", "[1988] 1 SCR 963", "[1984] 2 SCR 145"],
  },
  {
    id: "fresh_none_licence_name",
    scenario:
      "I got married in June. How do I change the last name on my driver's licence?",
    relevant: [],
    acceptable: [],
    wrong: ["2004 SCC 79", "[1999] 2 SCR 817", "2019 SCC 65"],
  },
  {
    id: "fresh_none_missing_parcel",
    scenario:
      "My parcel says delivered but it never came, and the online store won't answer my emails.",
    relevant: [],
    acceptable: [],
    wrong: ["[1993] 2 SCR 5", "[1978] 2 SCR 1175", "[1988] 1 SCR 963"],
  },
  {
    id: "fresh_none_jury_letter",
    scenario:
      "I got a letter saying I'm picked for jury duty, but I'm away that week. What do I do?",
    relevant: [],
    acceptable: [],
    wrong: ["[1991] 1 SCR 742", "2016 SCC 27", "[1991] 3 SCR 326"],
  },
  {
    id: "fresh_none_missing_dog",
    scenario:
      "An officer came by to ask if I'd seen a missing dog. We talked for a minute and he left.",
    relevant: [],
    acceptable: [],
    wrong: ["2009 SCC 32", "2004 SCC 52", "2019 SCC 34", "[1996] 1 SCR 8", "[1984] 2 SCR 145"],
  },
];
