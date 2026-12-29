/**
 * Coverage scenarios for the leading cases added in December 2026.
 *
 * Written BEFORE those cases went into the corpus, from the law, so the set
 * measures coverage honestly: on the old corpus nearly all of these were
 * misses. Same label rules as retrievalGoldSet.js. The negatives at the end
 * are look-alike facts where none of the new cases may show.
 */
import { C } from "./retrievalGoldSet.js";

export const N = {
  dunlop: "[1979] 2 SCR 881",
  cinous: "2002 SCC 29",
  kangBrown: "2008 SCC 18",
  chehil: "2013 SCC 49",
  mackenzie: "2013 SCC 50",
  feeney: "[1997] 2 SCR 13",
  godoy: "[1999] 1 SCR 311",
  stairs: "2022 SCC 11",
  caslake: "[1998] 1 SCR 51",
  ladouceur: "[1990] 1 SCR 1257",
  singh: "2007 SCC 48",
  bartle: "[1994] 3 SCR 173",
  therens: "[1985] 1 SCR 613",
  smithers: "[1978] 1 SCR 506",
  nette: "2001 SCC 78",
  daviault: "[1994] 3 SCR 63",
  brown: "2022 SCC 18",
  ryan: "2013 SCC 3",
  hibbert: "[1995] 2 SCR 973",
  latimer: "2001 SCC 1",
  perka: "[1984] 2 SCR 232",
  zora: "2020 SCC 14",
  stCloud: "2015 SCC 27",
  lacasse: "2015 SCC 64",
  proulx: "2000 SCC 5",
  beatty: "2008 SCC 5",
  friesen: "2020 SCC 9",
  seaboyer: "[1991] 2 SCR 577",
  khelawon: "2006 SCC 57",
  ahmad: "2020 SCC 11",
  mrm: "[1998] 3 SCR 393",
  cole: "2012 SCC 53",
};

