// Youth Criminal Justice Act cases. `youthOnly` keeps them out of adult
// scenarios: retrieval offers them only when the scenario names a young person
// (detectYouth in api/_statuteGrounding.js) and no adult age.
//
// Citations checked against the Supreme Court's own decision pages
// (decisions.scc-csc.ca), Dec 12 2026.
export const youthCases = [
  {
    citation: "2005 SCC 78",
    title: "R. v. C.D.; R. v. C.D.K.",
    year: 2005,
    court: "SCC",
    youthOnly: true,
    topics: ["Youth Criminal Justice Act", "Youth Sentencing", "Custody"],
    tags: [
      "youth criminal justice act",
      "ycja",
      "young person",
      "youth sentence",
      "custody",
      "violent offence",
      "s. 39",
      "property offence",
    ],
    facts:
      "Two young persons were sentenced to deferred custody: one for arson to property and possessing a weapon, the other for dangerous driving and theft-related offences. The youth courts treated their offences as violent offences, which let them impose custody.",
    ratio:
      "Under the YCJA, custody is meant to be a last resort. A violent offence under s. 39(1)(a) is one in which the young person causes, attempts to cause or threatens to cause bodily harm, so a property offence without bodily harm does not open the door to custody on that ground. Both custodial sentences were quashed.",
  },
  {
    citation: "2006 SCC 27",
    title: "R. v. B.W.P.; R. v. B.V.N.",
    year: 2006,
    court: "SCC",
    youthOnly: true,
    topics: ["Youth Criminal Justice Act", "Youth Sentencing", "Deterrence"],
    tags: [
      "youth criminal justice act",
      "ycja",
      "young person",
      "youth sentence",
      "deterrence",
      "s. 38",
      "rehabilitation",
    ],
    facts:
      "Two young persons were sentenced under the YCJA, one after pleading guilty to manslaughter following a fight, the other after pleading guilty to aggravated assault in a drug-related attack. The courts below disagreed on whether general deterrence applies to youth sentences.",
    ratio:
      "Parliament deliberately left deterrence out of the YCJA's sentencing principles. Neither general nor specific deterrence is a principle of youth sentencing; a youth sentence must be proportionate and aim at rehabilitation and reintegration, though it may still have a deterrent effect.",
  },
];
