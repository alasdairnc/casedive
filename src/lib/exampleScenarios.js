// The example searches on the homepage. Every visitor sees these first, so
// tests/unit/retrievalHomepage.test.js holds each one to lawyer-style labels
// (tests/unit/retrievalHomepageSet.js). Change a text here and that test
// fails until the new text is labelled.
export const EXAMPLE_SCENARIOS = [
  {
    label: "Impaired driving",
    text: "A driver was pulled over at a RIDE checkpoint, failed the roadside breath test, and refused to provide a breathalyzer sample. Police arrested the driver and obtained a blood sample.",
  },
  {
    label: "Break and enter",
    text: "A person was found inside an occupied house at 2 a.m. with stolen electronics. The homeowner was home during the break-in and called 911.",
  },
  {
    label: "Drug trafficking",
    text: "An individual was stopped by police and found with 50 grams of cocaine packaged in individual baggies alongside a scale and $3,000 cash. Police conducted a warrantless search of the vehicle.",
  },
  {
    label: "Assault with injuries",
    text: "Two people got into a fight outside a bar. One person punched the other repeatedly, causing a broken nose and cheekbone fracture that required surgery.",
  },
  {
    label: "Youth offender",
    text: "A 17-year-old was apprehended shoplifting $800 in clothing from a retail store. It is a first offence with no prior record.",
  },
  {
    label: "Fraud over $5,000",
    text: "An accused allegedly defrauded an elderly victim of $90,000 through a fake investment scheme, collecting payments over 18 months before the victim discovered the fraud.",
  },
];