export const RETRIEVAL_COVERAGE_SET = [
  // ── Parties and defences ─────────────────────────────────────────────────
  {
    id: "cov_present_at_beating",
    scenario:
      "My friends beat up a guy outside a bar. I was standing there watching but I never touched him. Can I be charged too?",
    relevant: [N.dunlop],
    acceptable: [C.briscoe],
    wrong: [C.khill, C.jordan],
  },
  {
    id: "cov_selfdefence_jury",
    scenario:
      "I shot a man because I truly believed he and his friend were about to kill me. Will the jury even be allowed to consider self-defence?",
    relevant: [N.cinous, C.khill],
    acceptable: [C.lavallee],
  },
  {
    id: "cov_forced_at_gunpoint",
    scenario:
      "A man held a gun to my head and forced me to lead him to my friend's apartment, where he shot my friend. Can I use duress as a defence?",
    relevant: [N.hibbert, N.ryan],
    acceptable: [C.briscoe, N.dunlop],
  },
  {
    id: "cov_abused_wife_hired_killer",
    scenario:
      "My husband abused and threatened me for years, so I tried to pay someone to kill him. Is duress a defence for me?",
    relevant: [N.ryan],
    acceptable: [C.lavallee, N.hibbert],
  },
  {
    id: "cov_necessity_mercy",
    scenario:
      "Can the defence of necessity apply if I broke the law to end someone's suffering because I felt I had no other choice?",
    relevant: [N.latimer, N.perka],
  },
  {
    id: "cov_extreme_intoxication",
    scenario:
      "I took magic mushrooms and drank at a party and I have no memory of breaking into a house and attacking someone. Is extreme intoxication a defence?",
    relevant: [N.brown, N.daviault],
  },
  // ── Homicide causation ───────────────────────────────────────────────────
  {
    id: "cov_punch_unexpected_death",
    scenario:
      "I punched and kicked a guy during a fight and he died because of a medical problem nobody knew he had. Am I legally responsible for his death?",
    relevant: [N.smithers, N.nette],
    acceptable: [C.creighton],
  },
  // ── Police powers ────────────────────────────────────────────────────────
  {
    id: "cov_dog_sniff_bus_station",
    scenario:
      "Police at the bus station had a drug dog sniff my backpack without asking and then searched it and found pills.",
    relevant: [N.kangBrown, N.chehil],
    acceptable: [N.mackenzie, C.hunter],
  },
  {
    id: "cov_dog_sniff_highway_stop",
    scenario:
      "I was pulled over on the highway, the officer said I seemed nervous and called a sniffer dog to my car, which found marijuana in the trunk.",
    relevant: [N.mackenzie, N.chehil],
    acceptable: [N.kangBrown],
  },
  {
    id: "cov_random_vehicle_stop",
    scenario:
      "Police stopped my car at random just to check my licence and insurance even though I did nothing wrong. Is a random stop allowed under the Charter?",
    relevant: [N.ladouceur],
    acceptable: [C.le],
    wrong: [C.jordan],
  },
  {
    id: "cov_police_entered_home_arrest",
    scenario:
      "Police walked into my trailer without a warrant, woke me up and arrested me for a murder. Was that entry legal?",
    relevant: [N.feeney],
    acceptable: [C.hunter, N.stairs],
  },
  {
    id: "cov_911_hangup_entry",
    scenario:
      "A 911 call came from my house and hung up. When police came I told them everything was fine but they forced their way in anyway.",
    relevant: [N.godoy],
    acceptable: [N.feeney],
  },
  {
    id: "cov_arrest_home_looked_around",
    scenario:
      "Police arrested me in my basement for assault and then looked around my living room without a warrant and found drugs.",
    relevant: [N.stairs],
    acceptable: [N.feeney, N.caslake],
  },
  {
    id: "cov_car_searched_hours_after_arrest",
    scenario:
      "After police arrested me they towed my car and searched it hours later for an inventory and found cocaine and cash.",
    relevant: [N.caslake],
    acceptable: [N.stairs],
  },
  {
    id: "cov_school_vice_principal_search",
    scenario:
      "The vice-principal searched my son at school for drugs with a police officer standing there and found marijuana. Was that a Charter breach?",
    relevant: [N.mrm],
  },
  {
    id: "cov_work_laptop_police",
    scenario:
      "My school board employer found illegal images on my work laptop and handed it to police, who searched it without a warrant.",
    relevant: [N.cole],
    acceptable: [C.marakah, C.vu],
  },
  {
    id: "cov_entrapment_phone_call",
    scenario:
      "An undercover officer called my cell phone out of the blue with only an unverified tip and asked to buy drugs, and I sold to him. Was I entrapped?",
    relevant: [N.ahmad, C.mack],
  },
  // ── Questioning and counsel ──────────────────────────────────────────────
  {
    id: "cov_kept_questioning_after_silence",
    scenario:
      "I told the detective many times that I wanted to remain silent but he kept questioning me for hours until I confessed.",
    relevant: [N.singh],
    acceptable: [C.oickle, C.sinclair],
  },
  {
    id: "cov_not_told_duty_counsel",
    scenario:
      "When I was arrested for impaired driving the officer never told me that free duty counsel and a legal aid phone number were available.",
    relevant: [N.bartle],
    acceptable: [N.therens, C.suberu, C.woods],
  },
  {
    id: "cov_breathalyzer_no_lawyer",
    scenario:
      "Police made me go to the station for a breathalyzer after I crashed my car and refused to let me call a lawyer first.",
    relevant: [N.therens, N.bartle],
    acceptable: [C.woods, C.suberu],
  },
  // ── Bail ─────────────────────────────────────────────────────────────────
  {
    id: "cov_bail_missed_curfew_check",
    scenario:
      "I was out on bail and didn't come to the door when police did a curfew check, and now I'm charged with failing to comply with my release conditions.",
    relevant: [N.zora],
    acceptable: [C.antic],
  },
  {
    id: "cov_bail_denied_public_confidence",
    scenario:
      "I'm charged with aggravated assault after an attack caught on video and the judge denied me bail to maintain confidence in the justice system even though I have no record.",
    relevant: [N.stCloud],
    acceptable: [C.antic],
  },
  // ── Driving and sentencing ───────────────────────────────────────────────
  {
    id: "cov_momentary_lapse_crash",
    scenario:
      "My truck drifted across the centre line for a moment and I hit another car and three people died. Is a momentary lapse dangerous driving?",
    relevant: [N.beatty, C.roy],
  },
  {
    id: "cov_conditional_sentence_home",
    scenario:
      "Can I get a conditional sentence and serve my time at home instead of jail for dangerous driving causing death?",
    relevant: [N.proulx],
    acceptable: [N.lacasse],
  },
  {
    id: "cov_impaired_death_sentence_appeal",
    scenario:
      "I pleaded guilty to impaired driving causing death of two passengers and got six and a half years. Can the court of appeal lower my sentence because it is above the usual range?",
    relevant: [N.lacasse],
    acceptable: [N.proulx],
  },
  {
    id: "cov_child_sexual_offence_sentence",
    scenario:
      "What sentencing principles apply to sexual interference with a child? Are sentences supposed to be higher now?",
    relevant: [N.friesen],
  },
  // ── Evidence ─────────────────────────────────────────────────────────────
  {
    id: "cov_victim_died_video_statement",
    scenario:
      "The complainant died before my assault trial. Can the Crown play her videotaped police statement as evidence against me?",
    relevant: [N.khelawon],
  },
  {
    id: "cov_complainant_sexual_history",
    scenario:
      "In my sexual assault trial my lawyer wants to question the complainant about her past sexual history. Is that allowed?",
    relevant: [N.seaboyer],
    acceptable: [C.barton],
  },
];

// Look-alike facts with no state actor or no criminal question: none of the
// new cases may show.
export const COVERAGE_NEGATIVES = [
  {
    id: "covneg_landlord_entered",
    scenario:
      "My landlord let himself into my apartment without notice while I was at work.",
  },
  {
    id: "covneg_dog_bit_neighbour",
    scenario:
      "My dog bit the neighbour's kid and they want me to pay the vet and doctor bills.",
  },
  {
    id: "covneg_boss_read_email",
    scenario:
      "My boss read the personal emails on my work laptop and fired me for what he found. Can I sue for wrongful dismissal?",
  },
  {
    id: "covneg_school_detention",
    scenario:
      "My son got a detention at school for being late three times. Can the school do that?",
  },
  {
    id: "covneg_parking_ticket",
    scenario: "I got a parking ticket outside my house and I want to fight it.",
  },
];
