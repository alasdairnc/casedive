/**
 * Gold labels for the six homepage example searches (src/lib/exampleScenarios.js).
 *
 * These are the searches every visitor tries first, so they get a strict gate
 * in retrievalHomepage.test.js: each must show at least one relevant or
 * acceptable case and nothing labelled wrong. Labels follow retrievalGoldSet.js
 * (relevant / acceptable / wrong, corpus citations only) and are written from
 * the law, not from what retrieval returns today. `scenario` must match the
 * homepage text word for word; the test fails if the homepage text changes.
 */
export const RETRIEVAL_HOMEPAGE_SET = [
  {
    id: "homepage_impaired",
    label: "Impaired driving",
    scenario:
      "A driver was pulled over at a RIDE checkpoint, failed the roadside breath test, and refused to provide a breathalyzer sample. Police arrested the driver and obtained a blood sample.",
    // Woods: roadside screening demands. St-Onge Lamoureux: breath evidence.
    // Stillman: bodily samples taken without consent. Grant: s. 24(2) test.
    relevant: ["2005 SCC 42"],
    acceptable: ["2012 SCC 57", "[1997] 1 SCR 607", "2009 SCC 32"],
    // Aboriginal title, threats, phone searches.
    wrong: ["[1973] SCR 313", "[1991] 3 SCR 72", "2014 SCC 77"],
  },
  {
    id: "homepage_break_enter",
    label: "Break and enter",
    scenario:
      "A person was found inside an occupied house at 2 a.m. with stolen electronics. The homeowner was home during the break-in and called 911.",
    relevant: ["2009 ABCA 310"],
    // Phone and ISP searches have nothing to do with a break-in.
    wrong: ["2014 SCC 77", "2014 SCC 43"],
  },
  {
    id: "homepage_drug_trafficking",
    label: "Drug trafficking",
    scenario:
      "An individual was stopped by police and found with 50 grams of cocaine packaged in individual baggies alongside a scale and $3,000 cash. Police conducted a warrantless search of the vehicle.",
    // Sekhon: cocaine possession for the purpose of trafficking, knowledge.
    // Grant: whether the cocaine is excluded after a Charter breach.
    // Hunter: warrantless searches presumed unreasonable. Lloyd: CDSA s. 5 sentencing.
    relevant: ["2014 SCC 15", "2009 SCC 32"],
    acceptable: ["[1984] 2 SCR 145", "2016 SCC 13"],
    // ISP subscriber data, text messages, computer searches: no vehicle or drugs.
    wrong: ["2014 SCC 43", "2017 SCC 59", "2013 SCC 60"],
  },
  {
    id: "homepage_assault_gbh",
    label: "Assault with injuries",
    scenario:
      "Two people got into a fight outside a bar. One person punched the other repeatedly, causing a broken nose and cheekbone fracture that required surgery.",
    // Jobidon: no consent to a fight causing bodily harm. Moquin: bodily harm.
    relevant: ["[1991] 2 SCR 714", "2010 MBCA 22"],
    // Cador: aggravated assault fault element (surgery-level injuries).
    acceptable: ["2010 ABCA 232"],
    // Sexual-assault consent and battered-spouse self-defence.
    wrong: ["[1999] 1 SCR 330", "2011 SCC 28", "[1990] 1 SCR 852"],
  },
  {
    id: "homepage_youth",
    label: "Youth offender",
    scenario:
      "A 17-year-old was apprehended shoplifting $800 in clothing from a retail store. It is a first offence with no prior record.",
    // C.D.K.: custody is a last resort for non-violent youth offences.
    // B.W.P.: deterrence is not a YCJA sentencing principle.
    relevant: ["2005 SCC 78", "2006 SCC 27"],
    // Wright: adult shoplifting (theft under $5,000).
    acceptable: ["2013 ABCA 428"],
    wrong: ["2022 SCC 19", "2014 SCC 77"],
  },
  {
    id: "homepage_fraud",
    label: "Fraud over $5,000",
    scenario:
      "An accused allegedly defrauded an elderly victim of $90,000 through a fake investment scheme, collecting payments over 18 months before the victim discovered the fraud.",
    // Théroux: dishonesty and deprivation in investor fraud. Olan, Zlatic: the elements.
    relevant: ["[1993] 2 SCR 5", "[1978] 2 SCR 1175", "[1993] 2 SCR 29"],
    wrong: ["2014 SCC 77", "2022 SCC 19"],
  },
];
